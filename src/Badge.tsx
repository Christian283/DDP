// Abzeichen im Poop-Design: Medaille in Bronze/Silber/Gold, das Häufchen als Motiv mit passendem Zubehör.
import type { Tier } from './achievements'
import { Landmark, SIZE, type LandmarkId } from './Landmarks'

const TIERS: Record<Tier, { a: string; b: string; rim: string; ribbon: string; ribbon2: string }> = {
  bronze: { a: '#f0b27a', b: '#a8642e', rim: '#7a4520', ribbon: '#3f7fc4', ribbon2: '#2b5f99' },
  silver: { a: '#f4f6f9', b: '#9aa3ad', rim: '#6b737c', ribbon: '#d24b4b', ribbon2: '#9e3030' },
  gold: { a: '#ffe48a', b: '#d39a1c', rim: '#946a0c', ribbon: '#7a4fc0', ribbon2: '#583893' },
}

export function Badge({ id, tier, locked = false, size = 72 }: { id: string; tier: Tier; locked?: boolean; size?: number }) {
  const t = TIERS[tier]
  const g = `bdg-${tier}`
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={'badge-svg' + (locked ? ' locked' : '')}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={t.a} />
          <stop offset="1" stopColor={t.b} />
        </linearGradient>
        <linearGradient id="bdg-poop" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a8693a" />
          <stop offset="1" stopColor="#6e3f1d" />
        </linearGradient>
      </defs>
      {/* Band */}
      <path d="M34 66 26 97l11-6 6 8 7-27z" fill={t.ribbon} stroke={t.ribbon2} strokeWidth="2" strokeLinejoin="round" />
      <path d="M66 66l8 31-11-6-6 8-7-27z" fill={t.ribbon} stroke={t.ribbon2} strokeWidth="2" strokeLinejoin="round" />
      {/* Medaille mit gezacktem Rand */}
      <path d={rosette(50, 44, 38, 33, 20)} fill={`url(#${g})`} stroke={t.rim} strokeWidth="2" strokeLinejoin="round" />
      <circle cx="50" cy="44" r="28" fill="#fff8ec" stroke={t.rim} strokeWidth="2" />
      <circle cx="50" cy="44" r="24.5" fill="none" stroke={t.b} strokeWidth="1.2" strokeDasharray="2 3" opacity=".6" />
      {locked ? (
        <text x="50" y="56" textAnchor="middle" fontSize="34" fontWeight="900" fill={t.rim} fontFamily="system-ui, sans-serif">
          ?
        </text>
      ) : (
        <Motif id={id} />
      )}
      {/* Glanz */}
      <path d="M22 30a30 30 0 0 1 18-16" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".55" />
    </svg>
  )
}

/** Stern-/Rosettenform für den Medaillenrand */
function rosette(cx: number, cy: number, r1: number, r2: number, n: number) {
  const pts: string[] = []
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? r2 : r1
    const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2
    pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`)
  }
  return 'M' + pts.join('L') + 'Z'
}

/** Kleines Häufchen (gleiche Form wie das große), x/y = Mitte, s = Maßstab */
function MiniPoop({ x = 50, y = 51, s = 0.34, face = true, sleepy = false }: { x?: number; y?: number; s?: number; face?: boolean; sleepy?: boolean }) {
  return (
    <g transform={`translate(${x - 60 * s} ${y - 70 * s}) scale(${s})`}>
      <g fill="url(#bdg-poop)" stroke="#5a3418" strokeWidth="5" strokeLinejoin="round">
        <rect x="14" y="78" width="92" height="30" rx="15" />
        <rect x="24" y="54" width="72" height="28" rx="14" />
        <rect x="36" y="32" width="48" height="26" rx="13" />
      </g>
      {face && (
        <g>
          {sleepy ? (
            <g fill="none" stroke="#2a1608" strokeWidth="4.5" strokeLinecap="round">
              <path d="M40 68q6 5 12 0" />
              <path d="M68 68q6 5 12 0" />
            </g>
          ) : (
            <g>
              <ellipse cx="46" cy="66" rx="7.5" ry="8.5" fill="#fff" />
              <ellipse cx="74" cy="66" rx="7.5" ry="8.5" fill="#fff" />
              <circle cx="47.5" cy="67.5" r="4" fill="#2a1608" />
              <circle cx="75.5" cy="67.5" r="4" fill="#2a1608" />
            </g>
          )}
          <path d="M46 88q14 12 28 0" fill="none" stroke="#2a1608" strokeWidth="4.5" strokeLinecap="round" />
        </g>
      )}
    </g>
  )
}

const star = (cx: number, cy: number, r: number, fill = '#ffd23f') => (
  <path
    d={`M${cx} ${cy - r}L${cx + r * 0.28} ${cy - r * 0.28}L${cx + r} ${cy}L${cx + r * 0.28} ${cy + r * 0.28}L${cx} ${cy + r}L${cx - r * 0.28} ${cy + r * 0.28}L${cx - r} ${cy}L${cx - r * 0.28} ${cy - r * 0.28}Z`}
    fill={fill}
  />
)

/** Turm-Trophäen: das Vorbild, daneben ein gleich hoher Stapel */
function TowerMotif({ id }: { id: LandmarkId }) {
  const { l, r, h } = SIZE[id]
  const s = Math.min(36 / h, 27 / (r - l))
  const top = 62 - h * s
  const n = Math.max(1, Math.round((62 - top - 8) / 4))
  return (
    <g>
      <Landmark id={id} x={43 - ((l + r) / 2) * s} y={62} pxPerCm={s} look="farbe" stroke={1.1} />
      {Array.from({ length: n }, (_, i) => (
        <rect key={i} x={60.5 + (i % 2)} y={58 - i * 4} width="11" height="4.6" rx="2.2" fill="#8a5229" stroke="#5a3418" strokeWidth="1" />
      ))}
      <MiniPoop x={66.5} y={62 - n * 4 - 3.5} s={0.13} />
      <path d="M30 62h40" stroke="#5a3418" strokeWidth="1.8" strokeLinecap="round" />
    </g>
  )
}

function Motif({ id }: { id: string }) {
  if (id.startsWith('turm-')) return <TowerMotif id={id.slice(5) as LandmarkId} />
  switch (id) {
    case 'uhrwerk':
      return (
        <g>
          <MiniPoop />
          <circle cx="68" cy="28" r="9" fill="#fff" stroke="#5a3418" strokeWidth="2" />
          <path d="M68 22v6l4 3" fill="none" stroke="#5a3418" strokeWidth="2" strokeLinecap="round" />
          <path d="M62 19l-2-2M74 19l2-2" stroke="#5a3418" strokeWidth="2" strokeLinecap="round" />
        </g>
      )
    case 'stahl':
      return (
        <g>
          <path d="M50 14c6 7 11 11 9 19-1 5-5 7-9 7s-8-2-9-7c-1-5 2-8 4-10 0 4 2 5 3 5-2-5 0-10 2-14z" fill="#ff7a1a" stroke="#c4440a" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M50 26c3 3 5 6 4 9-1 2-2 3-4 3s-4-1-4-3c0-3 2-5 4-9z" fill="#ffd23f" />
          <MiniPoop y={54} s={0.31} />
        </g>
      )
    case 'legende':
      return (
        <g>
          <MiniPoop y={54} s={0.32} />
          <path d="M37 36l-2-15 8 7 7-11 7 11 8-7-2 15z" fill="#ffd23f" stroke="#b07d10" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="50" cy="29" r="2.2" fill="#e0453a" />
          <circle cx="41" cy="31" r="1.6" fill="#3f8de0" />
          <circle cx="59" cy="31" r="1.6" fill="#3f8de0" />
        </g>
      )
    case 'maurer':
      return (
        <g>
          <MiniPoop y={54} s={0.32} />
          {/* Bauhelm */}
          <path d="M36 36c0-9 6-15 14-15s14 6 14 15z" fill="#ffc81e" stroke="#b58a00" strokeWidth="2" strokeLinejoin="round" />
          <rect x="32" y="34" width="36" height="5" rx="2.5" fill="#ffc81e" stroke="#b58a00" strokeWidth="2" />
          <path d="M50 21v13" stroke="#b58a00" strokeWidth="2" />
          {/* Ziegel */}
          <rect x="64" y="56" width="14" height="8" rx="1" fill="#c0502f" stroke="#7d2e17" strokeWidth="1.5" />
        </g>
      )
    case 'perfekt':
      return (
        <g>
          <ellipse cx="50" cy="26" rx="11" ry="3.5" fill="none" stroke="#ffcf33" strokeWidth="3" />
          <MiniPoop y={53} />
          {star(30, 30, 5)}
          {star(71, 34, 4)}
          {star(70, 60, 3.5)}
        </g>
      )
    case 'dripple':
      return (
        <g>
          <MiniPoop />
          <path d="M70 18c4 6 6 9 6 12a6 6 0 0 1-12 0c0-3 2-6 6-12z" fill="#5ab4f0" stroke="#2c7fbf" strokeWidth="1.8" />
          <path d="M31 26c2.5 4 4 6 4 8a4 4 0 0 1-8 0c0-2 1.5-4 4-8z" fill="#5ab4f0" stroke="#2c7fbf" strokeWidth="1.5" />
        </g>
      )
    case 'sturmflut':
      return (
        <g>
          <MiniPoop y={52} s={0.31} />
          {/* Regenschirm */}
          <path d="M30 31a20 14 0 0 1 40 0c-3-3-7-3-10 0-3-3-7-3-10 0-3-3-7-3-10 0-3-3-7-3-10 0z" fill="#e8513f" stroke="#a52d1f" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M50 17v-3" stroke="#a52d1f" strokeWidth="2" strokeLinecap="round" />
          {/* Wellen */}
          <path d="M26 66q4-4 8 0t8 0 8 0 8 0 8 0 8 0" fill="none" stroke="#2c7fbf" strokeWidth="3" strokeLinecap="round" />
        </g>
      )
    case 'geister':
      return (
        <g>
          <MiniPoop y={52} face={false} />
          {/* Bettlaken-Geist über dem Häufchen */}
          <path d="M33 66V40a17 17 0 0 1 34 0v26l-5-4-6 4-6-4-6 4-6-4z" fill="#fff" stroke="#8a8fa0" strokeWidth="2" strokeLinejoin="round" opacity=".95" />
          <ellipse cx="44" cy="42" rx="3" ry="4.2" fill="#2a2f3a" />
          <ellipse cx="56" cy="42" rx="3" ry="4.2" fill="#2a2f3a" />
          <ellipse cx="50" cy="52" rx="3" ry="2.4" fill="#2a2f3a" />
        </g>
      )
    case 'frueh':
      return (
        <g>
          <circle cx="50" cy="31" r="9" fill="#ffb02e" />
          <g stroke="#ffb02e" strokeWidth="2.5" strokeLinecap="round">
            <path d="M50 17v-3M37 22l-2-2M63 22l2-2M33 31h-3M67 31h3" />
          </g>
          <MiniPoop y={54} s={0.32} />
        </g>
      )
    case 'nacht':
      return (
        <g>
          <path d="M68 16a10 10 0 1 0 8 15 8 8 0 1 1-8-15z" fill="#ffe27a" stroke="#c9a33a" strokeWidth="1.5" />
          {star(32, 22, 3.5, '#ffe27a')}
          {star(40, 30, 2.5, '#ffe27a')}
          <MiniPoop y={53} sleepy />
        </g>
      )
    case 'hattrick':
      return (
        <g>
          <MiniPoop x={36} y={57} s={0.2} />
          <MiniPoop x={64} y={57} s={0.2} />
          <MiniPoop x={50} y={42} s={0.24} />
          <text x="50" y="28" textAnchor="middle" fontSize="10" fontWeight="900" fill="#e0453a" fontFamily="system-ui, sans-serif">
            ×3
          </text>
        </g>
      )
    case 'zeitreise':
      return (
        <g>
          <MiniPoop x={45} />
          {/* Sanduhr */}
          <g transform="translate(66 28)">
            <path d="M-6-10h12M-6 10h12" stroke="#7a4a1f" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M-5-9c0 6 4 6 4 9s-4 3-4 9h10c0-6-4-6-4-9s4-3 4-9z" fill="#dff1ff" stroke="#7a4a1f" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M-3 8c1-3 2-4 3-4s2 1 3 4z" fill="#e6a13a" />
          </g>
        </g>
      )
    case 'team':
      return (
        <g>
          <MiniPoop x={40} y={53} s={0.26} />
          <MiniPoop x={62} y={55} s={0.22} />
          <path d="M50 30c-3-5-11-3-9 3 1 3 9 8 9 8s8-5 9-8c2-6-6-8-9-3z" fill="#e85a6a" stroke="#a8303f" strokeWidth="1.6" />
        </g>
      )
    case 'welt':
      return (
        <g>
          <MiniPoop y={55} s={0.31} />
          <path d="M50 38c-6-8-10-12-10-17a10 10 0 0 1 20 0c0 5-4 9-10 17z" fill="#e8513f" stroke="#a52d1f" strokeWidth="1.8" />
          <circle cx="50" cy="21" r="3.6" fill="#fff" />
        </g>
      )
    case 'gewicht':
      return (
        <g>
          <MiniPoop y={50} />
          {/* Stirnband */}
          <path d="M38 42q12 -3 24 0" fill="none" stroke="#e0453a" strokeWidth="3.5" strokeLinecap="round" />
          {/* Hantel */}
          <g transform="translate(50 66)">
            <rect x="-11" y="-1.5" width="22" height="3" fill="#5c6670" />
            <rect x="-15" y="-5" width="5" height="10" rx="1.5" fill="#3a434c" />
            <rect x="10" y="-5" width="5" height="10" rx="1.5" fill="#3a434c" />
          </g>
        </g>
      )
    case 'weihnacht':
      return (
        <g>
          <MiniPoop y={54} s={0.32} />
          <path d="M37 37c2-10 9-17 18-17 5 0 8 3 9 6-4-1-7 1-8 4l2 7z" fill="#d6372b" stroke="#8e1f17" strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="34" y="34" width="28" height="6" rx="3" fill="#fffaf3" stroke="#c9b8a4" strokeWidth="1.5" />
          <circle cx="66" cy="26" r="3.6" fill="#fffaf3" stroke="#c9b8a4" strokeWidth="1.5" />
          {star(28, 56, 3)}
          {star(72, 58, 3)}
        </g>
      )
    default:
      return <MiniPoop />
  }
}
