// Gewicht: aktueller Stand, Verlaufskurve und Messungen pro Hund.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api, type Dog, type Weight as WeightT } from './api'
import { ago, dayKey, dbUpdateHint } from './lib'
import { Poop } from './Poop'
import { errMsg, toast } from './ui'

const kg = (n: number, digits = 1) =>
  n.toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: 2 })
const shortDate = (d: Date) => d.toLocaleDateString('de-DE', { day: 'numeric', month: 'short' }).replace(/\.$/, '')
const longDate = (iso: string) => {
  const d = new Date(iso)
  const k = dayKey(d)
  const now = new Date()
  if (k === dayKey(now)) return 'Heute'
  if (k === dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))) return 'Gestern'
  return d.toLocaleDateString('de-DE', {
    day: 'numeric',
    month: 'long',
    year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric',
  })
}
const isMissingTable = (m: string) => /dog_weights|schema cache|does not exist|relation/i.test(m)

const RANGES = [
  ['1M', 'Monat', 31],
  ['3M', '3 Monate', 92],
  ['1J', 'Jahr', 366],
  ['all', 'Alles', Infinity],
] as const
type Range = (typeof RANGES)[number][0]
let lastRange: Range = '3M'

type Sheet = { mode: 'new' } | { mode: 'edit'; w: WeightT }

export function Weight({ dog, nameOf }: { dog: Dog; nameOf: (uid: string) => string }) {
  const [all, setAll] = useState<WeightT[] | null>(null)
  const [err, setErr] = useState('')
  const [sheet, setSheet] = useState<Sheet | null>(null)
  const [range, setRangeState] = useState<Range>(lastRange)
  const [showAll, setShowAll] = useState(false)
  const setRange = (r: Range) => {
    lastRange = r
    setRangeState(r)
  }

  const load = useCallback(async () => {
    try {
      setAll(await api.listWeights(dog.household_id))
      setErr('')
    } catch (e) {
      setErr(errMsg(e))
    }
  }, [dog.household_id])

  useEffect(() => {
    load()
    const onVis = () => document.visibilityState === 'visible' && load()
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [load])

  // neueste zuerst
  const list = useMemo(() => (all ?? []).filter((w) => w.dog_id === dog.id), [all, dog.id])
  const days = RANGES.find((r) => r[0] === range)![2]
  const inRange = useMemo(
    () => list.filter((w) => Date.now() - new Date(w.measured_at).getTime() <= days * 86400e3),
    [list, days],
  )

  if (err)
    return (
      <main>
        <div className="card center-text">
          <Poop size={64} ghost />
          {isMissingTable(err) ? (
            <>
              <h3>Fast geschafft!</h3>
              <p className="muted">
                Für das Gewicht fehlt noch das Datenbank-Update. Einmal das SQL „Update 5“ in Supabase ausführen – dann
                geht’s hier los.
              </p>
            </>
          ) : (
            <p className="error">Gewicht konnte nicht geladen werden: {err}</p>
          )}
          <button className="secondary" onClick={load}>
            Nochmal versuchen
          </button>
        </div>
      </main>
    )

  if (!all)
    return (
      <div className="center-text loading">
        <div className="wobble">
          <Poop size={80} ghost />
        </div>
      </div>
    )

  const cur = list[0]
  const prev = list[1]
  const delta = cur && prev ? cur.weight_kg - prev.weight_kg : null
  const rangeDelta = inRange.length > 1 ? inRange[0].weight_kg - inRange[inRange.length - 1].weight_kg : null
  const rangeLabel = RANGES.find((r) => r[0] === range)![1]

  return (
    <main>
      {cur ? (
        <section className="card wt-hero">
          <div className="wt-scale" aria-hidden>
            ⚖️
          </div>
          <div className="wt-now rise" key={cur.id + cur.weight_kg}>
            {kg(cur.weight_kg)}
            <small> kg</small>
          </div>
          {delta != null && <Delta d={delta} suffix={` seit ${shortDate(new Date(prev!.measured_at))}`} />}
          <p className="muted small">
            {dog.name} · gewogen {ago(cur.measured_at).replace('vor 1 Tag', 'gestern')} von {nameOf(cur.logged_by)}
          </p>
        </section>
      ) : (
        <section className="card center-text wt-empty">
          <div className="wt-scale big" aria-hidden>
            ⚖️
          </div>
          <h2>Wie schwer ist {dog.name}?</h2>
          <p className="muted">Trag das Gewicht ab und zu ein – hier entsteht dann eine schöne Kurve.</p>
        </section>
      )}

      <button className="primary wt-add" onClick={() => setSheet({ mode: 'new' })}>
        ＋ Gewicht eintragen
      </button>

      {list.length > 0 && (
        <section className="card">
          <div className="wt-head">
            <h3>Verlauf</h3>
            <div className="seg" role="tablist">
              {RANGES.map(([r, label]) => (
                <button key={r} className={range === r ? 'on' : ''} onClick={() => setRange(r)} aria-pressed={range === r} title={label}>
                  {r === 'all' ? 'Alle' : r}
                </button>
              ))}
            </div>
          </div>
          {inRange.length === 0 ? (
            <p className="muted center-text wt-none">Keine Messung im letzten {rangeLabel === 'Alles' ? 'Zeitraum' : rangeLabel}.</p>
          ) : (
            <Chart key={range + inRange.length + dog.id} points={inRange.slice().reverse()} />
          )}
          {inRange.length === 1 && <p className="muted small center-text">Noch eine Messung, dann gibt’s eine Kurve 📈</p>}
          {rangeDelta != null && (
            <div className="wt-foot">
              <span>
                <small>Min</small>
                <b>{kg(Math.min(...inRange.map((w) => w.weight_kg)))}</b>
              </span>
              <span>
                <small>Max</small>
                <b>{kg(Math.max(...inRange.map((w) => w.weight_kg)))}</b>
              </span>
              <span>
                <small>{range === 'all' ? 'Insgesamt' : `im ${rangeLabel === 'Jahr' ? 'letzten Jahr' : rangeLabel === 'Monat' ? 'letzten Monat' : 'Zeitraum'}`}</small>
                <Delta d={rangeDelta} plain />
              </span>
            </div>
          )}
        </section>
      )}

      {list.length > 0 && (
        <section className="card">
          <h3>
            Messungen <span className="muted small">· {list.length}</span>
          </h3>
          <ul className="log">
            {(showAll ? list : list.slice(0, 8)).map((w, i) => {
              const before = list[i + 1]
              return (
                <li key={w.id}>
                  <button className="entry" onClick={() => setSheet({ mode: 'edit', w })}>
                    <span className="wt-date">{longDate(w.measured_at)}</span>
                    <span className="c">
                      <b className="wt-kg">{kg(w.weight_kg)} kg</b>
                      {w.note && <small className="note">„{w.note}“</small>}
                    </span>
                    {before && <Delta d={w.weight_kg - before.weight_kg} plain small />}
                    <span className="who">{nameOf(w.logged_by)}</span>
                    <span className="chev">›</span>
                  </button>
                </li>
              )
            })}
          </ul>
          {!showAll && list.length > 8 && (
            <button className="link" onClick={() => setShowAll(true)}>
              Alle {list.length} anzeigen
            </button>
          )}
        </section>
      )}

      {sheet && (
        <WeightSheet
          key={sheet.mode + (sheet.mode === 'edit' ? sheet.w.id : '')}
          sheet={sheet}
          dog={dog}
          last={cur?.weight_kg}
          who={sheet.mode === 'edit' ? nameOf(sheet.w.logged_by) : undefined}
          onClose={() => setSheet(null)}
          setAll={setAll}
          reload={load}
        />
      )}
    </main>
  )
}

function Delta({ d, suffix = '', plain, small }: { d: number; suffix?: string; plain?: boolean; small?: boolean }) {
  const r = Math.round(d * 100) / 100
  const cls = r > 0 ? 'up' : r < 0 ? 'down' : 'same'
  const arrow = r > 0 ? '▲' : r < 0 ? '▼' : '='
  const text = r === 0 ? '±0' : (r > 0 ? '+' : '−') + kg(Math.abs(r))
  return (
    <span className={'delta ' + cls + (plain ? ' plain' : '') + (small ? ' sm' : '')}>
      {!plain && <i>{arrow}</i>} {text} kg{suffix}
    </span>
  )
}

// ---------------- Diagramm ----------------

const W = 320
const H = 170
const PAD = { l: 34, r: 14, t: 16, b: 24 }

/** Glatte Kurve ohne Überschwinger (monotone kubische Interpolation) */
function smoothPath(pts: { x: number; y: number }[]) {
  const n = pts.length
  if (n < 2) return ''
  if (n === 2) return `M${pts[0].x},${pts[0].y}L${pts[1].x},${pts[1].y}`
  const dx = pts.slice(1).map((p, i) => p.x - pts[i].x || 1e-6)
  const sl = pts.slice(1).map((p, i) => (p.y - pts[i].y) / dx[i])
  const m = pts.map((_, i) => {
    if (i === 0) return sl[0]
    if (i === n - 1) return sl[n - 2]
    if (sl[i - 1] * sl[i] <= 0) return 0
    return (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / sl[i - 1] + (dx[i] + 2 * dx[i - 1]) / sl[i])
  })
  let d = `M${pts[0].x},${pts[0].y}`
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3
    d += `C${pts[i].x + h},${pts[i].y + m[i] * h} ${pts[i + 1].x - h},${pts[i + 1].y - m[i + 1] * h} ${pts[i + 1].x},${pts[i + 1].y}`
  }
  return d
}

function niceStep(span: number) {
  const raw = span / 3
  const p = 10 ** Math.floor(Math.log10(raw))
  for (const s of [1, 2, 2.5, 5, 10]) if (s * p >= raw) return s * p
  return 10 * p
}

function Chart({ points }: { points: WeightT[] }) {
  const svgRef = useRef<SVGSVGElement>(null)
  const [sel, setSel] = useState<number | null>(null)

  const g = useMemo(() => {
    const ts = points.map((w) => new Date(w.measured_at).getTime())
    const vs = points.map((w) => w.weight_kg)
    let t0 = Math.min(...ts)
    let t1 = Math.max(...ts)
    if (t1 - t0 < 86400e3) {
      t0 -= 86400e3
      t1 += 86400e3
    }
    let lo = Math.min(...vs)
    let hi = Math.max(...vs)
    const minSpan = Math.max(0.6, hi * 0.04)
    if (hi - lo < minSpan) {
      const mid = (hi + lo) / 2
      lo = mid - minSpan / 2
      hi = mid + minSpan / 2
    }
    const step = niceStep(hi - lo)
    lo = Math.floor(lo / step) * step
    hi = Math.ceil(hi / step) * step
    const ticks: number[] = []
    for (let v = lo; v <= hi + 1e-9; v += step) ticks.push(Math.round(v * 100) / 100)
    const x = (t: number) => PAD.l + ((t - t0) / (t1 - t0)) * (W - PAD.l - PAD.r)
    const y = (v: number) => PAD.t + (1 - (v - lo) / (hi - lo)) * (H - PAD.t - PAD.b)
    const pts = points.map((w, i) => ({ x: x(ts[i]), y: y(vs[i]), w }))
    const line = smoothPath(pts)
    const area = pts.length > 1 ? `${line}L${pts[pts.length - 1].x},${H - PAD.b}L${pts[0].x},${H - PAD.b}Z` : ''
    // x-Beschriftung: Anfang, Ende und ggf. Mitte
    const xs = [t0, t1]
    if (t1 - t0 > 20 * 86400e3) xs.splice(1, 0, (t0 + t1) / 2)
    return { pts, line, area, ticks, y, xLabels: xs.map((t) => ({ x: x(t), label: shortDate(new Date(t)) })) }
  }, [points])

  const pick = (clientX: number) => {
    const r = svgRef.current?.getBoundingClientRect()
    if (!r) return
    const px = ((clientX - r.left) / r.width) * W
    let best = 0
    g.pts.forEach((p, i) => {
      if (Math.abs(p.x - px) < Math.abs(g.pts[best].x - px)) best = i
    })
    setSel(best)
  }

  const last = g.pts[g.pts.length - 1]
  const s = sel != null ? g.pts[sel] : null
  const tipW = 92
  const tipX = s ? Math.min(Math.max(s.x - tipW / 2, 2), W - tipW - 2) : 0
  const tipY = s ? (s.y - 44 < 0 ? s.y + 12 : s.y - 44) : 0

  return (
    <svg
      ref={svgRef}
      className="wt-chart"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`Gewichtsverlauf: ${points.map((w) => `${shortDate(new Date(w.measured_at))} ${kg(w.weight_kg)} kg`).join(', ')}`}
      onPointerDown={(e) => pick(e.clientX)}
      onPointerMove={(e) => e.buttons && pick(e.clientX)}
      onPointerLeave={() => setSel(null)}
    >
      <defs>
        <linearGradient id="wt-fill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" className="wt-fill-top" />
          <stop offset="100%" className="wt-fill-bottom" />
        </linearGradient>
      </defs>
      {g.ticks.map((t) => (
        <g key={t} className="wt-grid">
          <line x1={PAD.l} x2={W - PAD.r} y1={g.y(t)} y2={g.y(t)} />
          <text x={PAD.l - 6} y={g.y(t) + 4} textAnchor="end">
            {kg(t, Number.isInteger(t) ? 0 : 1)}
          </text>
        </g>
      ))}
      {g.xLabels.map((l, i) => (
        <text
          key={i}
          className="wt-x"
          x={l.x}
          y={H - 6}
          textAnchor={i === 0 ? 'start' : i === g.xLabels.length - 1 ? 'end' : 'middle'}
        >
          {l.label}
        </text>
      ))}
      {g.area && <path className="wt-area" d={g.area} fill="url(#wt-fill)" />}
      {g.line && <path className="wt-line" d={g.line} pathLength={1} />}
      {g.pts.map((p, i) => (
        <circle
          key={p.w.id}
          className={'wt-dot' + (i === sel ? ' on' : '')}
          cx={p.x}
          cy={p.y}
          r={i === sel ? 5.5 : 3.5}
          style={{ animationDelay: `${0.25 + (i / Math.max(1, g.pts.length - 1)) * 0.7}s` }}
        />
      ))}
      <circle className="wt-ping" cx={last.x} cy={last.y} r={6} />
      <circle className="wt-last" cx={last.x} cy={last.y} r={6} />
      {s && (
        <g className="wt-tip">
          <line x1={s.x} x2={s.x} y1={PAD.t - 6} y2={H - PAD.b} />
          <rect x={tipX} y={tipY} width={tipW} height={34} rx={10} />
          <text x={tipX + tipW / 2} y={tipY + 15} textAnchor="middle" className="v">
            {kg(s.w.weight_kg)} kg
          </text>
          <text x={tipX + tipW / 2} y={tipY + 28} textAnchor="middle" className="d">
            {shortDate(new Date(s.w.measured_at))}
          </text>
        </g>
      )}
    </svg>
  )
}

// ---------------- Eintragen / Bearbeiten ----------------

const toDateInput = (iso: string) => dayKey(new Date(iso))
const parseKg = (s: string) => Number(s.replace(',', '.').replace(/[^\d.]/g, ''))

function WeightSheet({
  sheet,
  dog,
  last,
  who,
  onClose,
  setAll,
  reload,
}: {
  sheet: Sheet
  dog: Dog
  last?: number
  who?: string
  onClose: () => void
  setAll: React.Dispatch<React.SetStateAction<WeightT[] | null>>
  reload: () => Promise<void>
}) {
  const w = sheet.mode === 'edit' ? sheet.w : null
  const start = w?.weight_kg ?? last
  const [val, setVal] = useState(start != null ? kg(start) : '')
  const [date, setDate] = useState(toDateInput(w?.measured_at ?? new Date().toISOString()))
  const [note, setNote] = useState(w?.note ?? '')
  const [busy, setBusy] = useState(false)
  const [closing, setClosing] = useState(false)
  const [confirmDel, setConfirmDel] = useState(false)

  const close = () => {
    setClosing(true)
    setTimeout(onClose, 180)
  }
  const sortDesc = (ws: WeightT[]) => ws.sort((a, b) => b.measured_at.localeCompare(a.measured_at))
  const bump = (d: number) => {
    const n = parseKg(val) || start || 0
    setVal(kg(Math.max(0.1, Math.round((n + d) * 10) / 10)))
    navigator.vibrate?.(10)
  }

  const save = async () => {
    const n = parseKg(val)
    if (!n || n <= 0 || n >= 200) return toast('Bitte ein Gewicht in kg eingeben, z. B. 12,4', { kind: 'error' })
    const today = toDateInput(new Date().toISOString())
    if (date > today) return toast('Das liegt in der Zukunft 🔮', { kind: 'error' })
    // Uhrzeit: unverändertes Datum behält die alte, heute = jetzt, sonst Mittag
    const at =
      w && toDateInput(w.measured_at) === date
        ? w.measured_at
        : date === today
          ? new Date().toISOString()
          : new Date(date + 'T12:00').toISOString()
    const value = Math.round(n * 100) / 100
    setBusy(true)
    try {
      if (w) {
        const patch = { weight_kg: value, measured_at: at, note: note.trim() || null }
        setAll((ws) => ws && sortDesc(ws.map((x) => (x.id === w.id ? { ...x, ...patch } : x))))
        close()
        await api.updateWeight(w.id, patch)
      } else {
        const nw = await api.addWeight(dog, value, at, note.trim() || null)
        setAll((ws) => sortDesc([...(ws ?? []).filter((x) => x.id !== nw.id), nw]))
        navigator.vibrate?.(30)
        toast(`⚖️ ${kg(value)} kg für ${dog.name} gespeichert`)
        close()
      }
    } catch (e) {
      const m = errMsg(e)
      toast('Speichern fehlgeschlagen: ' + (isMissingTable(m) ? 'Dafür fehlt noch das Datenbank-Update (SQL in Supabase ausführen)' : dbUpdateHint(m)), {
        kind: 'error',
      })
      reload()
      setBusy(false)
    }
  }

  const del = async () => {
    if (!w) return
    setAll((ws) => ws && ws.filter((x) => x.id !== w.id))
    close()
    try {
      await api.deleteWeight(w.id)
      toast('Messung gelöscht', {
        action: {
          label: 'Wiederherstellen',
          run: async () => {
            try {
              const nw = await api.addWeight(dog, w.weight_kg, w.measured_at, w.note)
              setAll((ws) => sortDesc([...(ws ?? []), nw]))
            } catch (e) {
              toast('Ging nicht: ' + errMsg(e), { kind: 'error' })
            }
          },
        },
      })
    } catch (e) {
      toast('Löschen fehlgeschlagen: ' + errMsg(e), { kind: 'error' })
      reload()
    }
  }

  const title = w ? `Messung vom ${longDate(w.measured_at).replace(/^(Heute|Gestern)$/, (x) => x.toLowerCase())}` : `Wie schwer ist ${dog.name}?`

  return (
    <div className={'sheet-bg' + (closing ? ' out' : '')} onClick={close}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        <div className="grip" />
        <h2>{title}</h2>
        {who && <p className="muted small">eingetragen von {who}</p>}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
        >
          <div className="wt-input">
            <button type="button" onClick={() => bump(-0.1)} aria-label="0,1 kg weniger">
              −
            </button>
            <label>
              <input
                inputMode="decimal"
                autoFocus={!w}
                placeholder="12,4"
                value={val}
                onChange={(e) => setVal(e.target.value.replace('.', ','))}
                onFocus={(e) => e.target.select()}
                aria-label="Gewicht in Kilogramm"
              />
              <span>kg</span>
            </label>
            <button type="button" onClick={() => bump(0.1)} aria-label="0,1 kg mehr">
              +
            </button>
          </div>
          {last != null && !w && parseKg(val) > 0 && Math.abs(parseKg(val) - last) >= 0.05 && (
            <p className="center-text">
              <Delta d={parseKg(val) - last} suffix=" zur letzten Messung" />
            </p>
          )}
          <div className="fields">
            <label>
              Wann gewogen?
              <input type="date" value={date} max={toDateInput(new Date().toISOString())} onChange={(e) => setDate(e.target.value)} />
            </label>
            <label>
              Notiz <span className="muted small">(optional)</span>
              <input
                placeholder="z. B. beim Tierarzt, nach dem Fressen …"
                maxLength={140}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            <button className="primary" disabled={busy}>
              {w ? 'Speichern' : 'Eintragen'}
            </button>
          </div>
        </form>
        {w &&
          (confirmDel ? (
            <div className="confirm">
              <span>Wirklich löschen?</span>
              <button className="danger" onClick={del}>
                Ja, weg damit
              </button>
              <button className="link" onClick={() => setConfirmDel(false)}>
                Nein
              </button>
            </div>
          ) : (
            <button className="link danger-link" onClick={() => setConfirmDel(true)}>
              🗑️ Messung löschen
            </button>
          ))}
      </div>
    </div>
  )
}
