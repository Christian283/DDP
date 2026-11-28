-- DDP Update 4: Push ohne Service-Role-Key (funktioniert mit den neuen sb_publishable/sb_secret-Schlüsseln)
-- Einmal im Supabase SQL Editor ausführen. Kann gefahrlos mehrfach ausgeführt werden.

-- Empfänger für einen Eintrag: alle anderen im Rudel. Nur für die Person, die eingetragen hat.
create or replace function public.push_targets(p_poop uuid)
returns table (endpoint text, subscription jsonb)
language sql stable security definer set search_path = public as $$
  select s.endpoint, s.subscription
  from poops p
  join household_members m on m.household_id = p.household_id and m.user_id <> p.logged_by
  join push_subscriptions s on s.user_id = m.user_id
  where p.id = p_poop and p.logged_by = auth.uid();
$$;

-- Abgelaufene Abos von Rudel-Mitgliedern aufräumen
create or replace function public.prune_push_subscription(p_endpoint text)
returns void language sql security definer set search_path = public as $$
  delete from push_subscriptions s
  where s.endpoint = p_endpoint and (s.user_id = auth.uid() or public.shares_household(s.user_id));
$$;

grant execute on function public.push_targets(uuid) to authenticated;
grant execute on function public.prune_push_subscription(text) to authenticated;

notify pgrst, 'reload schema';
