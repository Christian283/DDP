-- DDP Update 2: optionaler GPS-Standort pro Häufchen + Konsistenz "Unbekannt" (0)
-- Einmal im Supabase SQL Editor ausführen. Kann gefahrlos mehrfach ausgeführt werden.
alter table public.poops add column if not exists lat double precision;
alter table public.poops add column if not exists lng double precision;

alter table public.poops drop constraint if exists poops_consistency_check;
alter table public.poops add constraint poops_consistency_check check (consistency between 0 and 5);

-- Damit die API die neuen Spalten sofort kennt
notify pgrst, 'reload schema';
