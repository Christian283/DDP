import { isXmas } from './Season'
// Handgezeichnetes Häufchen (SVG), damit es überall gleich aussieht.
export function Poop({
  size = 120,
  ghost = false,
  happy = true,
  hat = isXmas(),
}: {
  size?: number
  ghost?: boolean
  happy?: boolean
  hat?: boolean
}) {
  const fill = ghost ? 'var(--card)' : 'url(#pg)'
  const stroke = ghost ? 'var(--ghost)' : '#5a3418'
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <linearGradient id="pg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a8693a" />
          <stop offset="1" stopColor="#6e3f1d" />
        </linearGradient>
      </defs>
      <g fill={fill} stroke={stroke} strokeWidth="3.5" strokeLinejoin="round" strokeDasharray={ghost ? '7 6' : undefined}>
        {!hat && <path d="M62 12c-4 8 10 12 6 20" fill="none" strokeLinecap="round" />}
        <rect x="14" y="78" width="92" height="30" rx="15" />
        <rect x="24" y="54" width="72" height="28" rx="14" />
        <rect x="36" y="32" width="48" height="26" rx="13" />
      </g>
      {!ghost && (
        <g>
          <g className="blink">
            <ellipse cx="46" cy="66" rx="6.5" ry="7.5" fill="#fff" />
            <ellipse cx="74" cy="66" rx="6.5" ry="7.5" fill="#fff" />
            <circle cx="47.5" cy="67.5" r="3.4" fill="#2a1608" />
            <circle cx="75.5" cy="67.5" r="3.4" fill="#2a1608" />
          </g>
          <path
            d={happy ? 'M46 88q14 12 28 0' : 'M48 93q12 -7 24 0'}
            fill="none"
            stroke="#2a1608"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <ellipse cx="54" cy="38" rx="9" ry="3.5" fill="#fff" opacity=".25" />
        </g>
      )}
      {hat && <SantaHat faded={ghost} />}
    </svg>
  )
}

/** Weihnachtsmütze, leicht schief aufgesetzt */
export function SantaHat({ faded = false }: { faded?: boolean }) {
  return (
    <g className="hat" opacity={faded ? 0.5 : 1} strokeLinejoin="round" strokeLinecap="round">
      <path d="M40 36C44 18 62 6 82 8c6 1 10 4 12 9-8-3-14 0-16 6l4 13z" fill="#d6372b" stroke="#8e1f17" strokeWidth="3" />
      <path d="M60 14c6-3 13-4 19-2" fill="none" stroke="#fff" strokeWidth="2.5" opacity=".35" />
      <rect x="34" y="31" width="54" height="13" rx="6.5" fill="#fffaf3" stroke="#c9b8a4" strokeWidth="2.5" />
      <circle cx="95" cy="19" r="7" fill="#fffaf3" stroke="#c9b8a4" strokeWidth="2.5" />
    </g>
  )
}
