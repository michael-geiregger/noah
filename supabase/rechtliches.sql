-- Rechtliches (Impressum, AGB, Widerruf, Datenschutz) – im Admin bearbeitbar, für alle lesbar
-- In Supabase: SQL Editor → New query → alles einfügen → Run.
-- (Läuft nach schema.sql. Kann gefahrlos mehrmals ausgeführt werden.)

create table if not exists public.site_texts (
  key text primary key check (key in ('impressum', 'agb', 'widerruf', 'datenschutz')),
  body text not null default '' check (char_length(body) <= 20000),
  updated_at timestamptz not null default now()
);

alter table public.site_texts enable row level security;

drop policy if exists "site_texts lesen" on public.site_texts;
create policy "site_texts lesen" on public.site_texts for select using (true);

drop policy if exists "site_texts admin" on public.site_texts;
create policy "site_texts admin" on public.site_texts for all
  using (public.is_admin()) with check (public.is_admin());

grant select on public.site_texts to anon, authenticated;
grant insert, update, delete on public.site_texts to authenticated;
