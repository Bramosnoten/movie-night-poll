-- Movie Night Poll: database for votes and movie requests.
-- Run this once in Supabase: Dashboard > SQL Editor > New query > paste > Run.
-- Also turn on: Authentication > Sign In / Providers > "Allow anonymous sign-ins".
--
-- Every visitor gets an anonymous Supabase user (no email, no password).
-- Everyone can read all votes and requests; each visitor can only change their own.

-- Votes: one row per visitor, holding all their picks.
create table if not exists public.votes (
  id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  picks jsonb not null default '{}'::jsonb
    check (jsonb_typeof(picks) = 'object' and pg_column_size(picks) < 16000),
  updated_at timestamptz not null default now()
);

-- Requests: movies people want added; the daily GitHub Action looks them up on pathe.nl.
create table if not exists public.requests (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  url text check (url is null or url = '' or (char_length(url) <= 300 and url ~ '^https://(www\.)?pathe\.nl/')),
  created_at timestamptz not null default now()
);

alter table public.votes enable row level security;
alter table public.requests enable row level security;

-- Expose the tables to the Data API explicitly (works whether or not the project
-- grants API access to new tables automatically). The policies below still decide
-- which rows each visitor may touch.
grant usage on schema public to anon, authenticated;
grant select on public.votes, public.requests to anon, authenticated;
grant insert, update, delete on public.votes to authenticated;
grant insert, delete on public.requests to authenticated;

drop policy if exists "votes are public" on public.votes;
drop policy if exists "add own vote" on public.votes;
drop policy if exists "change own vote" on public.votes;
drop policy if exists "remove own vote" on public.votes;
create policy "votes are public" on public.votes for select to anon, authenticated using (true);
create policy "add own vote" on public.votes for insert to authenticated with check (id = auth.uid());
create policy "change own vote" on public.votes for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "remove own vote" on public.votes for delete to authenticated using (id = auth.uid());

drop policy if exists "requests are public" on public.requests;
drop policy if exists "add own request" on public.requests;
drop policy if exists "remove own request" on public.requests;
create policy "requests are public" on public.requests for select to anon, authenticated using (true);
create policy "add own request" on public.requests for insert to authenticated with check (user_id = auth.uid());
create policy "remove own request" on public.requests for delete to authenticated using (user_id = auth.uid());

-- Keep request spam in check: 10 open requests per visitor, 300 in total.
create or replace function public.limit_requests() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.requests r where r.user_id = new.user_id) >= 10 then
    raise exception 'You already have 10 open requests';
  end if;
  if (select count(*) from public.requests) >= 300 then
    raise exception 'The request list is full';
  end if;
  return new;
end $$;
drop trigger if exists requests_limit on public.requests;
create trigger requests_limit before insert on public.requests
  for each row execute function public.limit_requests();

-- Stamp vote updates server-side.
create or replace function public.touch_vote() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists votes_touch on public.votes;
create trigger votes_touch before insert or update on public.votes
  for each row execute function public.touch_vote();

-- Live updates on the page.
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'votes') then
    alter publication supabase_realtime add table public.votes;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'requests') then
    alter publication supabase_realtime add table public.requests;
  end if;
end $$;
