// Kleine gemeinsame Helfer: localStorage, Toasts, Long-Press, Konfetti.
import { useEffect, useRef, useState } from 'react'

export const INVITE_KEY = 'ddp-pending-invite'
export const HH_KEY = 'ddp-household'
export const DOG_KEY = 'ddp-dog'
export const LOC_KEY = 'ddp-location'

export const locationOn = () => store(LOC_KEY) === 'on'

/** Aktueller Standort oder null (abgelehnt, nicht verfügbar, zu langsam). */
export function getPosition(timeout = 10000): Promise<{ lat: number; lng: number } | null> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null)
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout, maximumAge: 60_000 },
    )
  })
}

export const mapsLink = (lat: number, lng: number) => `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`

export function MiniMap({ lat, lng }: { lat: number; lng: number }) {
  const d = 0.0025
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${lng - d * 1.6},${lat - d},${lng + d * 1.6},${lat + d}&layer=mapnik&marker=${lat},${lng}`
  return (
    <div className="minimap">
      <iframe title="Standort" src={src} loading="lazy" />
      <a href={mapsLink(lat, lng)} target="_blank" rel="noreferrer">
        📍 In Karten öffnen
      </a>
    </div>
  )
}

export function store(k: string, v?: string | null) {
  try {
    if (v === undefined) return localStorage.getItem(k)
    if (v === null) localStorage.removeItem(k)
    else localStorage.setItem(k, v)
  } catch {
    /* ignore */
  }
  return null
}

export const errMsg = (e: unknown) => (e instanceof Error ? e.message : String(e))

// ---------- Toasts ----------

type ToastT = { id: number; text: string; kind: 'info' | 'error'; action?: { label: string; run: () => void } }
const toastListeners = new Set<(t: ToastT) => void>()
let toastId = 0

export function toast(text: string, opts: { kind?: 'info' | 'error'; action?: ToastT['action'] } = {}) {
  const t: ToastT = { id: ++toastId, text, kind: opts.kind ?? 'info', action: opts.action }
  toastListeners.forEach((f) => f(t))
}

export function Toaster() {
  const [items, setItems] = useState<ToastT[]>([])
  useEffect(() => {
    const add = (t: ToastT) => {
      setItems((xs) => [...xs.slice(-2), t])
      setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== t.id)), t.action ? 5000 : 3200)
    }
    toastListeners.add(add)
    return () => {
      toastListeners.delete(add)
    }
  }, [])
  return (
    <div className="toasts" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={'toast ' + t.kind}>
          <span>{t.text}</span>
          {t.action && (
            <button
              onClick={() => {
                t.action!.run()
                setItems((xs) => xs.filter((x) => x.id !== t.id))
              }}
            >
              {t.action.label}
            </button>
          )}
        </div>
      ))}
    </div>
  )
}

// ---------- Long-Press ----------

/** Liefert Props für einen Button: kurz tippen = onTap, gedrückt halten = onLong. */
export function useLongPress(onTap: () => void, onLong: () => void, ms = 550) {
  const timer = useRef<number | undefined>(undefined)
  const fired = useRef(false)
  const start = useRef<{ x: number; y: number } | null>(null)
  const [holding, setHolding] = useState(false)
  const clear = () => {
    window.clearTimeout(timer.current)
    setHolding(false)
  }
  return {
    holding,
    props: {
      onPointerDown: (e: React.PointerEvent) => {
        if (e.button !== 0) return
        fired.current = false
        start.current = { x: e.clientX, y: e.clientY }
        setHolding(true)
        timer.current = window.setTimeout(() => {
          fired.current = true
          setHolding(false)
          navigator.vibrate?.([15, 40, 15])
          onLong()
        }, ms)
      },
      onPointerMove: (e: React.PointerEvent) => {
        const s = start.current
        if (s && Math.hypot(e.clientX - s.x, e.clientY - s.y) > 12) clear()
      },
      onPointerUp: clear,
      onPointerLeave: clear,
      onPointerCancel: clear,
      onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
      onClick: () => {
        if (fired.current) {
          fired.current = false
          return
        }
        onTap()
      },
    },
  }
}

// ---------- Konfetti (kleine Emoji-Explosion) ----------

const BITS = ['💩', '✨', '🎉', '💩', '⭐', '💩']

export function Burst({ seed }: { seed: number }) {
  if (!seed) return null
  return (
    <div className="burst" key={seed} aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2 + (seed % 7) * 0.3
        const d = 110 + ((i * 37 + seed * 13) % 60)
        return (
          <span
            key={i}
            style={
              {
                '--x': `${Math.cos(a) * d}px`,
                '--y': `${Math.sin(a) * d - 30}px`,
                '--r': `${((i * 53) % 120) - 60}deg`,
                animationDelay: `${(i % 4) * 25}ms`,
              } as React.CSSProperties
            }
          >
            {BITS[(i + seed) % BITS.length]}
          </span>
        )
      })}
    </div>
  )
}
