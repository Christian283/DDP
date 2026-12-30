// Der Turm: alle Häufchen eines Hundes übereinander gestapelt.
import type { LandmarkId } from './Landmarks'

/** Geschätzte Höhe eines Häufchens. Jeder Eintrag zählt gleich viel, damit der Turm nie schrumpft. */
export const CM_PER_POOP = 5

export type Stage = {
  id: LandmarkId
  /** Unter der Zeichnung */
  short: string
  /** In der Liste */
  name: string
  /** „bis …“ */
  until: string
  /** „so hoch wie …“ */
  like: string
  cm: number
}

export const STAGES: Stage[] = [
  { id: 'zwerg', short: 'Zwerg', name: 'Gartenzwerg', until: 'zum Gartenzwerg', like: 'ein Gartenzwerg', cm: 30 },
  { id: 'mensch', short: 'Mensch', name: 'Mensch', until: 'zum Menschen', like: 'ein Mensch', cm: 175 },
  { id: 'giraffe', short: 'Giraffe', name: 'Giraffe', until: 'zur Giraffe', like: 'eine Giraffe', cm: 550 },
  { id: 'haus', short: 'Haus', name: 'Einfamilien\u00ADhaus', until: 'zum Einfamilienhaus', like: 'ein Einfamilienhaus', cm: 900 },
  { id: 'tor', short: 'Tor', name: 'Branden\u00ADburger Tor', until: 'zum Brandenburger Tor', like: 'das Brandenburger Tor', cm: 2600 },
  { id: 'pisa', short: 'Pisa', name: 'Turm von Pisa', until: 'zum Turm von Pisa', like: 'der Schiefe Turm von Pisa', cm: 5600 },
  { id: 'freiheit', short: 'Freiheit', name: 'Freiheits\u00ADstatue', until: 'zur Freiheitsstatue', like: 'die Freiheitsstatue', cm: 9300 },
  { id: 'dom', short: 'Dom', name: 'Kölner Dom', until: 'zum Kölner Dom', like: 'der Kölner Dom', cm: 15700 },
  { id: 'eiffel', short: 'Eiffelturm', name: 'Eiffelturm', until: 'zum Eiffelturm', like: 'der Eiffelturm', cm: 33000 },
]

export const poopsFor = (cm: number) => Math.ceil(cm / CM_PER_POOP)

/** „85 cm“, „4,20 m“, „128 m“ */
export function fmtHeight(cm: number) {
  if (cm < 100) return `${cm} cm`
  const digits = cm < 10000 ? 2 : 0
  return `${(cm / 100).toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits })} m`
}

/** Höhe eines Vorbilds, ohne überflüssige Nullen: „5,50 m“, „9 m“ */
export const fmtStage = (cm: number) => (cm < 100 ? `${cm} cm` : cm % 100 ? fmtHeight(cm) : `${cm / 100} m`)

/** „Noch 26 Haufen bis zur Giraffe“ */
export function nextText(count: number) {
  const next = STAGES.find((s) => count < poopsFor(s.cm))
  if (!next) return 'Höher als der Eiffelturm'
  return `Noch ${(poopsFor(next.cm) - count).toLocaleString('de-DE')} Haufen bis ${next.until}`
}

export const possessive = (name: string) => (/[sßxz]$/i.test(name) ? `${name}’` : `${name}s`)
