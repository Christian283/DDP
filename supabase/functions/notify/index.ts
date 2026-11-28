// Supabase Edge Function "notify": schickt eine Push-Nachricht an alle anderen im Rudel,
// wenn jemand ein Häufchen einträgt. Wird von der App direkt nach dem Eintragen aufgerufen.
//
// Läuft komplett mit den Rechten der Person, die einträgt (deren Login + publishable key
// kommen aus der App), daher wird kein Service-Role-Key gebraucht.
// Benötigte Secrets (Supabase → Edge Functions → Secrets): VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY
// Einstellung: "Verify JWT" ausschalten (der Login wird über die Datenbank-Rechte geprüft).
import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const json = (body: unknown, status = 200) => {
  if (status >= 400) console.error('notify:', status, JSON.stringify(body))
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const authHeader = req.headers.get('Authorization') ?? ''
    const apikey = req.headers.get('apikey') ?? Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    if (!authHeader || !apikey) return json({ error: 'nicht angemeldet' }, 401)
    const db = createClient(Deno.env.get('SUPABASE_URL')!, apikey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const { poop_id } = await req.json()
    const { data: poop, error: poopErr } = await db
      .from('poops')
      .select('id, logged_by, logged_at, dogs(name)')
      .eq('id', poop_id)
      .maybeSingle()
    if (poopErr) return json({ error: 'Eintrag lesen: ' + poopErr.message }, 500)
    if (!poop) return json({ error: 'Eintrag nicht gefunden' }, 404)
    // Nachgetragenes löst keine Nachricht aus
    if (Date.now() - new Date(poop.logged_at).getTime() > 15 * 60_000) return json({ sent: 0, reason: 'alt' })

    // Liefert nur etwas, wenn der Aufrufer selbst eingetragen hat (Prüfung in der Datenbank)
    const { data: subs, error: subErr } = await db.rpc('push_targets', { p_poop: poop.id })
    if (subErr) return json({ error: 'Empfänger: ' + subErr.message }, 500)
    if (!subs?.length) return json({ sent: 0, reason: 'keine Empfänger mit Benachrichtigungen' })

    const { data: profile } = await db.from('profiles').select('display_name').eq('id', poop.logged_by).maybeSingle()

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
    const failed: string[] = []
    await Promise.all(
      (subs as { endpoint: string; subscription: webpush.PushSubscription }[]).map(async (s) => {
        try {
          await webpush.sendNotification(s.subscription, payload, { TTL: 3600, urgency: 'high' })
          sent++
        } catch (e) {
          const code = (e as { statusCode?: number }).statusCode
          failed.push(String(code ?? e))
          // Abo abgelaufen oder abbestellt → aufräumen
          if (code === 404 || code === 410) await db.rpc('prune_push_subscription', { p_endpoint: s.endpoint })
        }
      }),
    )
    console.log('notify: gesendet', sent, 'fehlgeschlagen', failed)
    return json({ sent, failed })
  } catch (e) {
    return json({ error: String(e) }, 500)
  }
})
