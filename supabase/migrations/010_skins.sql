-- DDP Update 10: Skins – was das Rudel am Kiosk gekauft hat und welchen Skin jede Person trägt
-- Einmal im Supabase SQL Editor ausführen. Kann gefahrlos mehrfach ausgeführt werden.
-- XP und Goldköttel stehen nicht in der Datenbank, die App rechnet sie aus den Einträgen und Erfolgen aus.

create table if not exists public.household_skins (
  household_id uuid not null references public.households (id) on delete cascade,
  skin text not null,
  price integer not null check (price >= 0),
  bought_by uuid references auth.users (id) on delete set null,
  bought_at timestamptz not null default now(),
  primary key (household_id, skin) -- jeden Skin gibt es pro Rudel nur einmal
);

alter table public.household_skins enable row level security;

-- Direkt nur lesen, gekauft wird ausschließlich über buy_skin
drop policy if exists "skins: Mitglieder lesen" on public.household_skins;
create policy "skins: Mitglieder lesen" on public.household_skins
  for select using (public.is_member(household_id));
revoke all on public.household_skins from anon, authenticated;
grant select on public.household_skins to authenticated;

-- Kaufen: prüft Mitgliedschaft und Preis und verhindert, dass zwei Personen gleichzeitig zu viel ausgeben.
-- p_earned ist der von der App berechnete Verdienst des Rudels. Schummeln ginge hier nur im eigenen Rudel.
-- Preise müssen zu SKINS in src/xp.ts passen.
create or replace function public.buy_skin(p_household uuid, p_skin text, p_earned integer)
returns text language plpgsql security definer set search_path = public as $$
declare
  cost integer;
  spent integer;
begin
  if auth.uid() is null or not is_member(p_household) then raise exception 'not a member'; end if;
  cost := case
    when p_skin in ('schoko', 'erdbeer', 'minze') then 150
    when p_skin in ('pirat', 'astronaut', 'disco') then 500
    when p_skin in ('gold', 'regenbogen', 'einhorn') then 1500
  end;
  if cost is null then raise exception 'unknown skin'; end if;

  perform 1 from households where id = p_household for update; -- Käufe im Rudel nacheinander
  if exists (select 1 from household_skins where household_id = p_household and skin = p_skin) then
    return 'owned';
  end if;
  select coalesce(sum(price), 0) into spent from household_skins where household_id = p_household;
  if p_earned is null or p_earned - spent < cost then return 'poor'; end if;
  insert into household_skins (household_id, skin, price, bought_by) values (p_household, p_skin, cost, auth.uid());
  return 'ok';
end;
$$;
revoke all on function public.buy_skin(uuid, text, integer) from public, anon;
grant execute on function public.buy_skin(uuid, text, integer) to authenticated;

-- Getragener Skin, pro Person (leer = Original)
alter table public.profiles add column if not exists skin text;
grant update (skin) on public.profiles to authenticated;

notify pgrst, 'reload schema';
