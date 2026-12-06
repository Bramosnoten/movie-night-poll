# Movie Night Poll

A group poll for Pathé Zwolle showings. Friends open the link, type their name and tap the showings they can make; the page tallies the favourite showing and format per movie. Anyone can request an upcoming film, and a daily job looks it up on pathe.nl and adds it.

- `site/` the static website (GitHub Pages)
- `site/data/poll.json` movies and showtimes, rewritten every morning by the job
- `site/config.js` your Supabase project URL and publishable key
- `supabase/schema.sql` tables and security rules for votes and requests
- `scripts/update.py` the daily Pathé lookup (Python 3, no packages needed)
- `.github/workflows/daily.yml` runs the lookup daily and deploys the site

## One-time setup

1. **Supabase** (free): create a project at supabase.com.
   - SQL Editor → New query → paste `supabase/schema.sql` → Run.
   - Authentication → Sign In / Providers → turn on **Allow anonymous sign-ins**.
   - Project Settings → API: copy the **Project URL** and the **publishable (anon) key** into `site/config.js`. Never use the secret / service_role key.
2. **GitHub**: create a public repository and push this folder to its `main` branch.
   - Settings → Pages → Source: **GitHub Actions**.
   - Actions tab → "Daily Pathé update and deploy" → **Run workflow** once.
   - The site appears at `https://<your-user>.github.io/<repo>/`.

3. **Instant updates on request** (optional): follow `supabase/instant_update.sql`. A new request then starts the workflow straight away, so the film appears within a few minutes instead of the next morning.

## Everyday running

- The workflow runs every morning around 06:15 (07:15 in summer), refreshes the showtimes, processes requests and redeploys.
- Run it by hand any time from the Actions tab.
- Remove a vote or request: Supabase → Table Editor → `votes` or `requests` → delete the row.
- Add a film yourself: `python scripts/update.py --add <pathe-slug>` then commit and push `site/data/poll.json`.
