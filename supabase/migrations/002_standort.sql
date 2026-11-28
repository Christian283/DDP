-- DDP: optionaler GPS-Standort pro Häufchen
-- Einmal im Supabase SQL Editor ausführen. Kann gefahrlos mehrfach ausgeführt werden.
alter table public.poops add column if not exists lat double precision;
alter table public.poops add column if not exists lng double precision;

-- Damit die API die neuen Spalten sofort kennt
notify pgrst, 'reload schema';
