"""Runs on your own PC (Pathé blocks cloud servers, but not home connections).

Started by Windows Task Scheduler: every minute and at log-on (request check), and
daily at 07:00 with --daily (that task may wake the PC from sleep). Each start it:
  - does the full Pathé refresh once per day (first run after 07:00), and
  - otherwise only checks Supabase for new movie requests, and refreshes if there are any.
When site/data/poll.json changes it commits and pushes it; GitHub then redeploys the site.

Log: logs/local_job.log in this repository (not committed).
"""
import datetime as dt
import json
import os
import pathlib
import subprocess
import sys
import time
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "site" / "data" / "poll.json"
LOG = ROOT / "logs" / "local_job.log"
LOCK = ROOT / "logs" / "local_job.lock"
NO_WINDOW = getattr(subprocess, "CREATE_NO_WINDOW", 0)
FULL_AFTER_HOUR = 7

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


def poll_state():
    try:
        d = json.loads(DATA.read_text(encoding="utf8"))
    except Exception:
        return "", set()
    return str(d.get("updated", "")), set((d.get("requests") or {}).keys())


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
        except RuntimeError:
            if i == tries - 1:
                raise
            time.sleep(30)


def main():
    daily = "--daily" in sys.argv
    LOCK.parent.mkdir(exist_ok=True)
    if LOCK.exists() and time.time() - LOCK.stat().st_mtime < 20 * 60:
        return  # a previous run is still busy
    LOCK.write_text(str(os.getpid()))
    try:
        updated, known = poll_state()  # only this PC writes poll.json, so the local copy is current
        now = dt.datetime.now()
        reason = ""
        if updated[:10] < now.date().isoformat() and (daily or now.hour >= FULL_AFTER_HOUR):
            reason = "daily refresh"
        else:
            new = pending_requests(known)
            if new:
                reason = f"new request(s) {', '.join(new)}"
        if not reason:
            return
        log(f"start: {reason}")
        pull_when_online(6 if daily else 2)
        r = run(sys.executable.replace("pythonw.exe", "python.exe"), "-I", str(ROOT / "scripts" / "update.py"), check=False)
        for line in (r.stdout + r.stderr).strip().splitlines()[-12:]:
            log("  " + line)
        if r.returncode != 0:
            log(f"update failed (exit {r.returncode}); nothing pushed")
            return
        git("add", "site/data/poll.json")
        if git("diff", "--cached", "--quiet", check=False).returncode == 0:
            log("no changes")
            return
        git("commit", "-q", "-m", f"Showtimes update ({reason})")
        git("push", "-q")
        log("pushed; GitHub is redeploying the site")
    except Exception as e:
        log(f"error: {e}")
    finally:
        LOCK.unlink(missing_ok=True)


if __name__ == "__main__":
    main()
