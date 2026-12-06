-- Optional: run the Pathé update right away when someone requests a movie,
-- instead of waiting for the morning run.
--
-- 1. On GitHub create a fine-grained personal access token:
--    Settings > Developer settings > Fine-grained tokens > Generate new token
--      Repository access: Only select repositories > this poll's repository
--      Permissions > Repository > Actions: Read and write (nothing else)
-- 2. In Supabase SQL Editor run step A once, with your token pasted in place of PASTE_TOKEN_HERE.
--    The token is stored encrypted in Supabase Vault; it never goes into this repository.
-- 3. Run step B (already filled in for this repository).
--
-- To rotate the token later: select vault.update_secret(
--   (select id from vault.secrets where name = 'github_dispatch_token'), 'NEW_TOKEN');

-- Step A (run once; do not commit a real token into this file)
-- select vault.create_secret('PASTE_TOKEN_HERE', 'github_dispatch_token', 'Starts the movie poll update workflow');

-- Step B
create extension if not exists pg_net;

create or replace function public.request_dispatch() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  tok text;
begin
  select decrypted_secret into tok from vault.decrypted_secrets where name = 'github_dispatch_token' limit 1;
  if tok is null then
    return new;  -- no token stored: requests simply wait for the morning run
  end if;
  perform net.http_post(
    url := 'https://api.github.com/repos/Bramosnoten/movie-night-poll/actions/workflows/daily.yml/dispatches',
    body := jsonb_build_object('ref', 'main'),
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || tok,
      'Accept', 'application/vnd.github+json',
      'X-GitHub-Api-Version', '2022-11-28',
      'User-Agent', 'movie-night-poll',
      'Content-Type', 'application/json'
    )
  );
  return new;
end $$;

revoke all on function public.request_dispatch() from public, anon, authenticated;

drop trigger if exists requests_dispatch on public.requests;
create trigger requests_dispatch after insert on public.requests
  for each row execute function public.request_dispatch();
