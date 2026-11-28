-- DDP Update 3: Push-Benachrichtigungen ans Rudel
-- Einmal im Supabase SQL Editor ausführen. Kann gefahrlos mehrfach ausgeführt werden.

create table if not exists public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  subscription jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;

drop policy if exists "push: eigene lesen" on public.push_subscriptions;
create policy "push: eigene lesen" on public.push_subscriptions
  for select using (user_id = auth.uid());
drop policy if exists "push: eigene löschen" on public.push_subscriptions;
create policy "push: eigene löschen" on public.push_subscriptions
  for delete using (user_id = auth.uid());

-- Abo speichern (auch wenn sich auf dem Gerät vorher jemand anderes angemeldet hatte)
create or replace function public.save_push_subscription(sub jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  insert into push_subscriptions (endpoint, user_id, subscription)
  values (sub ->> 'endpoint', auth.uid(), sub)
  on conflict (endpoint) do update set user_id = auth.uid(), subscription = excluded.subscription;
end;
$$;

grant select, delete on public.push_subscriptions to authenticated;
grant execute on function public.save_push_subscription(jsonb) to authenticated;

notify pgrst, 'reload schema';
