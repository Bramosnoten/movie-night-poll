"""Pathé Zwolle update for the Movie Night Poll site.

Reads   site/data/poll.json   (the movies already in the poll)
        Supabase `requests`   (movies people asked for, readable with the public key)
Fetches pathe.nl              (film list, details and Zwolle showtimes)
Writes  site/data/poll.json   (every film on Pathé Zwolle's schedule, plus requested and
                               seeded films; request outcomes)

Films that are only in because they're on the schedule get "auto": 1 and drop out when their
last showing has passed. Requested and seeded films stay as long as Pathé lists them.

Run locally:  python scripts/update.py
Seed a list:  python scripts/update.py --add avengers-doomsday-48093 dune-part-three-49620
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


def fetch_requests():
    url, key = read_config()
    if not url or not key:
        print("note: Supabase not configured in site/config.js; skipping requests")
        return []
    rows = http_json(
        f"{url}/rest/v1/requests?select=id,title,url&order=id.asc&limit=300",
        {"apikey": key, "Authorization": f"Bearer {key}"},
    )
    return rows if isinstance(rows, list) else []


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
        shows = res.get("shows") if isinstance(res, dict) else None
        if isinstance(shows, list) and shows and shows[0].get("slug"):
            return shows[0]["slug"]
    except Exception:
        pass
    return None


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
    return {
        "id": slug,
        "title": info.get("title") or slug,
        "url": f"{BASE}/nl/films/{slug}",
        "release": release,
        "runtime": duration if duration and duration > 20 else 0,
        "status": status,
        "shows": shows,
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--add", nargs="*", default=[], help="Pathé slugs to add to the poll")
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

    out = {"updated": now, "movies": movies, "requests": outcomes}
    DATA.parent.mkdir(parents=True, exist_ok=True)
    DATA.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
    print(f"wrote {DATA.relative_to(ROOT)}: {len(movies)} movies, {len(outcomes)} requests, failed {failed}")
    if failed and len(failed) == len(targets):
        sys.exit("every Pathé lookup failed; is pathe.nl blocking this machine?")


if __name__ == "__main__":
    main()
