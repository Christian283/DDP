// Supabase Edge Function "notify": schickt eine Push-Nachricht an alle anderen im Rudel,
// wenn jemand ein Häufchen einträgt. Wird von der App direkt nach dem Eintragen aufgerufen.
//
// Benötigte Secrets (Supabase → Edge Functions → Secrets):
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY
// SUPABASE_URL und SUPABASE_SERVICE_ROLE_KEY stellt Supabase automatisch bereit.
import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

    // Wer ruft auf? (Login-Token aus der App prüfen)
    const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer /i, '')
    const { data: auth } = await db.auth.getUser(jwt)
    const me = auth?.user?.id
    if (!me) return json({ error: 'nicht angemeldet' }, 401)

    const { poop_id } = await req.json()
    const { data: poop } = await db
      .from('poops')
      .select('id, household_id, logged_by, logged_at, dogs(name)')
      .eq('id', poop_id)
      .single()
    // Nur eigene, frische Einträge lösen eine Nachricht aus (nicht Nachgetragenes)
    if (!poop || poop.logged_by !== me) return json({ error: 'kein passender Eintrag' }, 403)
    if (Date.now() - new Date(poop.logged_at).getTime() > 15 * 60_000) return json({ sent: 0, reason: 'alt' })

    const [{ data: members }, { data: profile }] = await Promise.all([
      db.from('household_members').select('user_id').eq('household_id', poop.household_id).neq('user_id', me),
      db.from('profiles').select('display_name').eq('id', me).maybeSingle(),
    ])
    const others = (members ?? []).map((m) => m.user_id)
    if (!others.length) return json({ sent: 0 })
    const { data: subs } = await db.from('push_subscriptions').select('endpoint, subscription').in('user_id', others)

    webpush.setVapidDetails(
      'https://ddp-jade.vercel.app',
      Deno.env.get('VAPID_PUBLIC_KEY')!,
      Deno.env.get('VAPID_PRIVATE_KEY')!,
    )
    // deno-lint-ignore no-explicit-any
    const dog = (poop as any).dogs?.name ?? 'Der Hund'
    const payload = JSON.stringify({
      title: `💩 ${dog} hat gerade geliefert!`,
      body: `eingetragen von ${profile?.display_name ?? 'jemandem aus dem Rudel'}`,
      tag: poop.id,
    })

    let sent = 0
    await Promise.all(
      (subs ?? []).map(async (s) => {
        try {
          await webpush.sendNotification(s.subscription, payload, { TTL: 3600, urgency: 'high' })
          sent++
        } catch (e) {
          // Abo abgelaufen oder abbestellt → aufräumen
          const code = (e as { statusCode?: number }).statusCode
          if (code === 404 || code === 410) await db.from('push_subscriptions').delete().eq('endpoint', s.endpoint)
        }
      }),
    )
    return json({ sent })
  } catch (e) {
    return json({ error: String(e) }, 500)
  }
})
