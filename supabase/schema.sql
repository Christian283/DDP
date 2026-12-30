-- DDP – Daily Dog Poop: Datenbank-Schema für Supabase
-- Einmal komplett im Supabase SQL Editor ausführen.
-- Jeder Haushalt sieht nur seine eigenen Daten (Row Level Security).
-- Danach die Updates aus supabase/migrations ausführen, darunter 009_sicherheit.sql (schränkt die Rechte von hier ein).

-- ============ Tabellen ============

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Jemand',
  created_at timestamptz not null default now()
);

create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid not null references auth.users (id),
  created_at timestamptz not null default now()
);

create table public.household_members (
  household_id uuid not null references public.households (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (household_id, user_id)
);

create table public.dogs (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  name text not null,
  emoji text not null default '🐶',
  created_at timestamptz not null default now()
);

create table public.poops (
  id uuid primary key default gen_random_uuid(),
  dog_id uuid not null references public.dogs (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  logged_by uuid not null references auth.users (id) default auth.uid(),
  logged_at timestamptz not null default now(),
  consistency smallint check (consistency between 0 and 5), -- 0 = unbekannt
  note text,
  lat double precision,
  lng double precision
);
create index poops_dog_time on public.poops (dog_id, logged_at desc);
create index poops_household_time on public.poops (household_id, logged_at desc);

create table public.invites (
  token uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  created_by uuid not null references auth.users (id) default auth.uid(),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days'
);

-- ============ Hilfsfunktionen ============

create or replace function public.is_member(hid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from household_members where household_id = hid and user_id = auth.uid()
  );
$$;

create or replace function public.shares_household(other uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from household_members a
    join household_members b on a.household_id = b.household_id
    where a.user_id = auth.uid() and b.user_id = other
  );
$$;

-- Profil automatisch anlegen, wenn sich jemand das erste Mal anmeldet
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Haushalt + ersten Hund in einem Rutsch anlegen
create or replace function public.create_household(household_name text, dog_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare hid uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  insert into households (name, created_by) values (household_name, auth.uid()) returning id into hid;
  insert into household_members (household_id, user_id, role) values (hid, auth.uid(), 'owner');
  if coalesce(trim(dog_name), '') <> '' then
    insert into dogs (household_id, name) values (hid, trim(dog_name));
  end if;
  return hid;
end;
$$;

-- Einladung annehmen (Link enthält den Token)
create or replace function public.accept_invite(invite_token uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare hid uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select household_id into hid from invites where token = invite_token and expires_at > now();
  if hid is null then raise exception 'Einladung ungültig oder abgelaufen'; end if;
  insert into household_members (household_id, user_id) values (hid, auth.uid())
  on conflict do nothing;
  return hid;
end;
$$;

-- Vorschau für den Einladungs-Screen (Name des Haushalts), ohne Mitglied zu sein
create or replace function public.invite_info(invite_token uuid)
returns text language sql stable security definer set search_path = public as $$
  select h.name from invites i join households h on h.id = i.household_id
  where i.token = invite_token and i.expires_at > now();
$$;

-- ============ Row Level Security ============

alter table public.profiles enable row level security;
alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.dogs enable row level security;
alter table public.poops enable row level security;
alter table public.invites enable row level security;

create policy "profiles: selbst oder Haushaltsmitglieder lesen" on public.profiles
  for select using (id = auth.uid() or public.shares_household(id));
create policy "profiles: eigenes Profil ändern" on public.profiles
  for update using (id = auth.uid());

create policy "households: Mitglieder lesen" on public.households
  for select using (public.is_member(id));
create policy "households: Mitglieder umbenennen" on public.households
  for update using (public.is_member(id));

create policy "members: Mitglieder sehen Mitglieder" on public.household_members
  for select using (public.is_member(household_id));
create policy "members: selbst austreten" on public.household_members
  for delete using (user_id = auth.uid());

create policy "dogs: Mitglieder lesen" on public.dogs
  for select using (public.is_member(household_id));
create policy "dogs: Mitglieder anlegen" on public.dogs
  for insert with check (public.is_member(household_id));
create policy "dogs: Mitglieder ändern" on public.dogs
  for update using (public.is_member(household_id));
create policy "dogs: Mitglieder löschen" on public.dogs
  for delete using (public.is_member(household_id));

create policy "poops: Mitglieder lesen" on public.poops
  for select using (public.is_member(household_id));
create policy "poops: Mitglieder eintragen" on public.poops
  for insert with check (
    public.is_member(household_id)
    and logged_by = auth.uid()
    and exists (select 1 from public.dogs d where d.id = dog_id and d.household_id = poops.household_id)
  );
create policy "poops: Mitglieder ändern" on public.poops
  for update using (public.is_member(household_id));
create policy "poops: Mitglieder löschen" on public.poops
  for delete using (public.is_member(household_id));

create policy "invites: Mitglieder lesen" on public.invites
  for select using (public.is_member(household_id));
create policy "invites: Mitglieder erstellen" on public.invites
  for insert with check (public.is_member(household_id) and created_by = auth.uid());

-- ============ Realtime (Live-Update bei allen im Haushalt) ============
alter publication supabase_realtime add table public.poops;

-- ============ Rechte für API-Rollen ============
grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to authenticated;

-- Einladungsname vor dem Login anzeigen
grant execute on function public.invite_info(uuid) to anon;

-- ============ Gewicht (Update 5) ============
create table if not exists public.dog_weights (
  id uuid primary key default gen_random_uuid(),
  dog_id uuid not null references public.dogs (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  logged_by uuid not null references auth.users (id) default auth.uid(),
  measured_at timestamptz not null default now(),
  weight_kg numeric(5, 2) not null check (weight_kg > 0 and weight_kg < 200),
  note text
);
create index if not exists dog_weights_dog_time on public.dog_weights (dog_id, measured_at desc);
create index if not exists dog_weights_household_time on public.dog_weights (household_id, measured_at desc);

alter table public.dog_weights enable row level security;

drop policy if exists "weights: Mitglieder lesen" on public.dog_weights;
create policy "weights: Mitglieder lesen" on public.dog_weights
  for select using (public.is_member(household_id));
drop policy if exists "weights: Mitglieder eintragen" on public.dog_weights;
create policy "weights: Mitglieder eintragen" on public.dog_weights
  for insert with check (
    public.is_member(household_id)
    and logged_by = auth.uid()
    and exists (select 1 from public.dogs d where d.id = dog_id and d.household_id = dog_weights.household_id)
  );
drop policy if exists "weights: Mitglieder ändern" on public.dog_weights;
create policy "weights: Mitglieder ändern" on public.dog_weights
  for update using (public.is_member(household_id)) with check (public.is_member(household_id));
drop policy if exists "weights: Mitglieder löschen" on public.dog_weights;
create policy "weights: Mitglieder löschen" on public.dog_weights
  for delete using (public.is_member(household_id));

grant select, insert, update, delete on public.dog_weights to authenticated;

notify pgrst, 'reload schema';

-- Update 8: Erfolge (siehe migrations/008_erfolge.sql)
alter table public.poops add column if not exists created_at timestamptz;
alter table public.poops alter column created_at set default now();

notify pgrst, 'reload schema';

-- ============ Skins (Update 10, siehe migrations/010_skins.sql) ============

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
-- Preise müssen zu SKINS in src/coins.ts passen.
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
