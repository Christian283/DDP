-- DDP Update 8: Erfolge – merken, wann ein Eintrag angelegt wurde (für „Zeitreisender“: nachgetragene Einträge)
-- Einmal im Supabase SQL Editor ausführen. Kann gefahrlos mehrfach ausgeführt werden.
-- Bestehende Einträge bleiben leer (zählen also nicht als nachgetragen), neue bekommen automatisch die Uhrzeit.

alter table public.poops add column if not exists created_at timestamptz;
alter table public.poops alter column created_at set default now();

notify pgrst, 'reload schema';
