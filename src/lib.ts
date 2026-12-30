export const CONSISTENCY = [
  { v: 1, emoji: '🧱', label: 'Ziegelstein', hint: 'steinhart' },
  { v: 2, emoji: '🥖', label: 'Baguette', hint: 'fest' },
  { v: 3, emoji: '🍫', label: 'Bilderbuch', hint: 'perfekt!' },
  { v: 4, emoji: '🍦', label: 'Softeis', hint: 'weich' },
  { v: 5, emoji: '🌊', label: 'Schoko\u00ADbrunnen', hint: 'flüssig' },
] as const

/** 0 = nicht feststellbar (z. B. irgendwo im Gebüsch) */
export const UNKNOWN = { v: 0, emoji: '👻', label: 'Unbekannt', hint: 'nicht gesehen' } as const

export const consistencyOf = (v: number | null) => (v === 0 ? UNKNOWN : CONSISTENCY.find((c) => c.v === v))

/** Freundliche Meldung, wenn die Datenbank noch nicht aktualisiert ist */
export const dbUpdateHint = (msg: string) =>
  /consistency_check|check constraint|lat|lng|column|schema cache|push_subscriptions|save_push_subscription|dog_weights|access_code|household_skins/i.test(msg)
    ? 'Dafür fehlt noch das Datenbank-Update (SQL in Supabase ausführen)'
    : msg

export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export const time = (iso: string) => new Date(iso).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })

export const weekday = (d: Date) => d.toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', '')

export function dayLabel(d: Date) {
  const today = startOfDay(new Date())
  const diff = Math.round((today.getTime() - startOfDay(d).getTime()) / 86400000)
  if (diff === 0) return 'Heute'
  if (diff === 1) return 'Gestern'
  return d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })
}

/** Tage am Stück mit mindestens einem Häufchen (heute zählt, muss aber noch nicht). */
export function streak(daysWithPoop: Set<string>) {
  let d = startOfDay(new Date())
  if (!daysWithPoop.has(dayKey(d))) d = addDays(d, -1)
  let n = 0
  while (daysWithPoop.has(dayKey(d))) {
    n++
    d = addDays(d, -1)
  }
  return n
}

const pick = <T,>(xs: readonly T[], salt: number) => {
  const k = dayKey(new Date())
  let h = salt
  for (const ch of k) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return xs[h % xs.length]
}

/** Status-Text, wechselt täglich (aber nicht bei jedem Neuladen). */
export function statusText(name: string, count: number) {
  if (count === 0)
    return {
      title: pick(['Noch nix heute', 'Bisher Funkstille', 'Warten auf Lieferung', 'Noch alles drin'], 1),
      sub: pick(
        [
          `${name} hält sich noch bedeckt.`,
          `${name} lässt sich Zeit.`,
          `Bereit, wenn ${name} es ist.`,
          `${name} sucht noch den perfekten Platz.`,
        ],
        2,
      ),
    }
  if (count === 1)
    return {
      title: pick([`${name} hat geliefert!`, 'Mission erfüllt!', 'Paket zugestellt!', 'Erledigt!'], 3),
      sub: pick(['Bravo! 🎉', 'Alles im grünen Bereich. 🌿', 'Pünktlich wie die Bahn. Fast. 🚆', `Gut gemacht, ${name}! 🦴`], 4),
    }
  if (count === 2) return { title: 'Doppelpack!', sub: pick([`${name} ist heute fleißig.`, 'Zwei auf einen Streich.', 'Bonus-Runde! ✌️'], 5) }
  return { title: `${count}× – Rekordverdächtig!`, sub: pick([`${name} ist in absoluter Topform.`, 'Da läuft ja was. 🏃', 'Die Tüten-Industrie dankt.'], 6) }
}

export const DOG_EMOJIS = ['🐶', '🐕', '🦮', '🐩', '🐕‍🦺', '🐺', '🦊', '🐾']

/** "vor 5 Min", "vor 3 Std", "vor 2 Tagen" */
export function ago(iso: string, now = new Date()) {
  const min = Math.max(0, Math.round((now.getTime() - new Date(iso).getTime()) / 60000))
  if (min < 1) return 'gerade eben'
  if (min < 60) return `vor ${min} Min`
  const h = Math.round(min / 60)
  if (h < 24) return `vor ${h} Std`
  const d = Math.round(h / 24)
  return d === 1 ? 'vor 1 Tag' : `vor ${d} Tagen`
}

/** Wert für <input type="datetime-local"> in lokaler Zeit */
export function toLocalInput(iso: string) {
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

type Rated = { logged_at: string; consistency: number | null }

/** Freundlicher Gesundheits-Hinweis, falls auffällig. poops: neueste zuerst. */
export function healthHint(name: string, poops: Rated[], now = new Date()) {
  const recent = poops.filter((p) => now.getTime() - new Date(p.logged_at).getTime() < 48 * 3600e3)
  const rated = recent.filter((p) => p.consistency != null && p.consistency > 0)
  const runny = rated.filter((p) => p.consistency === 5).length
  if (runny >= 2) return `${name} hatte in den letzten 2 Tagen ${runny}× Schokobrunnen. Viel Wasser anbieten und im Auge behalten – wenn's nicht besser wird, lieber zum Tierarzt.`
  const hard = rated.slice(0, 2)
  if (hard.length === 2 && hard.every((p) => p.consistency === 1))
    return `Zweimal Ziegelstein hintereinander – ${name} könnte mehr Wasser oder Bewegung vertragen.`
  const last = poops[0]
  if (last && now.getTime() - new Date(last.logged_at).getTime() > 36 * 3600e3)
    return `Seit ${ago(last.logged_at, now).replace('vor ', '')} nichts eingetragen. Alles okay bei ${name}? (Oder nur vergessen einzutragen?)`
  return null
}
