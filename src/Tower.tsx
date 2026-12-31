// Turm-Seite im Stil einer Schautafel: der Häufchen-Turm maßstäblich neben Dingen, die er überholt hat (ausgemalt)
// und noch überholen will (Umriss). Dazu die Karte für „Heute“.
import { useEffect } from 'react'
import type { Dog, Poop as PoopT } from './api'
import { Landmark, SIZE } from './Landmarks'
import { CM_PER_POOP, STAGES, fmtHeight, fmtStage, nextText, poopsFor, possessive } from './tower'
import type { SkinId } from './coins'
import { Skin, stackColor } from './Skin'

type Slot = { key: string; x: number; w: number; label: string; stage?: (typeof STAGES)[number]; done?: boolean }

/** Wählt zwei erreichte und zwei kommende Vorbilder und verteilt sie mit dem Turm auf die Breite. */
function layout(count: number, width: number, maxH: number) {
  const cm = count * CM_PER_POOP
  const done = STAGES.filter((s) => count >= poopsFor(s.cm)).slice(-2)
  const open = STAGES.filter((s) => count < poopsFor(s.cm)).slice(0, 2)
  const top = Math.max(cm, ...open.map((s) => s.cm), ...(open.length ? [] : done.map((s) => s.cm)))
  const gap = 10
  let scale = maxH / top
  const towerW = () => Math.max(30, Math.min(44, cm * scale * 0.5))
  const stageW = (s: (typeof STAGES)[number]) => Math.max((SIZE[s.id].r - SIZE[s.id].l) * scale, s.short.length * 7.6)
  const total = () => [...done, ...open].reduce((n, s) => n + stageW(s) + gap, towerW() + gap)
  // Lieber etwas kleiner zeichnen, als das nächste Ziel abzuschneiden; das übernächste darf rechts hinausragen
  const min = scale * 0.8
  while (total() > width && scale > min) scale *= 0.97
  const spare = Math.max(0, (width - total()) / (done.length + open.length + 1))
  const slots: Slot[] = []
  let x = (gap + spare) / 2
  const put = (s: Omit<Slot, 'x'>) => {
    slots.push({ ...s, x })
    x += s.w + gap + spare
  }
  done.forEach((s) => put({ key: s.id, w: stageW(s), label: s.short, stage: s, done: true }))
  put({ key: 'turm', w: towerW(), label: '' })
  open.forEach((s) => put({ key: s.id, w: stageW(s), label: s.short, stage: s }))
  return { slots, scale, cm }
}

/** Runde Abstände für die Höhenlinien */
function gridStep(maxCm: number) {
  for (const base of [10, 100, 1000, 10000]) for (const m of [1, 2, 5]) if (maxCm / (base * m) <= 5) return base * m
  return 10000
}

function Compare({ dog, count, skin, width, height, labels }: { dog: Dog; count: number; skin: SkinId; width: number; height: number; labels: boolean }) {
  const ground = height - (labels ? 28 : 12)
  const { slots, scale, cm } = layout(count, width, ground - 26)
  const step = gridStep((ground - 10) / scale)
  const lines = labels ? Array.from({ length: Math.floor((ground - 16) / scale / step) }, (_, i) => (i + 1) * step) : []
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="tw-svg" role="img" aria-label={`${possessive(dog.name)} Turm, ${fmtHeight(cm)}, im Größenvergleich`}>
      {lines.map((l) => (
        <path key={l} d={`M0 ${ground - l * scale}H${width}`} stroke="var(--tw-line)" strokeWidth="1.5" />
      ))}
      {slots.map((s) =>
        s.stage ? (
          <Landmark
            key={s.key}
            id={s.stage.id}
            // Zeichnung in ihrem Platz zentrieren
            x={s.x + s.w / 2 - ((SIZE[s.stage.id].l + SIZE[s.stage.id].r) / 2) * scale}
            y={ground}
            pxPerCm={scale}
            look={s.done ? 'voll' : 'umriss'}
          />
        ) : (
          <Stack key={s.key} x={s.x + s.w / 2} ground={ground} h={cm * scale} count={count} w={s.w} skin={skin} />
        ),
      )}
      {lines.map((l) => (
        <text key={l} x="8" y={ground - l * scale - 5} className="tw-mark">
          {fmtStage(l)}
        </text>
      ))}
      <rect y={ground} width={width} height={height - ground} fill="var(--tw-bg)" />
      <path d={`M0 ${ground}H${width}`} stroke="var(--tw-ink)" strokeWidth="3" />
      {labels &&
        slots.map((s) => (
          <text key={s.key} x={Math.min(s.x + s.w / 2, (s.x + width) / 2)} y={ground + 20} className={'tw-label' + (s.stage ? '' : ' me')} textAnchor="middle">
            {s.stage ? s.label : dog.name.length > 9 ? dog.name.slice(0, 8) + '…' : dog.name}
          </text>
        ))}
    </svg>
  )
}

/** Der Stapel: je Häufchen eine Lage, bei hohen Türmen zusammengefasst. Obendrauf sitzt das neueste mit Gesicht. */
function Stack({ x, ground, h, count, w, skin }: { x: number; ground: number; h: number; count: number; w: number; skin: SkinId }) {
  if (!count) return <ellipse cx={x} cy={ground - 5} rx={w / 2 - 4} ry="5" fill="none" stroke="var(--tw-ink)" strokeWidth="2" strokeDasharray="4 4" />
  const size = Math.max(18, Math.min(w * 1.25, h * 1.2))
  const figure = size * 0.64 // sichtbare Höhe der Figur ohne Zipfel
  const body = Math.max(0, h - figure)
  const layers = Math.min(count - 1, Math.floor(body / 4))
  const lh = layers ? body / layers : 0
  const lw = w * 0.72
  return (
    <g className="tw-stack">
      {Array.from({ length: layers }, (_, i) => {
        const ww = lw * (0.87 + 0.13 * Math.sin(i * 2.1))
        return (
          <rect
            key={i}
            x={x - ww / 2 + 1.5 * Math.sin(i * 1.3)}
            y={ground - (i + 1) * lh}
            width={ww}
            height={lh + 0.8}
            rx={Math.min(lh / 2, 8)}
            fill={stackColor(skin, i)}
            stroke="var(--tw-edge)"
            strokeWidth="1.2"
          />
        )
      })}
      {/* In der Figur liegt der Boden bei 108 von 120 */}
      <g transform={`translate(${x - size / 2} ${ground - body - (size * 109) / 120})`}>
        <Skin id={skin} size={size} />
      </g>
    </g>
  )
}

export function TowerCard({ dog, count, skin, onOpen }: { dog: Dog; count: number; skin: SkinId; onOpen: () => void }) {
  return (
    <button className="tw tw-card" onClick={onOpen}>
      <span className="tw-card-head">
        <b>{count ? nextText(count) : `${possessive(dog.name)} Turm wartet`}</b>
        <strong>{fmtHeight(count * CM_PER_POOP)}</strong>
      </span>
      <Compare dog={dog} count={count} skin={skin} width={358} height={156} labels={false} />
    </button>
  )
}

export function Tower({ dog, poops, skin, onClose }: { dog: Dog; poops: PoopT[]; skin: SkinId; onClose: () => void }) {
  const count = poops.length
  const cm = count * CM_PER_POOP
  // poops: neueste zuerst; das n-te Häufchen hat die Stufe geschafft
  const reachedAt = (n: number) =>
    new Date(poops[count - n].logged_at).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric', year: 'numeric' })

  // Zurück-Geste am Handy schließt die Seite, statt die App zu verlassen
  useEffect(() => {
    window.addEventListener('popstate', onClose)
    return () => window.removeEventListener('popstate', onClose)
  }, [onClose])

  return (
    <main className="tw tw-page">
      <div className="tw-inner">
        <header className="tw-top">
          <button onClick={() => history.back()} aria-label="Zurück">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
          <h1>{possessive(dog.name)} Turm</h1>
        </header>
        <div className="tw-height">
          <b>{fmtHeight(cm)}</b>
          <p>{nextText(count)}</p>
        </div>
        <Compare dog={dog} count={count} skin={skin} width={390} height={410} labels />
        <ul className="tw-list">
          {STAGES.map((s) => {
            const n = poopsFor(s.cm)
            const done = count >= n
            return (
              <li key={s.id}>
                <i className={done ? 'done' : ''} />
                <b>{s.name}</b>
                <span>{fmtStage(s.cm)}</span>
                <em>{done ? reachedAt(n) : `noch ${(n - count).toLocaleString('de-DE')}`}</em>
              </li>
            )
          })}
        </ul>
        <p className="tw-note">Gerechnet mit {CM_PER_POOP} cm pro Haufen. Jeder Eintrag zählt, auch die alten.</p>
      </div>
    </main>
  )
}
