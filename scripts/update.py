"""Pathé Zwolle update for the Movie Night Poll site.

Reads   site/data/poll.json   (the movies already in the poll)
        Supabase `requests`   (movies people asked for, readable with the public key)
Fetches pathe.nl              (film list, details and Zwolle showtimes)
        Supabase `votes`/`ratings` (which films people voted on or rated)
Writes  site/data/poll.json   (every film on Pathé Zwolle's schedule, plus requested and
                               seeded films; request outcomes; the "rated" list)

Films that are only in because they're on the schedule get "auto": 1 and drop out when their
last showing has passed. Requested and seeded films stay as long as Pathé lists them.

Run locally:  python scripts/update.py
Seed a list:  python scripts/update.py --add avengers-doomsday-48093 dune-part-three-49620
Rate page:    python scripts/update.py --rate verity-50915
              python scripts/update.py --unrate arrival-38080

"rated" lists the films on the site's Rate page: films added with --rate, every film that at
least MIN_VOTERS different people voted on, and every film that already has a rating. Films
stay on it after their showings end; --unrate takes one off (it returns if it still qualifies).
"""
import argparse
import datetime as dt
import json
import pathlib
import re
import sys
import unicodedata
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "site" / "data" / "poll.json"
CONFIG = ROOT / "site" / "config.js"
BASE = "https://www.pathe.nl"
CINEMA = "pathe-zwolle"
UA = {"User-Agent": "Mozilla/5.0 (movie-night-poll updater)", "Accept": "application/json"}


def http_json(url, headers=None):
    req = urllib.request.Request(url, headers={**UA, **(headers or {})})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def get(path):
    return http_json(BASE + path)


def norm(s):
    s = unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", " ", s.replace("&", " and ")).strip()


def fmt(tags):
    t = {x.lower() for x in tags or []}
    d3 = "3d" in t
    if "marathon" in t:
        return "MAR"
    if "4dx" in t:
        return "4D3" if d3 else "4DX"
    if "imax" in t:
        return "IMAX3D" if d3 else "IMAX"
    if "screenx" in t:
        return "SCX"
    if "atmos" in t or "dolby" in t:
        return "3DA" if d3 else "DA"
    return "3D" if d3 else "STD"


def read_config():
    if not CONFIG.exists():
        return None, None
    js = CONFIG.read_text(encoding="utf8")
    url = re.search(r'supabaseUrl\s*:\s*"([^"]*)"', js)
    key = re.search(r'supabaseKey\s*:\s*"([^"]*)"', js)
    return (url.group(1).rstrip("/") if url else None), (key.group(1) if key else None)


def fetch_rows(table, query):
    url, key = read_config()
    if not url or not key:
        print(f"note: Supabase not configured in site/config.js; skipping {table}")
        return []
    rows = http_json(f"{url}/rest/v1/{table}?{query}", {"apikey": key, "Authorization": f"Bearer {key}"})
    return rows if isinstance(rows, list) else []


def fetch_requests():
    return fetch_rows("requests", "select=id,title,url&order=id.asc&limit=300")


SLUG = re.compile(r"[a-z0-9][a-z0-9-]{0,119}")


MIN_VOTERS = 2  # a film gets on the Rate page once this many different people voted on it (same number in site/app.js)


def update_rated(old_rated, extra, drop, movies, today):
    """Keep the Rate page list: old entries (minus --unrate), plus --rate slugs, films that
    MIN_VOTERS people voted on, and films that already have a rating."""
    rated = {r["id"]: r for r in old_rated if isinstance(r, dict) and isinstance(r.get("id"), str)}
    for slug in drop:
        if rated.pop(slug, None):
            print(f"rate page: removed {slug}")
    want = list(extra)
    try:
        voters = {}
        for row in fetch_rows("votes", "select=picks&limit=1000"):  # one row per person
            # a pick of 3 means "can't make it": that person is not a voter for the film
            for slug in {k.split("|")[0] for k, v in (row.get("picks") or {}).items() if v in (1, 2)}:
                voters[slug] = voters.get(slug, 0) + 1
        want += [slug for slug, n in voters.items() if n >= MIN_VOTERS]
        for row in fetch_rows("ratings", "select=movie&limit=5000"):
            want.append(str(row.get("movie") or ""))
    except Exception as e:
        print(f"warn: couldn't read votes/ratings: {e}", file=sys.stderr)
    known = {m["id"]: m for m in movies}
    for slug in dict.fromkeys(want):
        if slug in rated or not SLUG.fullmatch(slug):
            continue
        try:
            info = get(f"/api/show/{slug}?language=nl")
            title = info.get("title") or (known.get(slug) or {}).get("title")
            poster = poster_url(info)
            imdb = imdb_query(info, (info.get("releaseAt") or {}).get("NL_NL") or "")
        except Exception as e:
            print(f"warn: rated {slug}: {e}", file=sys.stderr)
            if slug not in known:
                continue
            title, poster, imdb = known[slug]["title"], "", known[slug].get("imdb", "")
        entry = {"id": slug, "title": title, "url": f"{BASE}/nl/films/{slug}", "added": today}
        if poster:
            entry["poster"] = poster
        if imdb:
            entry["imdb"] = imdb
        rated[slug] = entry
        print(f"rate page: added {slug} ({title})")
    for slug, entry in rated.items():  # entries from before the IMDb link existed
        if "imdb" in entry:
            continue
        if slug in known:
            if known[slug].get("imdb"):
                entry["imdb"] = known[slug]["imdb"]
            continue
        try:  # no longer in the cinema: ask Pathé once ("" is kept too, so it isn't asked again)
            info = get(f"/api/show/{slug}?language=nl")
            entry["imdb"] = imdb_query(info, (info.get("releaseAt") or {}).get("NL_NL") or "")
        except Exception as e:
            print(f"warn: rated {slug}: {e}", file=sys.stderr)
    return sorted(rated.values(), key=lambda r: (r.get("added", ""), r["id"]), reverse=True)


def find_slug(title, url, all_shows):
    if url:
        m = re.search(r"pathe\.nl/(?:[a-z]{2}/)?films/([a-z0-9-]+)", url)
        if m:
            return m.group(1)
    q = norm(title)
    if not q:
        return None
    exact = [s for s in all_shows if norm(s.get("title")) == q]
    if exact:
        return exact[0]["slug"]
    part = [s for s in all_shows if q in norm(s.get("title")) or (len(q) > 5 and norm(s.get("title")) in q)]
    if part:
        part.sort(key=lambda s: len(s.get("title", "")))
        return part[0]["slug"]
    try:
        res = get("/api/search/full?" + urllib.parse.urlencode({"q": title, "language": "nl"}))
        shows = res.get("shows") if isinstance(res, dict) else res  # Pathé answers with a plain list
        shows = [x for x in shows or [] if isinstance(x, dict) and x.get("slug") and x.get("type", "show") == "show"]
        if shows:
            return shows[0]["slug"]
    except Exception:
        pass
    return None


def poster_url(info):
    p = info.get("posterPath")
    url = (p.get("md") or p.get("lg") or "") if isinstance(p, dict) else ""
    return url if url.startswith("https://media.pathe.nl/") else ""


def imdb_query(info, release):
    """What to look up on IMDb for this film: its title and year, like "Buddy 2026" (Pathé has
    no IMDb ids). Empty for operas, ballets and the like, which Pathé lists without a genre."""
    title = str(info.get("originalTitle") or info.get("title") or "").strip()
    if not info.get("genres") or re.search(r"\b(double|triple) bill\b|\bmarathon\b", title, re.I):
        return ""
    year = str(release or "")[:4]
    rerelease = re.search(r"\((\d{4})\)\s*$", title)  # "A Christmas Carol (2009)"
    if rerelease:
        year = rerelease.group(1)
    title = re.sub(r"(\s*\([^)]*\))+\s*$", "", title)  # also "(Originele versie)"
    return f"{title} {year}".strip()[:140]


def build_movie(slug, cinema_shows, today):
    info = get(f"/api/show/{slug}?language=nl")
    release = (info.get("releaseAt") or {}).get("NL_NL") or ""
    duration = info.get("duration") or 0
    days = (cinema_shows.get(slug) or {}).get("days") or {}
    shows = []
    for day in sorted(days):
        if day < today:
            continue
        flag = (days[day] or {}).get("flag") or ""
        try:
            sts = get(f"/api/show/{slug}/showtimes/{CINEMA}/{day}?language=nl")
        except Exception as e:
            print(f"warn: {slug} {day}: {e}", file=sys.stderr)
            continue
        for x in sts or []:
            tags = [str(a).lower() for a in x.get("tags") or []]
            s = {"d": x["time"][:10], "t": x["time"][11:16], "e": (x.get("endTime") or "")[11:16], "f": fmt(tags)}
            if "avp" in tags or "voorpremi" in flag.lower():
                s["pv"] = 1
            if (x.get("version") or "ov") != "ov":
                s["v"] = x["version"].upper()
            b = x.get("refCmd") or ""
            if b.startswith("https://s.pathe.nl/"):
                s["b"] = b
            shows.append(s)
    shows.sort(key=lambda s: (s["d"], s["t"]))
    status = "scheduled" if shows else ("upcoming" if release and release >= today else "none")
    movie = {
        "id": slug,
        "title": info.get("title") or slug,
        "url": f"{BASE}/nl/films/{slug}",
        "release": release,
        "runtime": duration if duration and duration > 20 else 0,
        "status": status,
        "shows": shows,
    }
    poster = poster_url(info)
    if poster:
        movie["poster"] = poster  # shown on the Rate page as soon as a film gets there
    imdb = imdb_query(info, release)
    if imdb:
        movie["imdb"] = imdb
    return movie


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--add", nargs="*", default=[], help="Pathé slugs to add to the poll")
    ap.add_argument("--rate", nargs="*", default=[], help="Pathé slugs to put on the Rate page")
    ap.add_argument("--unrate", nargs="*", default=[], help="Pathé slugs to take off the Rate page")
    a = ap.parse_args()
    try:
        from zoneinfo import ZoneInfo
        local = dt.datetime.now(ZoneInfo("Europe/Amsterdam"))
    except Exception:  # no tz database (some Windows Pythons): use the machine's clock
        local = dt.datetime.now()
    today = local.date().isoformat()
    now = local.strftime("%Y-%m-%d %H:%M")

    old = json.loads(DATA.read_text(encoding="utf8")) if DATA.exists() else {}
    # films people picked (seeded or requested) stay; auto films are re-read from the schedule
    targets = {m["id"]: set() for m in old.get("movies", []) if isinstance(m, dict) and m.get("id") and not m.get("auto")}
    for slug in a.add:
        targets.setdefault(slug, set())

    all_shows = get("/api/shows?language=nl").get("shows", [])
    cinema_shows = get(f"/api/cinema/{CINEMA}/shows?language=nl").get("shows", {})

    auto = set()
    for slug, info in cinema_shows.items():
        if slug not in targets and any(d >= today for d in (info or {}).get("days") or {}):
            targets[slug] = set()
            auto.add(slug)

    outcomes = {}
    for r in fetch_requests():
        slug = find_slug(str(r.get("title") or "")[:120], str(r.get("url") or ""), all_shows)
        if slug:
            targets.setdefault(slug, set()).add(str(r["id"]))
            auto.discard(slug)
            outcomes[str(r["id"])] = {"state": "added", "movie": slug}
        else:
            outcomes[str(r["id"])] = {"state": "notfound", "note": "Not on pathe.nl yet; checked again every hour"}

    def build(slug):
        try:
            return build_movie(slug, cinema_shows, today), None
        except Exception as e:
            return None, e

    with ThreadPoolExecutor(max_workers=4) as pool:  # a few at a time: quick, but gentle on pathe.nl
        built = dict(zip(targets, pool.map(build, targets)))

    movies, failed = [], []
    for slug, req_ids in targets.items():
        m, e = built[slug]
        if e is not None:
            failed.append(slug)
            print(f"error: {slug}: {e}", file=sys.stderr)
            keep = next((x for x in old.get("movies", []) if x.get("id") == slug), None)
            if keep:
                movies.append(keep)  # keep yesterday's data rather than dropping the film
            continue
        print(f"{slug}: {m['status']}, {len(m['shows'])} showings, release {m['release']}")
        if slug in auto:
            if not m["shows"]:
                continue  # only on the schedule list without actual showings: skip
            m["auto"] = 1
        if m["status"] == "none":
            for rid in req_ids:
                outcomes[rid] = {"state": "ended", "movie": slug, "note": "Found on Pathé, but no showings at Zwolle"}
            continue
        movies.append(m)

    rated = update_rated(old.get("rated") or [], a.rate, a.unrate, movies, today)
    out = {"updated": now, "movies": movies, "requests": outcomes, "rated": rated}
    DATA.parent.mkdir(parents=True, exist_ok=True)
    DATA.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
    print(f"wrote {DATA.relative_to(ROOT)}: {len(movies)} movies, {len(outcomes)} requests, failed {failed}")
    if failed and len(failed) == len(targets):
        sys.exit("every Pathé lookup failed; is pathe.nl blocking this machine?")


if __name__ == "__main__":
    main()
