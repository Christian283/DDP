// XP, Level und Goldköttel: werden aus den Einträgen und Erfolgen berechnet, gespeichert werden nur die Käufe.
import type { Progress } from './achievements'
import { ACHIEVEMENTS } from './achievements'
import type { Dog, Poop } from './api'
import { dayKey } from './lib'

export const PER_POOP = 10
export const FIRST_BONUS = 10
/** So viele Haufen pro Hund und Tag bringen etwas. Im Turm zählt trotzdem jeder. */
export const DAILY_CAP = 3
export const TIER_BONUS = { bronze: 50, silver: 100, gold: 250 } as const

/** Verdienst eines Hundes an einem Tag mit n Haufen */
export const dayEarned = (n: number) => (n > 0 ? FIRST_BONUS + Math.min(n, DAILY_CAP) * PER_POOP : 0)

/** Alles, was ein Rudel je verdient hat. XP und Goldköttel entstehen immer gleichzeitig. */
export function earnedTotal(dogs: Dog[], poops: Poop[], progress: Record<string, Record<string, Progress>>) {
  const perDay = new Map<string, number>()
  for (const p of poops) {
    const k = p.dog_id + dayKey(new Date(p.logged_at))
    perDay.set(k, (perDay.get(k) ?? 0) + 1)
  }
  let sum = 0
  for (const n of perDay.values()) sum += dayEarned(n)
  for (const d of dogs) for (const a of ACHIEVEMENTS) if (progress[d.id]?.[a.id]?.done) sum += TIER_BONUS[a.tier]
  return sum
}

export const LEVELS = [
  { name: 'Welpe', xp: 0 },
  { name: 'Schnüffler', xp: 100 },
  { name: 'Beinchenheber', xp: 250 },
  { name: 'Gassigänger', xp: 500 },
  { name: 'Tütenträger', xp: 900 },
  { name: 'Häufchenprofi', xp: 1500 },
  { name: 'Wiesenkönig', xp: 2500 },
  { name: 'Parklegende', xp: 4000 },
  { name: 'Haufenmeister', xp: 6500 },
  { name: 'Kackmeister', xp: 10000 },
]

export function levelOf(xp: number) {
  let i = 0
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1].xp) i++
  const next = LEVELS[i + 1]
  return {
    level: i + 1,
    name: LEVELS[i].name,
    next,
    missing: next ? next.xp - xp : 0,
    part: next ? (xp - LEVELS[i].xp) / (next.xp - LEVELS[i].xp) : 1,
  }
}

export type SkinId =
  | 'schoko' | 'erdbeer' | 'minze' | 'pirat' | 'astronaut' | 'disco' | 'gold' | 'regenbogen' | 'einhorn'
  | 'original' | 'baskenmuetze'
/** price null = nicht kaufbar */
export const SKINS: { id: SkinId; name: string; price: number | null }[] = [
  { id: 'schoko', name: 'Schoko', price: 150 },
  { id: 'erdbeer', name: 'Erdbeer', price: 150 },
  { id: 'minze', name: 'Minze', price: 150 },
  { id: 'pirat', name: 'Pirat', price: 500 },
  { id: 'astronaut', name: 'Astronaut', price: 500 },
  { id: 'disco', name: 'Disco', price: 500 },
  { id: 'gold', name: 'Gold', price: 1500 },
  { id: 'regenbogen', name: 'Regenbogen', price: 1500 },
  { id: 'einhorn', name: 'Einhorn', price: 1500 },
  { id: 'original', name: 'Original', price: null },
  { id: 'baskenmuetze', name: 'Baskenmütze', price: null },
]

/** Welche Skins das Rudel besitzt: Original immer, Gekauftes, und die Baskenmütze über den Eiffelturm. */
export function ownedSkins(bought: string[], progress: Record<string, Record<string, Progress>>) {
  const own = new Set<string>(['original', ...bought])
  if (Object.values(progress).some((p) => p['turm-eiffel']?.done)) own.add('baskenmuetze')
  return own
}

export type Purchase = { skin: string; price: number }

export const num = (n: number) => n.toLocaleString('de-DE')
