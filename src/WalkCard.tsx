// Gassi-Karte auf „Heute“ (Stempel für die Haufen, die heute noch etwas bringen, und der Level-Balken),
// dazu die Übersicht aller Level und der Bildschirm beim Aufstieg.
import { useEffect, useState } from 'react'
import { DAILY_CAP, FIRST_BONUS, LEVELS, PER_POOP, TIER_BONUS, dayEarned, levelOf, num, type SkinId } from './xp'
import { Skin } from './Skin'

const TILT = [-14, 9, -5]

function Paw({ tilt }: { tilt: number }) {
  return (
    <svg className="gk-paw" viewBox="0 0 40 40" aria-hidden="true" style={{ rotate: `${tilt}deg` }}>
      <ellipse cx="9" cy="18" rx="4" ry="5.5" />
      <ellipse cx="16" cy="10" rx="4" ry="6" />
      <ellipse cx="25" cy="10" rx="4" ry="6" />
      <ellipse cx="32" cy="18" rx="4" ry="5.5" />
      <path d="M20.500 19c6 0 11 6 11 11 0 6-6 5-11 5s-11 1-11-5c0-5 5-11 11-11z" />
    </svg>
  )
}

export function WalkCard({ count, xp }: { count: number; xp: number }) {
  const [open, setOpen] = useState(false)
  const l = levelOf(xp)
  const stamped = Math.min(count, DAILY_CAP)
  return (
    <>
      <button className="gk" onClick={() => setOpen(true)}>
        <span className="gk-head">
          <b>Gassi-Karte</b>
          <span>{new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'numeric' })}</span>
        </span>
        <span className="gk-row" role="img" aria-label={`${stamped} von ${DAILY_CAP} Stempeln, heute ${dayEarned(count)} verdient`}>
          {Array.from({ length: DAILY_CAP }, (_, i) => (
            <span key={i} className={'gk-stamp' + (i < stamped ? ' on' : '')}>
              {i < stamped ? <Paw tilt={TILT[i]} /> : `+${PER_POOP + (i === 0 ? FIRST_BONUS : 0)}`}
            </span>
          ))}
          <span className="gk-sum">
            <strong>{count ? `+${dayEarned(count)}` : '0'}</strong>
            heute verdient
          </span>
        </span>
        <span className="gk-level">
          <b>{l.name}</b>
          <span>{l.next ? `noch ${num(l.missing)} XP bis ${l.next.name}` : `${num(xp)} XP`}</span>
        </span>
        <span className="gk-bar">
          <i style={{ width: `${l.part * 100}%` }} />
        </span>
      </button>
      {open && <Levels xp={xp} onClose={() => setOpen(false)} />}
    </>
  )
}

function Levels({ xp, onClose }: { xp: number; onClose: () => void }) {
  const [closing, setClosing] = useState(false)
  const close = () => {
    setClosing(true)
    setTimeout(onClose, 180)
  }
  const { level } = levelOf(xp)
  return (
    <div className={'sheet-bg' + (closing ? ' out' : '')} onClick={close}>
      <div className="sheet lv" onClick={(e) => e.stopPropagation()}>
        <div className="grip" />
        <h2>{num(xp)} XP im Rudel</h2>
        <p className="muted small">
          {PER_POOP} pro Haufen, höchstens {DAILY_CAP} pro Hund und Tag, dazu {FIRST_BONUS} für den ersten am Tag. Erfolge bringen{' '}
          {TIER_BONUS.bronze}, {TIER_BONUS.silver} oder {TIER_BONUS.gold}. Goldköttel für den Kiosk gibt es genauso viele dazu.
        </p>
        <ol>
          {LEVELS.map((l, i) => (
            <li key={l.name} className={i + 1 === level ? 'now' : i < level ? 'done' : ''}>
              <span>{i + 1}</span>
              <b>{l.name}</b>
              <em>{i ? `${num(l.xp)} XP` : 'Start'}</em>
            </li>
          ))}
        </ol>
        <button className="secondary" onClick={close}>
          Schließen
        </button>
      </div>
    </div>
  )
}

/** Hundemarke mit Levelzahl */
function Tag({ n }: { n: number }) {
  return (
    <svg className="lu-tag" viewBox="0 0 100 118" aria-hidden="true">
      <circle cx="50" cy="12" r="9" fill="none" stroke="#6b7684" strokeWidth="5" />
      <path d="M50 20c8 0 10 6 16 8 14 3 30 12 30 40 0 27-20 46-46 46S4 95 4 68c0-28 16-37 30-40 6-2 8-8 16-8z" fill="#f5b92e" stroke="#7a4b06" strokeWidth="4.5" />
      <circle cx="50" cy="70" r="35" fill="#ffd968" stroke="#c98a14" strokeWidth="2.5" />
      <circle cx="50" cy="28" r="3.5" fill="#7a4b06" />
      <text x="50" y="87" textAnchor="middle" fontSize={n < 10 ? 50 : 44} fontWeight="900" fill="#4a2a05">
        {n}
      </text>
    </svg>
  )
}

const RAYS = Array.from({ length: 14 }, (_, i) => {
  const p = (a: number) => `${(195 + 900 * Math.cos(a)).toFixed(0)} ${(300 + 900 * Math.sin(a)).toFixed(0)}`
  const t = (i / 14) * Math.PI * 2
  return `M195 300L${p(t)}L${p(t + 0.2)}z`
}).join('')

export function LevelUp({ level, xp, skin, onClose, onKiosk }: { level: number; xp: number; skin: SkinId; onClose: () => void; onKiosk: () => void }) {
  useEffect(() => {
    navigator.vibrate?.([40, 60, 40, 60, 120])
  }, [level])
  return (
    <main className="lu" role="dialog" aria-modal="true" aria-label="Neues Level">
      <svg className="lu-bg" viewBox="0 0 390 844" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
        <path d={RAYS} fill="#d9632a" />
        <path d="M-300 60C80 210 120 150 172 172M690 60C310 210 270 150 218 172" fill="none" stroke="#7d1f1f" strokeWidth="22" />
        <path d="M-300 60C80 210 120 150 172 172M690 60C310 210 270 150 218 172" fill="none" stroke="#f3d3a8" strokeWidth="2.5" strokeDasharray="7 7" />
      </svg>
      <Tag n={level} />
      <div className="lu-foot">
        <span className="lu-fig">
          <Skin id={skin} size={124} />
        </span>
        <h1>
          Level {level}: {LEVELS[level - 1].name}
        </h1>
        <p>Euer Rudel hat zusammen {num(xp)} XP gesammelt.</p>
        <button className="gold-btn" onClick={onClose}>
          Weiter
        </button>
        <button className="lu-link" onClick={onKiosk}>
          Zum Kiosk
        </button>
      </div>
    </main>
  )
}
