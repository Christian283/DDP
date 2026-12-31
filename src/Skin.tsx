// Die Skins fürs Häufchen. Gleiche Figur wie in Poop.tsx, nur anders gefärbt und verkleidet.
import { Poop, SantaHat } from './Poop'
import { isXmas } from './Season'
import type { SkinId } from './coins'

/** Verlauf oben/unten und Kontur */
const LOOK: Record<Exclude<SkinId, 'original'>, [string, string, string]> = {
  schoko: ['#6b3a1e', '#3d1e0e', '#241007'],
  erdbeer: ['#ff9fb8', '#e8648a', '#8f2c4c'],
  minze: ['#aee6cf', '#6cc4a4', '#23614c'],
  pirat: ['#a8693a', '#6e3f1d', '#4a2a14'],
  astronaut: ['#a8693a', '#6e3f1d', '#4a2a14'],
  disco: ['#c9d3e6', '#7f8db0', '#363f5c'],
  gold: ['#ffe27a', '#d99a17', '#7a5206'],
  regenbogen: ['#ffffff', '#ffffff', '#4a2a14'],
  einhorn: ['#fffaf5', '#e6d9ee', '#6f5688'],
  baskenmuetze: ['#a8693a', '#6e3f1d', '#4a2a14'],
}
const ROWS = [
  [14, 78, 92, 30, 15],
  [24, 54, 72, 28, 14],
  [36, 32, 48, 26, 13],
]
const RAINBOW = ['#3f8fd2', '#ffd23f', '#e5533d']
/** Diese Skins haben schon etwas auf dem Kopf, da passt keine Weihnachtsmütze mehr */
const HEADGEAR: SkinId[] = ['pirat', 'astronaut', 'einhorn', 'baskenmuetze']

/** Farbe einer Lage im Turm, passend zum Skin */
export function stackColor(id: SkinId, i: number) {
  if (id === 'regenbogen') return ['#7a56b8', '#3f8fd2', '#6db84e', '#ffd23f', '#f58a2c', '#e5533d'][i % 6]
  if (id === 'erdbeer') return '#f4819f'
  if (id === 'minze') return '#8dd5ba'
  if (id === 'schoko') return '#542c16'
  if (id === 'disco') return ['#a4b0cb', '#c9d3e6', '#8f9cbd'][i % 3]
  if (id === 'gold') return '#ecbd49'
  if (id === 'einhorn') return ['#fffaf5', '#ff9fc4', '#fffaf5', '#8fd0f0'][i % 4]
  return '#a3521f'
}

export function Skin({ id, size = 120, hat = isXmas() }: { id: SkinId; size?: number; hat?: boolean }) {
  if (id === 'original') return <Poop size={size} hat={hat} />
  const [a, b, line] = LOOK[id]
  const head = HEADGEAR.includes(id)
  const g = 'sk-' + id
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true" style={{ overflow: 'visible' }}>
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
        <clipPath id={g + '-c'}>
          {ROWS.map(([x, y, w, h, r]) => (
            <rect key={y} x={x} y={y} width={w} height={h} rx={r} />
          ))}
        </clipPath>
      </defs>
      {id === 'einhorn' && (
        <g stroke={line} strokeWidth="3" strokeLinejoin="round">
          <path d="M80 34c16-6 26 4 22 14 12 0 16 12 8 20 8 8 2 20-8 18L88 70z" fill="#ff9fc4" />
          <path d="M82 42c10-2 16 4 13 11 8 1 10 9 4 14L86 66z" fill="#8fd0f0" />
        </g>
      )}
      {!head && !hat && <path d="M62 12c-4 8 10 12 6 20" fill="none" stroke={line} strokeWidth="3.5" strokeLinecap="round" />}
      <g stroke={line} strokeWidth="3.5">
        {ROWS.map(([x, y, w, h, r], i) => (
          <rect key={y} x={x} y={y} width={w} height={h} rx={r} fill={id === 'regenbogen' ? RAINBOW[i] : `url(#${g})`} />
        ))}
      </g>
      <g clipPath={`url(#${g}-c)`}>
        <Pattern id={id} />
        {id !== 'regenbogen' && <path d="M84 30v28h12v24h10v30H92V84H82V58H72V30z" fill={line} opacity=".13" />}
      </g>
      <ellipse cx="50" cy="39" rx="8" ry="3.2" fill="#fff" opacity=".4" />

      {id === 'disco' ? (
        <g>
          <path d="M34 58h52l-3 13q-10 5-19-1l-4-6-4 6q-9 6-19 1z" fill="#1d1f2c" stroke="#1d1f2c" strokeWidth="3" strokeLinejoin="round" />
          <path d="M41 62h6l-4 7zM69 62h6l-4 7z" fill="#ff8fc0" />
        </g>
      ) : (
        <g className="blink">
          {(id === 'pirat' ? [46] : [46, 74]).map((x) => (
            <g key={x}>
              <ellipse cx={x} cy="66" rx="6.5" ry="7.5" fill="#fff" stroke={['einhorn', 'gold', 'minze'].includes(id) ? line : 'none'} strokeWidth="1.8" />
              <circle cx={x + 1.5} cy="67.5" r="3.4" fill="#2a1608" />
            </g>
          ))}
        </g>
      )}
      {id !== 'baskenmuetze' && (
        <path d={id === 'astronaut' ? 'M46 97q14 9 28 0' : 'M46 88q14 12 28 0'} fill="none" stroke="#2a1608" strokeWidth="3.5" strokeLinecap="round" />
      )}
      <Extras id={id} />
      {hat && !head && <SantaHat />}
    </svg>
  )
}

function Pattern({ id }: { id: SkinId }) {
  switch (id) {
    case 'regenbogen':
      return (
        <g>
          <path d="M30 45h60v14H30z" fill="#f58a2c" />
          <path d="M20 68h80v15H20z" fill="#6db84e" />
          <path d="M10 93h100v17H10z" fill="#7a56b8" />
        </g>
      )
    case 'erdbeer':
      return (
        <g>
          {[[42, 40, 20], [66, 37, -40], [78, 48, 60], [30, 62, -20], [60, 60, 80], [90, 64, 10], [26, 88, 50], [38, 98, -30], [84, 98, 30], [96, 88, -60], [64, 101, 10]].map(([x, y, r]) => (
            <rect key={x} x={x - 4} y={y - 1.5} width="8" height="3.4" rx="1.7" fill={['#fff', '#ffe27a', '#7fd0e8'][x % 3]} transform={`rotate(${r} ${x} ${y})`} />
          ))}
        </g>
      )
    case 'minze':
      return (
        <g fill="#5a2f18">
          {[[44, 42], [68, 38], [76, 50], [32, 66], [60, 58], [88, 72], [24, 92], [36, 100], [84, 96], [98, 90], [61, 102]].map(([x, y]) => (
            <path key={x} d={`M${x - 4} ${y + 3}l3-7 6 2 1 5z`} />
          ))}
        </g>
      )
    case 'disco':
      return (
        <g>
          <g stroke="#4c5878" strokeWidth="1.2" opacity=".75">
            {[38, 47, 56, 65, 74, 83, 92, 101].map((y) => (
              <path key={y} d={`M0 ${y}h120`} />
            ))}
            {[12, 22, 32, 42, 52, 62, 72, 82, 92, 102].map((x) => (
              <path key={x} d={`M${x} 20v95`} />
            ))}
          </g>
          {([[42, 38, '#ff8fc0'], [72, 47, '#ffe27a'], [32, 56, '#7fe0e8'], [82, 56, '#fff'], [22, 83, '#ffe27a'], [92, 83, '#ff8fc0'], [52, 92, '#fff'], [72, 101, '#7fe0e8'], [32, 101, '#ff8fc0'], [62, 65, '#fff']] as const).map(([x, y, c]) => (
            <rect key={`${x}-${y}`} x={x} y={y} width="10" height="9" fill={c} />
          ))}
        </g>
      )
  }
  return null
}

function Extras({ id }: { id: SkinId }) {
  switch (id) {
    case 'pirat':
      return (
        <g>
          <path d="M28 52l66 12" stroke="#1d1a1a" strokeWidth="3" />
          <path d="M65 59h18q0 16-9 16t-9-16z" fill="#1d1a1a" />
          <path d="M22 36C26 10 46 2 60 14 74 2 94 10 98 36 78 26 42 26 22 36z" fill="#2b2a33" stroke="#121117" strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M24 35c22-9 50-9 72 0" fill="none" stroke="#e9b949" strokeWidth="3" />
          <circle cx="60" cy="19" r="5" fill="#fff" />
          <path d="M57 23h6v4h-6z" fill="#fff" />
          <path d="M50 27l20-5M50 22l20 5" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
          <circle cx="58.3" cy="19" r="1.3" fill="#121117" />
          <circle cx="62" cy="19" r="1.3" fill="#121117" />
        </g>
      )
    case 'astronaut':
      return (
        <g>
          <path d="M60 14V3" stroke="#6b7684" strokeWidth="3.5" />
          <circle cx="60" cy="1" r="4.5" fill="#e8643f" stroke="#8c2f16" strokeWidth="2.5" />
          <path d="M12 80V60a48 48 0 0 1 96 0v20z" fill="#cfeaf6" opacity=".2" />
          <path d="M12 80V60a48 48 0 0 1 96 0v20" fill="none" stroke="#6b7684" strokeWidth="4" />
          <path d="M24 52a37 37 0 0 1 18-24" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
          <rect x="6" y="76" width="108" height="13" rx="6.5" fill="#f3f5f8" stroke="#6b7684" strokeWidth="3.5" />
          <circle cx="26" cy="82.5" r="2.6" fill="#e8643f" />
          <circle cx="36" cy="82.5" r="2.6" fill="#4b9fd1" />
        </g>
      )
    case 'gold':
      return (
        <g fill="#fff" stroke="#d99a17" strokeWidth="1.8">
          {[[20, 40, 8], [100, 46, 10], [94, 16, 6]].map(([x, y, r]) => (
            <path key={x} d={`M${x} ${y - r}q1.5 ${r - 1.5} ${r} ${r}q-${r - 1.5} 1.5 -${r} ${r}q-1.5 -${r - 1.5} -${r} -${r}q${r - 1.5} -1.5 ${r} -${r}z`} />
          ))}
        </g>
      )
    case 'einhorn':
      return (
        <g strokeLinejoin="round">
          <path d="M50 34L60-6l12 38z" fill="#ffd75e" stroke="#9c6d10" strokeWidth="3" />
          <path d="M55 22l13-4M57 12l8-3" stroke="#9c6d10" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M36 38c-4-14 2-18 8-18 0 8 0 12-2 16z" fill="#fffaf5" stroke="#6f5688" strokeWidth="3" />
          <path d="M70 34c-14-8-26 0-24 8 8-4 14 0 24-2z" fill="#ff9fc4" stroke="#6f5688" strokeWidth="3" />
          <ellipse cx="36" cy="78" rx="5" ry="3" fill="#ff9fc4" opacity=".8" />
          <ellipse cx="84" cy="78" rx="5" ry="3" fill="#ff9fc4" opacity=".8" />
        </g>
      )
    case 'baskenmuetze':
      return (
        <g>
          <path d="M30 36C24 18 50 8 70 12c20 3 28 14 20 22-16 8-44 9-60 2z" fill="#2f4a8a" stroke="#182849" strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M64 12l3-9" stroke="#182849" strokeWidth="4" strokeLinecap="round" />
          <path d="M36 26c6-7 14-9 22-9" fill="none" stroke="#fff" strokeWidth="3" opacity=".35" strokeLinecap="round" />
          <path d="M60 83c-5-6-14-4-15 1-2 3-6 3-8 0 0 8 16 11 23 4 7 7 23 4 23-4-2 3-6 3-8 0-1-5-10-7-15-1z" fill="#2a1608" />
          <path d="M54 95q6 4 12 0" fill="none" stroke="#2a1608" strokeWidth="3" strokeLinecap="round" />
        </g>
      )
  }
  return null
}

/** Goldköttel */
export function Coin({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ flex: 'none' }}>
      <circle cx="12" cy="12" r="10.6" fill="#f5b92e" stroke="#8a5a08" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="7.9" fill="#ffd968" />
      <g fill="#9a620d">
        <rect x="9.2" y="6.8" width="5.6" height="3.4" rx="1.7" />
        <rect x="7.6" y="9.8" width="8.8" height="3.6" rx="1.8" />
        <rect x="6.2" y="13" width="11.6" height="4" rx="2" />
      </g>
    </svg>
  )
}
