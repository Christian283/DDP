// Kleine handgezeichnete Icons für die Konsistenz-Skala (überall gleich, egal ob Android oder iPhone).
const INK = '#2a1608'

function Eyes({ x1, x2, y, mood = 'ok' }: { x1: number; x2: number; y: number; mood?: 'ok' | 'grumpy' | 'worried' }) {
  return (
    <g>
      <ellipse cx={x1} cy={y} rx="3.6" ry="4" fill="#fff" />
      <ellipse cx={x2} cy={y} rx="3.6" ry="4" fill="#fff" />
      <circle cx={x1 + 0.8} cy={y + 0.8} r="1.9" fill={INK} />
      <circle cx={x2 + 0.8} cy={y + 0.8} r="1.9" fill={INK} />
      {mood === 'grumpy' && (
        <g stroke={INK} strokeWidth="2.2" strokeLinecap="round">
          <path d={`M${x1 - 4} ${y - 6}l7 2.5`} />
          <path d={`M${x2 + 4} ${y - 6}l-7 2.5`} />
        </g>
      )}
      {mood === 'worried' && (
        <g stroke={INK} strokeWidth="2.2" strokeLinecap="round">
          <path d={`M${x1 - 4} ${y - 4}l7 -2.5`} />
          <path d={`M${x2 + 4} ${y - 4}l-7 -2.5`} />
        </g>
      )}
    </g>
  )
}

export function ConsistencyIcon({ v, size = 40 }: { v: number; size?: number }) {
  const s = { width: size, height: size, viewBox: '0 0 64 64', 'aria-hidden': true } as const
  const stroke = { stroke: '#4a2a12', strokeWidth: 2.5, strokeLinejoin: 'round' as const }
  switch (v) {
    case 0: // Unbekannt: Häufchen-Geist
      return (
        <svg {...s}>
          <g className="ghosty">
            <path
              d="M14 56V30a18 18 0 0 1 36 0v26l-6-5-6 5-6-5-6 5-6-5z"
              fill="#fbf6ee"
              stroke="#b9a48c"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path d="M32 6c-3 4 5 6 2 10" fill="none" stroke="#b9a48c" strokeWidth="2.5" strokeLinecap="round" />
            <ellipse cx="25.5" cy="31" rx="3.4" ry="4.4" fill={INK} />
            <ellipse cx="38.5" cy="31" rx="3.4" ry="4.4" fill={INK} />
            <ellipse cx="32" cy="42" rx="3" ry="3.6" fill={INK} />
            <ellipse cx="21" cy="38" rx="3" ry="1.6" fill="#f3b3a5" opacity=".7" />
            <ellipse cx="43" cy="38" rx="3" ry="1.6" fill="#f3b3a5" opacity=".7" />
          </g>
        </svg>
      )
    case 1: // Ziegelstein
      return (
        <svg {...s}>
          <g transform="rotate(-6 32 34)">
            <rect x="7" y="18" width="50" height="32" rx="4" fill="#8a4b25" {...stroke} />
            <g stroke="#5a2f14" strokeWidth="2" strokeLinecap="round" opacity=".55">
              <path d="M9 34h46M23 18v16M41 34v16" />
            </g>
            <rect x="11" y="21" width="9" height="3" rx="1.5" fill="#fff" opacity=".22" />
          </g>
          <Eyes x1={25} x2={39} y={30} mood="grumpy" />
          <path d="M27 42h10" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      )
    case 2: // Baguette
      return (
        <svg {...s}>
          <g transform="rotate(-14 32 34)">
            <rect x="4" y="24" width="56" height="20" rx="10" fill="#8f5228" {...stroke} />
            <g fill="none" stroke="#5a2f14" strokeWidth="2" strokeLinecap="round" opacity=".5">
              <path d="M14 27q3 7 0 14M50 27q3 7 0 14" />
            </g>
            <ellipse cx="24" cy="28" rx="6" ry="1.6" fill="#fff" opacity=".25" />
          </g>
          <Eyes x1={26} x2={38} y={32} />
          <path d="M28 40q4 3 8 0" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      )
    case 3: // Bilderbuch
      return (
        <svg {...s}>
          <g fill="#9a5a2c" {...stroke}>
            <rect x="8" y="40" width="48" height="16" rx="8" />
            <rect x="14" y="28" width="36" height="15" rx="7.5" />
            <rect x="21" y="17" width="22" height="14" rx="7" />
            <path d="M33 6c-3 4 5 6 2 11" fill="none" strokeLinecap="round" />
          </g>
          <Eyes x1={26} x2={38} y={35} />
          <path d="M26 46q6 6 12 0" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M54 10l1.6 3.6 3.6 1.6-3.6 1.6L54 20.4l-1.6-3.6-3.6-1.6 3.6-1.6z" fill="#f2b632" />
          <path d="M9 14l1 2.2 2.2 1-2.2 1L9 20.4l-1-2.2-2.2-1 2.2-1z" fill="#f2b632" />
        </svg>
      )
    case 4: // Softeis
      return (
        <svg {...s}>
          <path
            d="M10 52c-4 0-4-6 0-7 0-7 6-9 10-8 1-8 7-11 13-10 0-5 5-9 8-7-1 3 4 6 6 10 6 1 8 7 6 11 4 1 6 4 3 8-1 2-4 3-6 3z"
            fill="#a8693a"
            {...stroke}
          />
          <path d="M18 52c0 4-1 7 2 7s2-3 2-7" fill="#a8693a" {...stroke} />
          <ellipse cx="30" cy="30" rx="5" ry="1.6" fill="#fff" opacity=".28" />
          <Eyes x1={26} x2={39} y={40} />
          <path d="M28 48q4.5 2 9 0" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      )
    default: // 5 Schokobrunnen
      return (
        <svg {...s}>
          <path
            d="M6 48c0-6 8-8 14-9 4-6 20-7 26-2 7 0 13 4 12 10-1 6-12 9-26 9S6 54 6 48z"
            fill="#b8814f"
            {...stroke}
          />
          <g fill="#b8814f" {...stroke}>
            <circle cx="14" cy="26" r="3.4" />
            <circle cx="50" cy="22" r="2.6" />
            <path d="M34 10c3 5 5 8 5 11a5 5 0 0 1-10 0c0-3 2-6 5-11z" />
          </g>
          <ellipse cx="22" cy="44" rx="5" ry="1.4" fill="#fff" opacity=".3" />
          <Eyes x1={26} x2={39} y={45} mood="worried" />
          <path d="M28 54q4.5 -3 9 0" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      )
  }
}
