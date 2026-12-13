-- DDP Update 7: Zugangscode auch für E-Mails, die schon ein Konto haben (z. B. früher per Mail-Link angemeldet)
-- Erlaubt nur für Konten ohne Passwort UND ohne Rudel – so kann niemand mit einem Code ein aktives Konto übernehmen.
-- Einmal im Supabase SQL Editor ausführen. Kann gefahrlos mehrfach ausgeführt werden.

create extension if not exists pgcrypto with schema extensions;

create or replace function public.claim_account_with_code(p_email text, c text)
returns text language plpgsql security definer set search_path = public, extensions, auth as $$
declare
  uid uuid;
  pw text;
begin
  if not exists (select 1 from public.access_codes where code = upper(c) and used_by is null) then
    return 'code';
  end if;
  select id, encrypted_password into uid, pw from auth.users where lower(email) = lower(trim(p_email));
  if uid is null then return 'unknown'; end if;
  if coalesce(pw, '') <> '' or exists (select 1 from public.household_members where user_id = uid) then
    return 'active';
  end if;
  update auth.users
     set encrypted_password = extensions.crypt(upper(c), extensions.gen_salt('bf')),
         email_confirmed_at = coalesce(email_confirmed_at, now()),
         updated_at = now()
   where id = uid;
  update public.access_codes set used_by = uid, used_at = now() where code = upper(c) and used_by is null;
  return 'ok';
end;
$$;
revoke all on function public.claim_account_with_code(text, text) from public;
grant execute on function public.claim_account_with_code(text, text) to anon, authenticated;

notify pgrst, 'reload schema';
