-- DDP Update 5: Gewicht pro Hund
-- Einmal im Supabase SQL Editor ausführen. Kann gefahrlos mehrfach ausgeführt werden.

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
