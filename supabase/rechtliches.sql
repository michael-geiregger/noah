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

-- ───────── Versionsverlauf ─────────
-- Jede gespeicherte Fassung wird automatisch aufgehoben (die letzten 50 pro Abschnitt).
create table if not exists public.site_text_versions (
  id bigserial primary key,
  key text not null,
  body text not null,
  created_at timestamptz not null default now(),
  created_by text not null default ''
);
create index if not exists site_text_versions_key_idx on public.site_text_versions (key, created_at desc);

alter table public.site_text_versions enable row level security;
drop policy if exists "site_text_versions admin lesen" on public.site_text_versions;
create policy "site_text_versions admin lesen" on public.site_text_versions for select using (public.is_admin());
-- Schreiben nur über den Trigger (keine Rechte für die App)
revoke insert, update, delete on public.site_text_versions from anon, authenticated;
grant select on public.site_text_versions to authenticated;

create or replace function public.log_site_text_version() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.body is not distinct from old.body then
    return new;
  end if;
  insert into public.site_text_versions (key, body, created_by)
  values (new.key, new.body, coalesce(auth.jwt() ->> 'email', ''));
  delete from public.site_text_versions
  where key = new.key
    and id not in (select id from public.site_text_versions where key = new.key order by id desc limit 50);
  return new;
end $$;

drop trigger if exists site_texts_version on public.site_texts;
create trigger site_texts_version after insert or update on public.site_texts
  for each row execute function public.log_site_text_version();
