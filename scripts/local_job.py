"""Runs on your own PC (Pathé blocks cloud servers, but not home connections).

Started by Windows Task Scheduler: every minute and at log-on, and daily at 07:00 with
--daily (that task may wake the PC from sleep). Each start it:
  - checks Pathé for new or changed showtimes once an hour (07:00-24:00), and
  - otherwise only checks Supabase for new movie requests, and looks those up straight away.
It pushes site/data/poll.json only when the showtimes or requests actually changed (or the
"up to date as of" time on the site is more than STAMP_MAX_HOURS old); GitHub then
redeploys the site.

Every LIVE_EVERY_MIN minutes it also compares the published site with the last push. If
they differ (a deploy failed, or an old one ran late), it pushes fresh data so GitHub
publishes again.

Log: logs/local_job.log in this repository (not committed).
"""
import datetime as dt
import json
import os
import pathlib
import subprocess
import re
import sys
import time
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "site" / "data" / "poll.json"
LOG = ROOT / "logs" / "local_job.log"
LOCK = ROOT / "logs" / "local_job.lock"
STATE = ROOT / "logs" / "state.json"
NO_WINDOW = getattr(subprocess, "CREATE_NO_WINDOW", 0)
FIRST_HOUR = 7          # no Pathé checks between midnight and 07:00
CHECK_EVERY_MIN = 60    # how often to look for showtime changes
STAMP_MAX_HOURS = 6     # push the "up to date as of" time at least this often, even without changes
LIVE_DATA = "https://bramosnoten.github.io/movie-night-poll/data/poll.json"  # the published copy
LIVE_EVERY_MIN = 10     # how often to compare the published site with the last push
PUSH_GRACE_MIN = 5      # a push needs about a minute to be published; don't compare before this
REPAIR_WAIT_MIN = 60    # after republishing, wait this long before trying again (GitHub may be down)

sys.path.insert(0, str(ROOT / "scripts"))
import update  # noqa: E402  (same folder: read_config, http_json)


def log(msg):
    LOG.parent.mkdir(exist_ok=True)
    line = f"{dt.datetime.now():%Y-%m-%d %H:%M:%S} {msg}\n"
    lines = LOG.read_text(encoding="utf8").splitlines(keepends=True)[-400:] if LOG.exists() else []
    LOG.write_text("".join(lines) + line, encoding="utf8")


def run(*cmd, check=True):
    r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, creationflags=NO_WINDOW, timeout=600)
    if check and r.returncode != 0:
        raise RuntimeError(f"{' '.join(cmd[:3])} failed: {(r.stderr or r.stdout).strip()[:400]}")
    return r


def git(*args, check=True):
    return run("git", "-c", "user.name=Movie Night Poll", "-c", "user.email=noreply@example.invalid", *args, check=check)


def read_poll():
    try:
        return json.loads(DATA.read_text(encoding="utf8"))
    except Exception:
        return {}


def stamp_time(d):
    try:
        return dt.datetime.strptime(str(d.get("updated", "")), "%Y-%m-%d %H:%M")
    except ValueError:
        return dt.datetime.min


def load_state():
    try:
        return json.loads(STATE.read_text(encoding="utf8"))
    except Exception:
        return {}


def save_state(**moments):
    state = load_state()
    state.update({k: v.isoformat(timespec="seconds") for k, v in moments.items()})
    STATE.write_text(json.dumps(state), encoding="utf8")


def noted(key, default=dt.datetime.min):
    """A moment saved in state.json."""
    try:
        return dt.datetime.fromisoformat(load_state()[key])
    except Exception:
        return default


def last_check():
    return noted("last_check", stamp_time(read_poll()))


STAMP_RE = re.compile(r'"updated"\s*:\s*"([^"]*)"')


def live_stamp():
    """The "updated" time of the poll.json that visitors get right now."""
    req = urllib.request.Request(f"{LIVE_DATA}?t={int(time.time())}", headers={"Range": "bytes=0-199"})
    with urllib.request.urlopen(req, timeout=20) as r:
        m = STAMP_RE.search(r.read(4000).decode("utf8", "replace"))
    return m.group(1) if m else None


def pushed_stamp():
    """The "updated" time of the poll.json in the last push, and how long ago that push was."""
    text = git("show", "@{u}:site/data/poll.json").stdout
    m = STAMP_RE.search(text[:4000])
    age = time.time() - int(git("log", "-1", "--format=%ct", "@{u}").stdout.strip())
    return (m.group(1) if m else None), dt.timedelta(seconds=age)


def live_site_stale(now):
    """True when the published site shows other data than the last push: a deploy failed, or an
    older deploy ran after a newer one. Looks at most once every LIVE_EVERY_MIN minutes."""
    if now - noted("last_live_check") < dt.timedelta(minutes=LIVE_EVERY_MIN):
        return False
    save_state(last_live_check=now)
    if now - noted("last_repair") < dt.timedelta(minutes=REPAIR_WAIT_MIN):
        return False
    try:
        pushed, age = pushed_stamp()
        if not pushed or age < dt.timedelta(minutes=PUSH_GRACE_MIN):
            return False
        live = live_stamp()
    except Exception:
        return False  # offline, or GitHub unreachable: look again later
    return bool(live) and live != pushed


def pending_requests(known):
    url, key = update.read_config()
    if not url or not key:
        return []
    try:
        rows = update.http_json(f"{url}/rest/v1/requests?select=id&limit=300", {"apikey": key, "Authorization": f"Bearer {key}"})
    except Exception:
        return []  # offline or Supabase unreachable: try again next minute (no log spam)
    return [str(r["id"]) for r in rows if str(r.get("id")) not in known]


def pull_when_online(tries):
    # Right after waking from sleep the network can take a little while to come up.
    for i in range(tries):
        try:
            git("pull", "--rebase", "--quiet")
            return
        except RuntimeError as e:
            if "unstaged changes" in str(e) or "uncommitted changes" in str(e):
                return  # the site is being edited in this folder; only this PC pushes, so there's nothing to pull
            if i == tries - 1:
                raise
            time.sleep(30)


def without_stamp(d):
    return {k: v for k, v in d.items() if k != "updated"}


def main():
    daily = "--daily" in sys.argv
    LOCK.parent.mkdir(exist_ok=True)
    if LOCK.exists() and time.time() - LOCK.stat().st_mtime < 20 * 60:
        return  # a previous run is still busy
    LOCK.write_text(str(os.getpid()))
    try:
        now = dt.datetime.now()
        old = read_poll()  # only this PC writes poll.json, so the local copy is current
        reason = ""
        new = pending_requests(set((old.get("requests") or {}).keys()))
        if new:
            reason = f"new request(s) {', '.join(new)}"
        elif daily or (now.hour >= FIRST_HOUR and now - last_check() >= dt.timedelta(minutes=CHECK_EVERY_MIN)):
            reason = "showtime check"
        repair = not reason and live_site_stale(now)
        if repair:
            reason = "live site out of date"
        if not reason:
            return
        pull_when_online(6 if daily else 2)
        old_text = DATA.read_text(encoding="utf8") if DATA.exists() else ""
        old = read_poll()
        r = run(sys.executable.replace("pythonw.exe", "python.exe"), "-I", str(ROOT / "scripts" / "update.py"), check=False)
        output = (r.stdout + r.stderr).strip().splitlines()
        if r.returncode != 0:
            log(f"start: {reason}")
            for line in output[-12:]:
                log("  " + line)
            log(f"update failed (exit {r.returncode}); nothing pushed")
            return
        save_state(last_check=now)
        fresh = read_poll()
        changed = without_stamp(fresh) != without_stamp(old)
        if not changed and not repair and now - stamp_time(old) < dt.timedelta(hours=STAMP_MAX_HOURS):
            DATA.write_text(old_text, encoding="utf8")  # nothing new: keep the file as committed
            return  # quiet: hourly checks without changes aren't logged
        log(f"start: {reason}" + ("" if changed or repair else " (no changes; refreshing the 'as of' time)"))
        for line in output[-12:]:
            log("  " + line)
        git("add", "site/data/poll.json")
        if git("diff", "--cached", "--quiet", "--", "site/data/poll.json", check=False).returncode == 0:
            log("no changes")
            return
        label = reason if changed or repair else "still up to date"
        git("commit", "-q", "-m", f"Showtimes update ({label})", "--", "site/data/poll.json")  # never other edits in progress
        git("push", "-q")
        if repair:
            save_state(last_repair=now)
        log("pushed; GitHub is redeploying the site")
    except Exception as e:
        log(f"error: {e}")
    finally:
        LOCK.unlink(missing_ok=True)


if __name__ == "__main__":
    main()
