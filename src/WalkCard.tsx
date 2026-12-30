// Gassi-Karte auf „Heute“: Stempel für die Haufen, die heute noch Goldköttel bringen. Antippen öffnet den Kiosk.
import { DAILY_CAP, FIRST_BONUS, PER_POOP, dayEarned } from './coins'
import { Coin } from './Skin'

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

export function WalkCard({ count, onOpen }: { count: number; onOpen: () => void }) {
  const stamped = Math.min(count, DAILY_CAP)
  return (
    <button className="gk" onClick={onOpen} aria-label={`Gassi-Karte: ${stamped} von ${DAILY_CAP} Stempeln, heute ${dayEarned(count)} Goldköttel verdient. Kiosk öffnen`}>
      <span className="gk-head">
        <b>Gassi-Karte</b>
        <span>{new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'numeric' })}</span>
      </span>
      <span className="gk-row">
        {Array.from({ length: DAILY_CAP }, (_, i) => (
          <span key={i} className={'gk-stamp' + (i < stamped ? ' on' : '')}>
            {i < stamped ? <Paw tilt={TILT[i]} /> : `+${PER_POOP + (i === 0 ? FIRST_BONUS : 0)}`}
          </span>
        ))}
        <span className="gk-sum">
          <strong>
            {count ? `+${dayEarned(count)}` : '0'} <Coin size={26} />
          </strong>
          heute verdient
        </span>
      </span>
    </button>
  )
}
