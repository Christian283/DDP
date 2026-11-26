export const CONSISTENCY = [
  { v: 1, emoji: '🪨', label: 'Kieselstein', hint: 'hart & trocken' },
  { v: 2, emoji: '🥖', label: 'Baguette', hint: 'fest' },
  { v: 3, emoji: '🍫', label: 'Schokoriegel', hint: 'perfekt!' },
  { v: 4, emoji: '🍦', label: 'Softeis', hint: 'eher weich' },
  { v: 5, emoji: '🌊', label: 'Schokobrunnen', hint: 'oh oh…' },
] as const

export const consistencyOf = (v: number | null) => CONSISTENCY.find((c) => c.v === v)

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

export function statusText(name: string, count: number) {
  if (count === 0) return { title: 'Noch nix heute', sub: `${name} hält sich noch bedeckt.` }
  if (count === 1) return { title: `${name} hat geliefert!`, sub: 'Mission erfüllt. 🎉' }
  if (count === 2) return { title: 'Doppelpack!', sub: `${name} ist heute fleißig.` }
  return { title: `${count}× – Rekordverdächtig!`, sub: `${name} ist in absoluter Topform.` }
}

export const DOG_EMOJIS = ['🐶', '🐕', '🦮', '🐩', '🐕‍🦺', '🐺', '🦊', '🐾']
