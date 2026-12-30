-- TPWE-Podcast: Folgen, die Noah im Admin einstellt (für alle frei zu hören)
-- In Supabase: SQL Editor → New query → alles einfügen → Run.
-- (Läuft nach schema.sql. Kann gefahrlos mehrmals ausgeführt werden.)

create table if not exists public.podcast_episodes (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  episode int check (episode between 1 and 9999),
  title text not null check (char_length(title) between 1 and 120),
  title_en text,
  title_ja text,
  description text check (char_length(description) <= 2000),
  audio_url text,
  external_url text check (external_url is null or external_url ~ '^https://'),
  emoji text not null default '🎙️',
  published boolean not null default true
);
alter table public.podcast_episodes enable row level security;
revoke all on public.podcast_episodes from anon, authenticated;
grant select on public.podcast_episodes to anon, authenticated;
grant insert, update, delete on public.podcast_episodes to authenticated;

drop policy if exists "podcast read" on public.podcast_episodes;
drop policy if exists "podcast admin" on public.podcast_episodes;
create policy "podcast read" on public.podcast_episodes for select using (published or public.is_admin());
create policy "podcast admin" on public.podcast_episodes for all using (public.is_admin()) with check (public.is_admin());
