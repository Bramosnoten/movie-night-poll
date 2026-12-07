"""Runs on your own PC (Pathé blocks cloud servers, but not home connections).

Started by Windows Task Scheduler: every minute and at log-on, and daily at 07:00 with
--daily (that task may wake the PC from sleep). Each start it:
  - checks Pathé for new or changed showtimes once an hour (07:00-24:00), and
  - otherwise only checks Supabase for new movie requests, and looks those up straight away.
It pushes site/data/poll.json only when the showtimes or requests actually changed (or the
"up to date as of" time on the site is more than STAMP_MAX_HOURS old); GitHub then
redeploys the site.

Log: logs/local_job.log in this repository (not committed).
"""
import datetime as dt
import json
import os
import pathlib
import subprocess
import sys
import time

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "site" / "data" / "poll.json"
LOG = ROOT / "logs" / "local_job.log"
LOCK = ROOT / "logs" / "local_job.lock"
STATE = ROOT / "logs" / "state.json"
NO_WINDOW = getattr(subprocess, "CREATE_NO_WINDOW", 0)
FIRST_HOUR = 7          # no Pathé checks between midnight and 07:00
CHECK_EVERY_MIN = 60    # how often to look for showtime changes
STAMP_MAX_HOURS = 6     # push the "up to date as of" time at least this often, even without changes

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


def last_check():
    try:
        return dt.datetime.fromisoformat(json.loads(STATE.read_text(encoding="utf8"))["last_check"])
    except Exception:
        return stamp_time(read_poll())


def save_check(when):
    STATE.write_text(json.dumps({"last_check": when.isoformat(timespec="seconds")}), encoding="utf8")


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
        save_check(now)
        fresh = read_poll()
        changed = without_stamp(fresh) != without_stamp(old)
        if not changed and now - stamp_time(old) < dt.timedelta(hours=STAMP_MAX_HOURS):
            DATA.write_text(old_text, encoding="utf8")  # nothing new: keep the file as committed
            return  # quiet: hourly checks without changes aren't logged
        log(f"start: {reason}" + ("" if changed else " (no changes; refreshing the 'as of' time)"))
        for line in output[-12:]:
            log("  " + line)
        git("add", "site/data/poll.json")
        if git("diff", "--cached", "--quiet", "--", "site/data/poll.json", check=False).returncode == 0:
            log("no changes")
            return
        label = reason if changed else "still up to date"
        git("commit", "-q", "-m", f"Showtimes update ({label})", "--", "site/data/poll.json")  # never other edits in progress
        git("push", "-q")
        log("pushed; GitHub is redeploying the site")
    except Exception as e:
        log(f"error: {e}")
    finally:
        LOCK.unlink(missing_ok=True)


if __name__ == "__main__":
    main()
