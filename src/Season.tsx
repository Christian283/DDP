// Saisonales: Weihnachtszeit (1. Dezember bis 6. Januar) mit Mütze und Schneefall beim Öffnen.
import { useEffect, useState } from 'react'

export function isXmas(d = new Date()) {
  return d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6)
}

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// Leichter Schneefall für ein paar Sekunden nach dem Öffnen der App, dann ist Ruhe.
export function Snow() {
  const [on, setOn] = useState(() => isXmas() && !reducedMotion())
  const [flakes] = useState(() =>
    Array.from({ length: 28 }, () => ({
      left: Math.random() * 100,
      size: 4 + Math.random() * 6,
      delay: Math.random() * 3,
      dur: 5 + Math.random() * 4,
      drift: (Math.random() - 0.5) * 80,
      op: 0.5 + Math.random() * 0.4,
    })),
  )
  useEffect(() => {
    if (!on) return
    const t = setTimeout(() => setOn(false), 12500)
    return () => clearTimeout(t)
  }, [on])
  if (!on) return null
  return (
    <div className="snow" aria-hidden="true">
      {flakes.map((f, i) => (
        <span
          key={i}
          style={
            {
              left: f.left + '%',
              width: f.size,
              height: f.size,
              opacity: f.op,
              animationDelay: f.delay + 's',
              animationDuration: f.dur + 's',
              '--drift': f.drift + 'px',
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  )
}
