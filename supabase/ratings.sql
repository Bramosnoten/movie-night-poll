-- Movie Night Poll: star ratings and short reviews for films the group saw.
-- Run once in Supabase: Dashboard > SQL Editor > New query > paste > Run.
-- Everyone can read all ratings; each visitor can only add, change or remove their own
-- (one rating per visitor per film).

create table if not exists public.ratings (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  movie      text        not null check (char_length(movie) between 1 and 120),
  title      text        not null check (char_length(title) between 1 and 120),
  name       text        not null check (char_length(name) between 1 and 40),
  stars      numeric(2,1) not null check (stars between 0 and 5 and stars * 2 = trunc(stars * 2)),  -- half stars count
  note       text        check (note is null or char_length(note) <= 300),
  updated_at timestamptz not null default now(),
  primary key (user_id, movie)
);

-- Tables made before 2 January 2027 only took whole stars; this lets them take half stars and keeps every rating.
do $$ begin
  if (select data_type from information_schema.columns where table_schema = 'public' and table_name = 'ratings' and column_name = 'stars') = 'smallint' then
    alter table public.ratings drop constraint if exists ratings_stars_check;
    alter table public.ratings alter column stars type numeric(2,1);
    alter table public.ratings add constraint ratings_stars_check check (stars between 0 and 5 and stars * 2 = trunc(stars * 2));
  end if;
end $$;

alter table public.ratings enable row level security;
grant select on public.ratings to anon, authenticated;
grant insert, update, delete on public.ratings to authenticated;

drop policy if exists "ratings are public" on public.ratings;
drop policy if exists "add own rating" on public.ratings;
drop policy if exists "change own rating" on public.ratings;
drop policy if exists "remove own rating" on public.ratings;
create policy "ratings are public" on public.ratings for select to anon, authenticated using (true);
create policy "add own rating" on public.ratings for insert to authenticated with check (user_id = auth.uid());
create policy "change own rating" on public.ratings for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "remove own rating" on public.ratings for delete to authenticated using (user_id = auth.uid());

-- Stamp changes server-side.
create or replace function public.ratings_touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists ratings_touch on public.ratings;
create trigger ratings_touch before insert or update on public.ratings
  for each row execute function public.ratings_touch();

-- Live updates on the page.
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'ratings') then
    alter publication supabase_realtime add table public.ratings;
  end if;
end $$;
