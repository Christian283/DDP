-- DDP: Rechte für die Supabase-API-Rollen.
-- Neuere Supabase-Projekte vergeben diese nicht mehr automatisch.
-- Einmal im Supabase SQL Editor ausführen (darf auch mehrfach laufen).
-- Wer was sehen darf, regeln weiterhin die RLS-Policies aus schema.sql.

grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to authenticated;

-- Einladungsname vor dem Login anzeigen
grant execute on function public.invite_info(uuid) to anon;

-- Welche Felder änderbar sind, schränkt migrations/009_sicherheit.sql ein.
-- Nach diesen Rechten hier also immer 009 (nochmal) ausführen.
