-- TPWE: Videos vom echten Experiment einer Simulation zuordnen
-- In Supabase: SQL Editor → New query → alles einfügen → Run.
-- (Läuft nach schema.sql. Kann gefahrlos mehrmals ausgeführt werden.)
alter table public.videos add column if not exists simulation text
  check (simulation in ('rakete', 'planeten', 'wippe', 'stromkreis'));
