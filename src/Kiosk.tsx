// Der Kiosk: Skins im Regal, oben auf dem Tresen wird anprobiert. Gekauft wird fürs ganze Rudel,
// welchen Skin man trägt, entscheidet jede Person selbst.
import { useEffect, useState } from 'react'
import { Coin, Skin } from './Skin'
import { poopsFor, STAGES } from './tower'
import { DAILY_CAP, FIRST_BONUS, PER_POOP, SKINS, TIER_BONUS, num, type SkinId } from './coins'

const EIFFEL = poopsFor(STAGES.find((s) => s.id === 'eiffel')!.cm)

function Awning() {
  return (
    <svg className="ki-awning" viewBox="0 0 390 90" aria-hidden="true">
      {Array.from({ length: 10 }, (_, i) => (
        <path key={i} d={`M${i * 39} 0h39v70a19.5 17 0 0 1-39 0z`} fill={i % 2 ? '#fff6e6' : '#c4541c'} stroke="#6b2a0b" strokeWidth="1" />
      ))}
    </svg>
  )
}

function Park() {
  return (
    <svg className="ki-park" viewBox="0 0 390 330" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect x="-400" width="1190" height="330" fill="#a9d8e6" />
      <circle cx="318" cy="128" r="24" fill="#fff0b8" />
      <path d="M26 150q4-18 22-14 8-16 24-6 18-4 18 14 8 2 6 10H24q-6-2 2-4z" fill="#fff" />
      <path d="M-400 226H0q90-50 200-22t190-20h400v146H-400z" fill="#8cc07a" />
      <path d="M-400 262H0q120-34 390-6h400v74H-400z" fill="#6ea65e" />
      <path d="M52 246v-40" stroke="#6b4023" strokeWidth="9" />
      <path d="M52 158c20 0 32 16 28 32 6 16-10 30-28 28-18 2-34-12-28-28-4-16 8-32 28-32z" fill="#4c8a4a" />
      <path d="M58 166c12 4 18 14 14 24" fill="none" stroke="#7cb86f" strokeWidth="5" strokeLinecap="round" />
    </svg>
  )
}

export function Kiosk({
  balance,
  owned,
  worn,
  towerCount,
  onBuy,
  onWear,
  onClose,
}: {
  balance: number
  owned: Set<string>
  worn: SkinId
  /** Haufen im höchsten Turm des Rudels, für den Weg zur Baskenmütze */
  towerCount: number
  onBuy: (id: SkinId) => Promise<boolean>
  onWear: (id: SkinId) => Promise<boolean>
  onClose: () => void
}) {
  const [sel, setSel] = useState<SkinId>(worn)
  const [ask, setAsk] = useState(false)
  const [busy, setBusy] = useState(false)
  const [plop, setPlop] = useState(0)
  const skin = SKINS.find((s) => s.id === sel)!
  const own = owned.has(sel)

  // Zurück-Geste am Handy schließt die Seite, statt die App zu verlassen
  useEffect(() => {
    window.addEventListener('popstate', onClose)
    return () => window.removeEventListener('popstate', onClose)
  }, [onClose])

  const pick = (id: SkinId) => {
    setSel(id)
    setAsk(false)
    setPlop((n) => n + 1)
  }
  const run = async (job: () => Promise<boolean>) => {
    if (busy) return
    setBusy(true)
    if (await job()) setPlop((n) => n + 1)
    setAsk(false)
    setBusy(false)
  }

  return (
    <main className="ki">
      <div className="ki-inner">
        <section className="ki-scene">
          <Park />
          <Awning />
          <div className="ki-top">
            <button onClick={() => history.back()} aria-label="Zurück">
              <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M14 4l-7 7 7 7" />
              </svg>
            </button>
            <h1>Kiosk</h1>
            <span className="ki-coins" aria-label={`${num(balance)} Goldköttel`}>
              <Coin size={24} />
              {num(balance)}
            </span>
          </div>
          <div className="ki-fig">
            <span key={plop} className={plop ? 'ki-plop' : ''}>
              <Skin id={sel} size={176} hat={false} />
            </span>
          </div>
          <div className="ki-counter" />
        </section>

        <section className="ki-shelves">
          {[0, 3, 6, 9].map((from) => (
            <div className="ki-shelf" key={from}>
              {SKINS.slice(from, from + 3).map((s) => (
                <button key={s.id} className={s.id === sel ? 'on' : ''} onClick={() => pick(s.id)} aria-pressed={s.id === sel} aria-label={`${s.name} anprobieren`}>
                  <span className="ki-item">
                    <Skin id={s.id} size={76} hat={false} />
                  </span>
                  <span className="ki-price">
                    {s.id === worn ? (
                      'Trägst du'
                    ) : owned.has(s.id) ? (
                      'Gehört euch'
                    ) : s.price == null ? (
                      'Eiffelturm'
                    ) : (
                      <>
                        <Coin size={15} />
                        {num(s.price)}
                      </>
                    )}
                  </span>
                </button>
              ))}
            </div>
          ))}
          <p className="ki-how">
            Pro Haufen gibt es {PER_POOP} Goldköttel, höchstens {DAILY_CAP}-mal pro Hund und Tag, dazu {FIRST_BONUS} für den ersten am Tag.
            Erfolge bringen {TIER_BONUS.bronze}, {TIER_BONUS.silver} oder {TIER_BONUS.gold}.
          </p>
        </section>

        <footer className="ki-foot">
          <b>{ask ? `${skin.name} für euer Rudel kaufen?` : skin.name}</b>
          {own ? (
            <button className="ki-btn wear" disabled={busy || sel === worn} onClick={() => run(() => onWear(sel))}>
              {sel === worn ? 'Trägst du gerade' : 'Anziehen'}
            </button>
          ) : skin.price == null ? (
            <button className="ki-btn" disabled>
              Noch {num(Math.max(0, EIFFEL - towerCount))} Haufen bis zum Eiffelturm
            </button>
          ) : balance < skin.price ? (
            <button className="ki-btn" disabled>
              Es fehlen noch {num(skin.price - balance)} Goldköttel
            </button>
          ) : ask ? (
            <div className="ki-ask">
              <button className="ki-btn no" disabled={busy} onClick={() => setAsk(false)}>
                Abbrechen
              </button>
              <button className="ki-btn" disabled={busy} onClick={() => run(() => onBuy(sel))}>
                Ja, <Coin size={20} /> {num(skin.price)}
              </button>
            </div>
          ) : (
            <button className="ki-btn" onClick={() => setAsk(true)}>
              Kaufen für <Coin size={21} /> {num(skin.price)}
            </button>
          )}
        </footer>
      </div>
    </main>
  )
}
