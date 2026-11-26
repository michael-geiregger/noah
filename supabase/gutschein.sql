-- TPWE DELUXE-Gutscheine: Mit einem Code bekommt man DELUXE kostenlos.
-- In Supabase: SQL Editor → New query → alles einfügen → Run.
-- (Läuft nach deluxe.sql. Kann gefahrlos mehrmals ausgeführt werden.)

-- Mitgliedschaften dürfen jetzt auch aus einem Gutschein stammen
alter table public.memberships drop constraint if exists memberships_source_check;
alter table public.memberships add constraint memberships_source_check check (source in ('stripe', 'admin', 'code'));
alter table public.memberships add column if not exists promo_code text;

-- Die Codes (legt Noah im Admin an)
create table if not exists public.promo_codes (
  code text primary key check (code ~ '^[A-Z0-9-]{4,32}$'),
  created_at timestamptz not null default now(),
  note text check (char_length(note) <= 100),
  max_uses int not null default 1 check (max_uses between 1 and 1000),
  uses int not null default 0 check (uses >= 0),
  active boolean not null default true,
  expires_at timestamptz
);
alter table public.promo_codes enable row level security;
revoke all on public.promo_codes from anon, authenticated;
grant select, insert, update, delete on public.promo_codes to authenticated;
drop policy if exists "codes admin" on public.promo_codes;
-- Nur Noah sieht und verwaltet Codes – alle anderen können sie nur über redeem_code() einlösen
create policy "codes admin" on public.promo_codes for all using (public.is_admin()) with check (public.is_admin());

-- Fehlversuche merken (gegen Durchprobieren)
create table if not exists public.code_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists code_attempts_user_idx on public.code_attempts (user_id, created_at);
alter table public.code_attempts enable row level security;
revoke all on public.code_attempts from anon, authenticated;

-- Code einlösen: prüft alles in der Datenbank und schaltet DELUXE frei
create or replace function public.redeem_code(p_code text)
returns text language plpgsql security definer set search_path = public as $$
declare
  c public.promo_codes;
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g'));
begin
  if auth.uid() is null then raise exception 'not-logged-in'; end if;
  if exists (select 1 from public.memberships where user_id = auth.uid()) then return 'already-member'; end if;
  if (select count(*) from public.code_attempts
      where user_id = auth.uid() and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'too-many-attempts';
  end if;

  select * into c from public.promo_codes where code = v_code for update;
  if not found or not c.active or (c.expires_at is not null and c.expires_at < now()) or c.uses >= c.max_uses then
    insert into public.code_attempts (user_id) values (auth.uid());
    return 'invalid';
  end if;

  update public.promo_codes set uses = uses + 1 where code = v_code;
  insert into public.memberships (user_id, source, amount_cents, promo_code)
  values (auth.uid(), 'code', 0, v_code)
  on conflict (user_id) do nothing;
  return 'ok';
end;
$$;
revoke execute on function public.redeem_code(text) from public, anon;
grant execute on function public.redeem_code(text) to authenticated;
