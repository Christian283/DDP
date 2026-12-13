-- DDP Update 6: Zugangscodes
-- Wer einen Code bekommt, meldet sich mit E-Mail + Code an (ohne Mail) und legt sein eigenes Rudel an.
-- Der Code ist danach das Passwort dieser Person. Jeder Code geht nur einmal.
-- Einmal im Supabase SQL Editor ausführen. Kann gefahrlos mehrfach ausgeführt werden.

create table if not exists public.access_codes (
  code text primary key check (code ~ '^[A-Z0-9]{8,16}$'),
  created_by uuid not null references auth.users (id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  used_by uuid references auth.users (id) on delete set null,
  used_at timestamptz
);

alter table public.access_codes enable row level security;

drop policy if exists "codes: eigene lesen" on public.access_codes;
create policy "codes: eigene lesen" on public.access_codes
  for select using (created_by = auth.uid());
drop policy if exists "codes: eigene anlegen" on public.access_codes;
create policy "codes: eigene anlegen" on public.access_codes
  for insert with check (created_by = auth.uid() and used_by is null);
drop policy if exists "codes: eigene löschen" on public.access_codes;
create policy "codes: eigene löschen" on public.access_codes
  for delete using (created_by = auth.uid() and used_by is null);

grant select, insert, delete on public.access_codes to authenticated;

-- Vor der Registrierung: ist der Code gültig und noch frei? (auch ohne Login aufrufbar)
create or replace function public.access_code_valid(c text)
returns boolean language sql security definer set search_path = public stable as $$
  select exists (select 1 from access_codes where code = upper(c) and used_by is null);
$$;
revoke all on function public.access_code_valid(text) from public;
grant execute on function public.access_code_valid(text) to anon, authenticated;

-- Nach der Registrierung: Code als benutzt markieren
create or replace function public.redeem_access_code(c text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  update access_codes set used_by = auth.uid(), used_at = now()
   where code = upper(c) and used_by is null;
  return found;
end;
$$;
revoke all on function public.redeem_access_code(text) from public;
grant execute on function public.redeem_access_code(text) to authenticated;

notify pgrst, 'reload schema';
