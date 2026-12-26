# Movie Night Poll

A group poll for Pathé Zwolle showings. Friends open the link, type their name and tap the showings they can make; the page tallies the favourite showing per movie. A switch above the showings ("I can" / "I can't") lets people also mark the times they can't make. The page is in English or Dutch (EN/NL switch in the top bar). A short seat game (`#seats`) records where each person likes to sit. Anyone can request an upcoming film; a job on the organiser's PC looks it up on pathe.nl and adds it.

pathe.nl blocks requests from cloud servers (GitHub Actions gets HTTP 403), so the lookup runs on a home PC and pushes the result; GitHub only hosts the site.

- `site/` the static website (GitHub Pages)
- `site/data/poll.json` every film on Pathé Zwolle's schedule (plus requested ones) with showtimes, rewritten by the job
- `site/config.js` your Supabase project URL and publishable key
- `supabase/schema.sql` tables and security rules for votes and requests
- `supabase/ratings.sql` the `ratings` table for the Rate page (star ratings and short reviews)
- `scripts/update.py` the Pathé lookup (Python 3, no packages needed)
- `scripts/local_job.py` run by Windows Task Scheduler: pulls, runs the lookup when needed, commits and pushes
- `.github/workflows/daily.yml` deploys the site on every push

## One-time setup

1. **Supabase** (free): create a project at supabase.com.
   - SQL Editor → New query → paste `supabase/schema.sql` → Run. Then do the same with `supabase/ratings.sql`.
   - Authentication → Sign In / Providers → turn on **Allow anonymous sign-ins**.
   - Project Settings → API: copy the **Project URL** and the **publishable (anon) key** into `site/config.js`. Never use the secret / service_role key.
2. **GitHub**: create a public repository and push this folder to its `main` branch.
   - Settings → Pages → Source: **GitHub Actions**.
   - The site appears at `https://<your-user>.github.io/<repo>/`.
3. **Windows Task Scheduler** on a PC that can push to the repository (two tasks, both running `pythonw.exe scripts\local_job.py`):
   - **Movie Night Poll - daily**: every day at 07:00 with argument `--daily`, "Wake the computer to run this task" on.
   - **Movie Night Poll - requests**: at log-on and every minute; checks Supabase for new requests.

## Everyday running

- Showtimes are checked every hour from 07:00 to midnight and pushed when they change (the "up to date as of" time at least every 6 hours); new requests are picked up within a minute or two while the PC is on. A PC that is shut down (not asleep) can't be woken, so then it catches up on the next run.
- Requested movies come right after the movies that have votes, ahead of everything nobody voted on yet (newest request first), and are marked "Special request" on their card in the header and under the film title.
- IMDb: every film gets an `imdb` text in `poll.json` (title and year, for example "Buddy 2026"); the page turns it into an IMDb search link next to the pathe.nl link and on the Rate page. Pathé has no IMDb ids; if you put a real id there (`tt1234567`), the link goes straight to that film. Operas, ballets and double bills get no link.
- Self-repair: every 10 minutes the PC compares the published site with its last push. If they differ (a deploy failed, or GitHub ran an old one late), it pushes fresh data so the site is published again; the commit is then called "Showtimes update (live site out of date)". After such a push it waits an hour before trying again. If the site moves to another address, change `LIVE_DATA` in `scripts/local_job.py`.
- Log: `logs/local_job.log`.
- Remove a vote or request: Supabase → Table Editor → `votes` or `requests` → delete the row.
- Rate page (`#rate`): a film gets on it as soon as 1 person has voted on it (a "can't make it" doesn't count), and stays there after its showings end. Put a film there yourself with `python scripts/update.py --rate <pathe-slug>`, or take one off with `--unrate <pathe-slug>`; then commit and push `site/data/poll.json`. Visitors can filter it (All / To rate / Rated by me) and sort it (A–Z, highest or lowest rated, most ratings, recently rated).
- Add a film yourself: `python scripts/update.py --add <pathe-slug>` then commit and push `site/data/poll.json`.
