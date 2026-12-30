// Trophäen-Seite (Raster aller Abzeichen mit Fortschritt) und das Popup beim Freischalten.
import { useEffect, useState } from 'react'
import { ACHIEVEMENTS, GROUPS, TIER_LABEL, type AchievementDef, type Progress } from './achievements'
import type { Dog } from './api'
import { Badge } from './Badge'
import { Burst } from './ui'

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric', year: 'numeric' })

const progressText = (a: AchievementDef, p: Progress) =>
  p.done ? (p.at ? `✓ ${fmtDate(p.at)}` : '✓ geschafft') : p.target === 1 ? 'noch offen' : `${p.value}/${p.target} ${a.unit}`.trim()

export function Trophies({ dog, progress }: { dog: Dog; progress: Record<string, Progress> }) {
  const [open, setOpen] = useState<AchievementDef | null>(null)
  const done = ACHIEVEMENTS.filter((a) => progress[a.id]?.done)
  const tiers = (['gold', 'silver', 'bronze'] as const).map((t) => ({ t, n: done.filter((a) => a.tier === t).length }))

  return (
    <main>
      <section className="card trophy-head">
        <div className="trophy-count">
          <b>{done.length}</b>
          <span>von {ACHIEVEMENTS.length} Erfolgen</span>
        </div>
        <div className="pbar lg">
          <i style={{ width: `${(done.length / ACHIEVEMENTS.length) * 100}%` }} />
        </div>
        <div className="tier-row">
          {tiers.map(({ t, n }) => (
            <span key={t} className={'tier-pill ' + t}>
              {n}× {TIER_LABEL[t]}
            </span>
          ))}
        </div>
        <p className="muted small">für {dog.emoji} {dog.name}</p>
      </section>

      {GROUPS.map((g) => (
        <section key={g} className="card">
          <h3>{g}</h3>
          <div className="trophy-grid">
            {ACHIEVEMENTS.filter((a) => a.group === g).map((a, i) => {
              const p = progress[a.id]
              return (
                <button
                  key={a.id}
                  className={'trophy' + (p.done ? ' done' : '')}
                  onClick={() => setOpen(a)}
                  style={{ animationDelay: `${i * 40}ms` }}
                >
                  <Badge id={a.id} tier={a.tier} locked={!p.done} size={68} />
                  <b>{a.title}</b>
                  {!p.done && p.target > 1 && (
                    <span className="pbar">
                      <i style={{ width: `${(p.value / p.target) * 100}%` }} />
                    </span>
                  )}
                  <small>{progressText(a, p)}</small>
                </button>
              )
            })}
          </div>
        </section>
      ))}

      {open && <TrophySheet a={open} p={progress[open.id]} dog={dog} onClose={() => setOpen(null)} />}
    </main>
  )
}

function TrophySheet({ a, p, dog, onClose }: { a: AchievementDef; p: Progress; dog: Dog; onClose: () => void }) {
  const [closing, setClosing] = useState(false)
  const close = () => {
    setClosing(true)
    setTimeout(onClose, 180)
  }
  return (
    <div className={'sheet-bg' + (closing ? ' out' : '')} onClick={close}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="grip" />
        <div className={p.done ? 'plop' : ''}>
          <Badge id={a.id} tier={a.tier} locked={!p.done} size={150} />
        </div>
        <h2>
          {`${a.emoji} ${a.title}`.trim()}
        </h2>
        <p className={'tier-pill ' + a.tier}>{TIER_LABEL[a.tier]}</p>
        <p>{a.desc}</p>
        {p.done ? (
          <p className="muted">
            {a.cheer(dog.name)}
            {p.at && (
              <>
                <br />
                Geschafft am {fmtDate(p.at)}
              </>
            )}
          </p>
        ) : (
          <>
            {p.target > 1 && (
              <div className="pbar lg">
                <i style={{ width: `${(p.value / p.target) * 100}%` }} />
              </div>
            )}
            <p className="muted">{p.note ?? (p.target > 1 ? `${p.value} von ${p.target} ${a.unit}`.trim() : 'Noch nicht freigeschaltet')}</p>
          </>
        )}
        <button className="secondary" onClick={close}>
          Schließen
        </button>
      </div>
    </div>
  )
}

export type Unlock = { dog: Dog; a: AchievementDef }

/** Popup „Neuer Erfolg!“ mit Konfetti. Zeigt die Warteschlange nacheinander. */
export function UnlockPopup({ queue, onNext, onShowAll }: { queue: Unlock[]; onNext: () => void; onShowAll: () => void }) {
  const cur = queue[0]
  const [seed, setSeed] = useState(0)
  useEffect(() => {
    if (!cur) return
    setSeed((s) => s + 1)
    navigator.vibrate?.([40, 60, 40, 60, 120])
  }, [cur])
  if (!cur) return null
  return (
    <div className="unlock-bg" onClick={onNext}>
      <div className="unlock card" onClick={(e) => e.stopPropagation()} key={cur.dog.id + cur.a.id}>
        <p className="unlock-kicker">🏆 Neuer Erfolg!</p>
        <div className="unlock-badge">
          <div className="plop">
            <Badge id={cur.a.id} tier={cur.a.tier} size={160} />
          </div>
          <Burst seed={seed} />
        </div>
        <h2>{cur.a.title}</h2>
        <p className={'tier-pill ' + cur.a.tier}>
          {cur.dog.emoji} {cur.dog.name} · {TIER_LABEL[cur.a.tier]}
        </p>
        <p>{cur.a.cheer(cur.dog.name)}</p>
        <button className="primary" onClick={onNext}>
          {queue.length > 1 ? `Juhu! Weiter (${queue.length - 1})` : 'Juhu! 🎉'}
        </button>
        <button
          className="link"
          onClick={() => {
            onShowAll()
          }}
        >
          Alle Erfolge ansehen
        </button>
      </div>
    </div>
  )
}
