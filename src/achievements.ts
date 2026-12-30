// Erfolge (Trophäen): werden komplett aus den vorhandenen Einträgen berechnet, pro Hund.
import type { Member, Poop, Weight } from './api'
import { addDays, dayKey, startOfDay } from './lib'
import { CM_PER_POOP, STAGES, fmtStage, poopsFor } from './tower'

export type Tier = 'bronze' | 'silver' | 'gold'
export type Group = 'Streaks' | 'Konsistenz' | 'Timing & Menge' | 'Turm' | 'Rudel & Extras'

export type AchievementDef = {
  id: string
  emoji: string
  title: string
  /** Was man dafür tun muss */
  desc: string
  /** Text beim Freischalten */
  cheer: (dog: string) => string
  tier: Tier
  group: Group
  /** Einheit für den Fortschritt, z. B. "Tage" */
  unit: string
}

export type Progress = {
  value: number
  target: number
  done: boolean
  /** Wann erreicht (soweit sich das sagen lässt) */
  at?: string
  /** Hinweis, warum es (noch) nicht geht */
  note?: string
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'uhrwerk',
    emoji: '💩',
    title: 'Regelmäßig wie ein Uhrwerk',
    desc: '7 Tage am Stück ein Häufchen',
    cheer: (d) => `Eine Woche ohne Lücke! ${d} läuft wie ein Schweizer Uhrwerk.`,
    tier: 'bronze',
    group: 'Streaks',
    unit: 'Tage',
  },
  {
    id: 'stahl',
    emoji: '🔥',
    title: 'Darm aus Stahl',
    desc: '30 Tage am Stück',
    cheer: (d) => `Ein ganzer Monat am Stück. ${d} ist nicht aufzuhalten!`,
    tier: 'silver',
    group: 'Streaks',
    unit: 'Tage',
  },
  {
    id: 'legende',
    emoji: '👑',
    title: 'Legende des Gassigangs',
    desc: '100 Tage am Stück',
    cheer: (d) => `100 Tage! Verneigt euch vor ${d}, der Legende des Gassigangs.`,
    tier: 'gold',
    group: 'Streaks',
    unit: 'Tage',
  },
  {
    id: 'maurer',
    emoji: '🧱',
    title: 'Maurer\u00ADmeister',
    desc: '5× Ziegelstein',
    cheer: (d) => `Fünf Ziegelsteine – ${d} könnte bald ein Haus bauen. Vielleicht etwas mehr trinken?`,
    tier: 'bronze',
    group: 'Konsistenz',
    unit: 'Ziegel',
  },
  {
    id: 'perfekt',
    emoji: '✨',
    title: 'Der perfekte Poop',
    desc: '7× hintereinander Bilderbuch (Note 3)',
    cheer: (d) => `Siebenmal die goldene Mitte. ${d} ist ein Vorbild für alle Hunde.`,
    tier: 'silver',
    group: 'Konsistenz',
    unit: 'in Folge',
  },
  {
    id: 'dripple',
    emoji: '💧',
    title: "It's a dripple",
    desc: 'Erster Schokobrunnen',
    cheer: (d) => `Der erste Schokobrunnen. Gute Besserung, ${d}! 💧`,
    tier: 'bronze',
    group: 'Konsistenz',
    unit: '',
  },
  {
    id: 'sturmflut',
    emoji: '🌊',
    title: 'Sturmflut',
    desc: '3 Schokobrunnen innerhalb von 7 Tagen',
    cheer: (d) =>
      `Trostpflaster-Abzeichen 🩹 Drei Schokobrunnen in einer Woche – ganz viel Wasser für ${d} und lieber mal beim Tierarzt nachfragen.`,
    tier: 'silver',
    group: 'Konsistenz',
    unit: 'in 7 Tagen',
  },
  {
    id: 'geister',
    emoji: '👻',
    title: 'Geister\u00ADjäger',
    desc: '10× „Unbekannt“ eingetragen',
    cheer: (d) => `Zehn Häufchen, die keiner gesehen hat. ${d} ist ein wahrer Meister der Tarnung.`,
    tier: 'bronze',
    group: 'Konsistenz',
    unit: 'Geister',
  },
  {
    id: 'frueh',
    emoji: '🌅',
    title: 'Früh\u00ADaufsteher',
    desc: 'Eintrag zwischen 3 und 6 Uhr morgens',
    cheer: (d) => `Bevor der Wecker klingelt: ${d} hat heute schon geliefert. ☕`,
    tier: 'bronze',
    group: 'Timing & Menge',
    unit: '',
  },
  {
    id: 'nacht',
    emoji: '🦉',
    title: 'Mitternachts\u00ADmission',
    desc: 'Eintrag zwischen 23 und 3 Uhr',
    cheer: (d) => `Taschenlampe an, Tüte raus: Mission mit ${d} erfüllt. 🌙`,
    tier: 'bronze',
    group: 'Timing & Menge',
    unit: '',
  },
  {
    id: 'hattrick',
    emoji: '🎯',
    title: 'Hattrick',
    desc: '3 Häufchen an einem Tag',
    cheer: (d) => `Drei an einem Tag! ${d} hat heute alles gegeben.`,
    tier: 'bronze',
    group: 'Timing & Menge',
    unit: 'an einem Tag',
  },
  {
    id: 'zeitreise',
    emoji: '🕰️',
    title: 'Zeit\u00ADreisender',
    desc: '10 Einträge nachgetragen',
    cheer: () => `Zehnmal nachgetragen. Kein Häufchen geht verloren – nicht mal in der Vergangenheit.`,
    tier: 'silver',
    group: 'Timing & Menge',
    unit: 'nachgetragen',
  },
  {
    id: 'team',
    emoji: '🤝',
    title: 'Teamwork',
    desc: 'Jedes Rudel-Mitglied hat mal eingetragen',
    cheer: (d) => `Alle im Rudel haben schon für ${d} eingetragen. Echtes Teamwork!`,
    tier: 'silver',
    group: 'Rudel & Extras',
    unit: 'Mitglieder',
  },
  {
    id: 'welt',
    emoji: '📍',
    title: 'Welten\u00ADbummler',
    desc: 'Häufchen an 10 verschiedenen Orten (mit Standort)',
    cheer: (d) => `Zehn verschiedene Orte! ${d} hinterlässt überall Spuren. 🗺️`,
    tier: 'gold',
    group: 'Rudel & Extras',
    unit: 'Orte',
  },
  {
    id: 'gewicht',
    emoji: '⚖️',
    title: 'Wohlfühl\u00ADgewicht',
    desc: '4 Wochen am Stück Gewicht eingetragen',
    cheer: (d) => `Vier Wochen Gewicht im Blick. ${d} ist rundum gut versorgt.`,
    tier: 'silver',
    group: 'Rudel & Extras',
    unit: 'Wochen',
  },
  {
    id: 'weihnacht',
    emoji: '🎄',
    title: 'Weihnachts\u00ADwunder',
    desc: 'Häufchen an Heiligabend (24.12.)',
    cheer: (d) => `Ho ho ho! ${d} hat dir zu Heiligabend ein ganz besonderes Geschenk gemacht. 🎁`,
    tier: 'gold',
    group: 'Rudel & Extras',
    unit: '',
  },
  // Turm: eine Trophäe pro Höhe
  ...STAGES.map(
    (s, i): AchievementDef => ({
      id: 'turm-' + s.id,
      emoji: '',
      title: s.name,
      desc: `Der Turm ist ${fmtStage(s.cm)} hoch (${poopsFor(s.cm).toLocaleString('de-DE')} Haufen zu je ${CM_PER_POOP} cm)`,
      cheer: (d) => `Alle Haufen von ${d} übereinander sind jetzt so hoch wie ${s.like}: ${fmtStage(s.cm)}!`,
      tier: i < 3 ? 'bronze' : i < 6 ? 'silver' : 'gold',
      group: 'Turm',
      unit: 'Haufen',
    }),
  ),
]

export const GROUPS: Group[] = ['Streaks', 'Konsistenz', 'Timing & Menge', 'Turm', 'Rudel & Extras']

/** Nachgetragen = mehr als 15 Minuten nach dem Zeitpunkt eingetragen (braucht Spalte created_at). */
export const isBackdated = (p: Poop) =>
  !!p.created_at && new Date(p.created_at).getTime() - new Date(p.logged_at).getTime() > 15 * 60e3

/** Entfernung in Metern */
function dist(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371e3
  const toR = Math.PI / 180
  const dLat = (b.lat - a.lat) * toR
  const dLng = (b.lng - a.lng) * toR
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * toR) * Math.cos(b.lat * toR) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

/** Montag der Woche als Schlüssel */
const weekKey = (d: Date) => dayKey(addDays(startOfDay(d), -((d.getDay() + 6) % 7)))

const count = (target: number, hits: Poop[], note?: string): Progress => ({
  value: Math.min(hits.length, target),
  target,
  done: hits.length >= target,
  at: hits[target - 1]?.logged_at,
  note,
})

/** Längste Serie aufeinanderfolgender Tage/Wochen (Tagesschlüssel im Abstand `step` Tage),
 *  mit dem Zeitpunkt, an dem eine Serie zum ersten Mal `target` erreicht hat. */
function longestRun(keys: string[], step: number, target: number) {
  const set = new Set(keys)
  const day = (k: string) => new Date(k + 'T12:00:00')
  let best = 0
  let at: string | undefined
  for (const k of [...set].sort()) {
    if (set.has(dayKey(addDays(day(k), -step)))) continue // nur am Anfang einer Serie loszählen
    let n = 0
    for (let d = day(k); set.has(dayKey(d)); d = addDays(d, step)) {
      n++
      if (n === target && (!at || d.toISOString() < at)) at = d.toISOString()
    }
    best = Math.max(best, n)
  }
  return { best, at }
}

export type Ctx = { poops: Poop[]; weights: Weight[]; members: Member[] }

/** Fortschritt aller Erfolge für einen Hund. poops/weights nur dieses Hundes, beliebige Reihenfolge. */
export function evaluate({ poops, weights, members }: Ctx): Record<string, Progress> {
  const ps = [...poops].sort((a, b) => a.logged_at.localeCompare(b.logged_at))
  const dates = ps.map((p) => new Date(p.logged_at))
  const dayKeys = dates.map(dayKey)
  const out: Record<string, Progress> = {}

  // Streaks
  const run = (t: number) => longestRun(dayKeys, 1, t)
  for (const [id, t] of [
    ['uhrwerk', 7],
    ['stahl', 30],
    ['legende', 100],
  ] as const) {
    const r = run(t)
    out[id] = { value: Math.min(r.best, t), target: t, done: r.best >= t, at: r.at }
  }

  // Konsistenz
  out.maurer = count(5, ps.filter((p) => p.consistency === 1))
  {
    // nur bewertete Einträge (1–5) zählen, „Unbekannt“ und offen unterbrechen nicht
    let cur = 0
    let best = 0
    let at: string | undefined
    for (const p of ps) {
      if (p.consistency == null || p.consistency === 0) continue
      cur = p.consistency === 3 ? cur + 1 : 0
      if (cur === 7 && !at) at = p.logged_at
      best = Math.max(best, cur)
    }
    out.perfekt = { value: Math.min(best, 7), target: 7, done: best >= 7, at }
  }
  const runny = ps.filter((p) => p.consistency === 5)
  out.dripple = count(1, runny)
  {
    let best = 0
    let at: string | undefined
    let j = 0
    for (let i = 0; i < runny.length; i++) {
      const t = new Date(runny[i].logged_at).getTime()
      while (t - new Date(runny[j].logged_at).getTime() > 7 * 86400e3) j++
      const n = i - j + 1
      if (n >= 3 && !at) at = runny[i].logged_at
      best = Math.max(best, n)
    }
    out.sturmflut = { value: Math.min(best, 3), target: 3, done: best >= 3, at }
  }
  out.geister = count(10, ps.filter((p) => p.consistency === 0))

  // Timing & Menge
  out.frueh = count(1, ps.filter((_, i) => dates[i].getHours() >= 3 && dates[i].getHours() < 6))
  out.nacht = count(1, ps.filter((_, i) => dates[i].getHours() >= 23 || dates[i].getHours() < 3))
  {
    const perDay = new Map<string, Poop[]>()
    ps.forEach((p, i) => perDay.set(dayKeys[i], [...(perDay.get(dayKeys[i]) ?? []), p]))
    let best = 0
    let at: string | undefined
    for (const list of perDay.values()) {
      best = Math.max(best, list.length)
      if (list.length >= 3 && (!at || list[2].logged_at < at)) at = list[2].logged_at
    }
    out.hattrick = { value: Math.min(best, 3), target: 3, done: best >= 3, at }
  }
  {
    const hasCol = ps.some((p) => p.created_at !== undefined)
    out.zeitreise = count(10, ps.filter(isBackdated), hasCol || !ps.length ? undefined : 'Braucht noch das Datenbank-Update 008')
  }

  // Turm
  for (const s of STAGES) out['turm-' + s.id] = count(poopsFor(s.cm), ps)

  // Rudel & Extras
  {
    const ids = new Set(members.map((m) => m.user_id))
    const logged = new Set(ps.map((p) => p.logged_by).filter((u) => ids.has(u)))
    const target = Math.max(2, ids.size)
    const done = ids.size >= 2 && logged.size >= ids.size
    // Zeitpunkt: als das letzte noch fehlende Mitglied zum ersten Mal eingetragen hat
    let at: string | undefined
    if (done) {
      const seen = new Set<string>()
      for (const p of ps) {
        if (!ids.has(p.logged_by)) continue
        seen.add(p.logged_by)
        if (seen.size === ids.size) {
          at = p.logged_at
          break
        }
      }
    }
    out.team = {
      value: Math.min(logged.size, target),
      target,
      done,
      at,
      note: ids.size < 2 ? 'Lade jemanden ins Rudel ein' : undefined,
    }
  }
  {
    // Orte, die mindestens 300 m auseinander liegen
    const places: { lat: number; lng: number }[] = []
    let at: string | undefined
    for (const p of ps) {
      if (p.lat == null || p.lng == null) continue
      const here = { lat: p.lat, lng: p.lng }
      if (places.every((q) => dist(q, here) > 300)) {
        places.push(here)
        if (places.length === 10) at = p.logged_at
      }
    }
    out.welt = { value: Math.min(places.length, 10), target: 10, done: places.length >= 10, at }
  }
  {
    const ws = [...weights].sort((a, b) => a.measured_at.localeCompare(b.measured_at))
    const r = longestRun(
      ws.map((w) => weekKey(new Date(w.measured_at))),
      7,
      4,
    )
    out.gewicht = { value: Math.min(r.best, 4), target: 4, done: r.best >= 4, at: r.at }
  }
  out.weihnacht = count(1, ps.filter((_, i) => dates[i].getMonth() === 11 && dates[i].getDate() === 24))

  return out
}

export const TIER_LABEL: Record<Tier, string> = { bronze: 'Bronze', silver: 'Silber', gold: 'Gold' }
