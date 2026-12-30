-- DDP Sicherheits-Update
-- Einmal im Supabase SQL Editor ausführen. Kann gefahrlos mehrfach ausgeführt werden.
-- Löscht keine Einträge. Vorher müssen die Updates 3, 5, 6 und 7 gelaufen sein.

begin;

-- ===== 1. Zugangscodes: benutzte Codes nicht mehr im Klartext aufheben =====
-- Der Code ist das Passwort der Person, die ihn eingelöst hat. Ihr Login klappt weiter
-- (Supabase speichert das Passwort selbst, verschlüsselt); nur unsere Kopie verschwindet.
create or replace function public.wipe_used_code()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.used_by is not null or new.used_at is not null then
    new.code := 'BENUTZT' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 9));
  end if;
  return new;
end;
$$;
drop trigger if exists wipe_used_code on public.access_codes;
create trigger wipe_used_code before update of used_by, used_at on public.access_codes
  for each row when (old.used_at is null) execute function public.wipe_used_code();

update public.access_codes
   set code = 'BENUTZT' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 9))
 where (used_by is not null or used_at is not null) and code !~ '^BENUTZT[0-9A-F]{9}$';

-- ===== 2. Einladungen und Mitglieder =====
create or replace function public.is_owner(hid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from household_members where household_id = hid and user_id = auth.uid() and role = 'owner'
  );
$$;
revoke all on function public.is_owner(uuid) from public;
grant execute on function public.is_owner(uuid) to authenticated;

-- Links zurückziehen
drop policy if exists "invites: Mitglieder zurückziehen" on public.invites;
create policy "invites: Mitglieder zurückziehen" on public.invites
  for delete using (public.is_member(household_id));

-- Laufzeit legt die Datenbank fest (14 Tage), nicht die App
revoke insert, update on public.invites from authenticated;
grant insert (household_id) on public.invites to authenticated;
update public.invites set expires_at = created_at + interval '14 days'
 where expires_at > created_at + interval '14 days';

-- Chef kann Mitglieder entfernen
drop policy if exists "members: Chef entfernt" on public.household_members;
create policy "members: Chef entfernt" on public.household_members
  for delete using (public.is_owner(household_id));

-- Geht jemand, werden alle offenen Links des Rudels ungültig (sonst käme die Person damit zurück).
-- War es der Chef, übernimmt das Mitglied, das am längsten dabei ist.
create or replace function public.after_member_left()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from households where id = old.household_id) then return null; end if;
  delete from invites where household_id = old.household_id;
  if not exists (select 1 from household_members where household_id = old.household_id and role = 'owner') then
    update household_members set role = 'owner'
     where household_id = old.household_id
       and user_id = (select user_id from household_members where household_id = old.household_id
                      order by joined_at, user_id limit 1);
  end if;
  return null;
end;
$$;
revoke all on function public.after_member_left() from public;
drop trigger if exists after_member_left on public.household_members;
create trigger after_member_left after delete on public.household_members
  for each row execute function public.after_member_left();

-- Rudel, die jetzt schon keinen Chef mehr haben
update public.household_members m set role = 'owner'
 where not exists (select 1 from public.household_members o where o.household_id = m.household_id and o.role = 'owner')
   and m.user_id = (select f.user_id from public.household_members f where f.household_id = m.household_id
                    order by f.joined_at, f.user_id limit 1);

-- ===== 3a. Nur noch die Felder änderbar, die die App auch ändert =====
revoke update on public.poops, public.dogs, public.households, public.dog_weights, public.profiles from authenticated;
grant update (consistency, note, logged_at, lat, lng) on public.poops to authenticated;
grant update (name, emoji) on public.dogs to authenticated;
grant update (name) on public.households to authenticated;
grant update (weight_kg, measured_at, note) on public.dog_weights to authenticated;
-- skin gehört zum Skins-Update. Hier mit angelegt, damit beide Updates in jeder Reihenfolge laufen können.
alter table public.profiles add column if not exists skin text;
grant update (display_name, skin) on public.profiles to authenticated;

-- ===== 3b. Push nur an echte Push-Dienste (Google, Mozilla, Apple, Microsoft) =====
create or replace function public.save_push_subscription(sub jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if coalesce(sub ->> 'endpoint', '') !~
     '^https://([a-z0-9-]+\.)*(googleapis\.com|google\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)/' then
    raise exception 'Dieser Push-Dienst wird nicht unterstützt';
  end if;
  insert into push_subscriptions (endpoint, user_id, subscription)
  values (sub ->> 'endpoint', auth.uid(), sub)
  on conflict (endpoint) do update set user_id = auth.uid(), subscription = excluded.subscription;
end;
$$;

commit;

notify pgrst, 'reload schema';
