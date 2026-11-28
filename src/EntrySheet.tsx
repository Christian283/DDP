// Bottom-Sheet für einen Eintrag: direkt nach dem Eintragen (Konsistenz wählen / rückgängig),
// zum Bearbeiten (Konsistenz, Uhrzeit, Notiz, löschen) und zum Nachtragen.
import { useState } from 'react'
import { api, type Dog, type Poop as PoopT } from './api'
import { ConsistencyIcon } from './ConsistencyIcon'
import { CONSISTENCY, UNKNOWN, dbUpdateHint, time, toLocalInput } from './lib'
import { MiniMap, errMsg, toast } from './ui'

export type SheetState =
  | { mode: 'new'; poop: PoopT }
  | { mode: 'edit'; poop: PoopT }
  | { mode: 'draft' }

type SetPoops = React.Dispatch<React.SetStateAction<PoopT[]>>

export function EntrySheet({
  state,
  dog,
  who,
  onClose,
  setPoops,
  reload,
}: {
  state: SheetState
  dog: Dog
  who?: string
  onClose: () => void
  setPoops: SetPoops
  reload: () => Promise<void>
}) {
  const poop = state.mode === 'draft' ? null : state.poop
  const [expanded, setExpanded] = useState(state.mode !== 'new')
  const [consistency, setConsistency] = useState<number | null>(poop?.consistency ?? null)
  const [note, setNote] = useState(poop?.note ?? '')
  const [when, setWhen] = useState(toLocalInput(poop?.logged_at ?? new Date().toISOString()))
  const [confirmDel, setConfirmDel] = useState(false)
  const [busy, setBusy] = useState(false)
  const [closing, setClosing] = useState(false)

  const close = () => {
    setClosing(true)
    setTimeout(onClose, 180)
  }

  const patchLocal = (id: string, patch: Partial<PoopT>) =>
    setPoops((ps) =>
      ps.map((p) => (p.id === id ? { ...p, ...patch } : p)).sort((a, b) => b.logged_at.localeCompare(a.logged_at)),
    )

  // Schnellwahl direkt nach dem Eintragen: antippen = speichern + zu
  const quickRate = async (v: number) => {
    if (!poop) return
    setConsistency(v)
    patchLocal(poop.id, { consistency: v })
    close()
    try {
      await api.updatePoop(poop.id, { consistency: v })
    } catch (e) {
      toast('Konsistenz nicht gespeichert: ' + dbUpdateHint(errMsg(e)), { kind: 'error' })
      reload()
    }
  }

  const save = async () => {
    const at = new Date(when)
    if (isNaN(at.getTime())) return toast('Bitte eine gültige Uhrzeit wählen', { kind: 'error' })
    if (at.getTime() > Date.now() + 60_000) return toast('Das liegt in der Zukunft 🔮', { kind: 'error' })
    setBusy(true)
    try {
      if (poop) {
        const patch = {
          consistency,
          note: note.trim() || null,
          // Sekunden nicht verlieren, wenn die Uhrzeit nicht geändert wurde
          logged_at: toLocalInput(poop.logged_at) === when ? poop.logged_at : at.toISOString(),
        }
        patchLocal(poop.id, patch)
        close()
        await api.updatePoop(poop.id, patch)
      } else {
        const p = await api.addPoop(dog, consistency, note.trim() || null, at.toISOString())
        setPoops((ps) =>
          (ps.some((x) => x.id === p.id) ? ps : [...ps, p]).sort((a, b) => b.logged_at.localeCompare(a.logged_at)),
        )
        toast(`Nachgetragen: ${time(p.logged_at)} Uhr 💩`)
        close()
      }
    } catch (e) {
      toast('Speichern fehlgeschlagen: ' + dbUpdateHint(errMsg(e)), { kind: 'error' })
      reload()
      setBusy(false)
    }
  }

  const del = async () => {
    if (!poop) return
    const backup = poop
    setPoops((ps) => ps.filter((p) => p.id !== poop.id))
    close()
    try {
      await api.deletePoop(poop.id)
      toast(state.mode === 'new' ? 'Rückgängig gemacht' : 'Eintrag gelöscht', {
        action:
          state.mode === 'new'
            ? undefined
            : {
                label: 'Wiederherstellen',
                run: async () => {
                  try {
                    const p = await api.addPoop(dog, backup.consistency, backup.note, backup.logged_at)
                    setPoops((ps) => [...ps, p].sort((a, b) => b.logged_at.localeCompare(a.logged_at)))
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

  const title =
    state.mode === 'new' ? 'Eingetragen! Wie war’s?' : state.mode === 'draft' ? 'Häufchen nachtragen' : `Eintrag von ${time(poop!.logged_at)}`

  return (
    <div className={'sheet-bg' + (closing ? ' out' : '')} onClick={close}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        <div className="grip" />
        <h2>{title}</h2>
        {state.mode === 'new' ? (
          <p className="muted small">Optional – für die Statistik-Nerds.</p>
        ) : (
          who && <p className="muted small">eingetragen von {who}</p>
        )}
        <div className="scale">
          {CONSISTENCY.map((c, i) => (
            <button
              key={c.v}
              className={consistency === c.v ? 'on' : ''}
              style={{ animationDelay: `${60 + i * 40}ms` }}
              onClick={() =>
                state.mode === 'new' && !expanded ? quickRate(c.v) : setConsistency(consistency === c.v ? null : c.v)
              }
              aria-pressed={consistency === c.v}
            >
              <ConsistencyIcon v={c.v} size={44} />
              <b>{c.label}</b>
              <small>{c.hint}</small>
            </button>
          ))}
        </div>
        <button
          className={'unknown' + (consistency === 0 ? ' on' : '')}
          onClick={() =>
            state.mode === 'new' && !expanded ? quickRate(0) : setConsistency(consistency === 0 ? null : 0)
          }
          aria-pressed={consistency === 0}
        >
          <ConsistencyIcon v={0} size={34} />
          <span>
            <b>{UNKNOWN.label}</b> <small>· liegt irgendwo im Gebüsch</small>
          </span>
        </button>

        {expanded ? (
          <div className="fields">
            {poop?.lat != null && poop.lng != null && (
              <>
                <MiniMap lat={poop.lat} lng={poop.lng} />
                <button
                  className="link small"
                  onClick={async () => {
                    patchLocal(poop.id, { lat: null, lng: null })
                    close()
                    try {
                      await api.updatePoop(poop.id, { lat: null, lng: null })
                      toast('Standort entfernt')
                    } catch (e) {
                      toast('Ging nicht: ' + errMsg(e), { kind: 'error' })
                      reload()
                    }
                  }}
                >
                  Standort entfernen
                </button>
              </>
            )}
            <label>
              Wann?
              <input
                type="datetime-local"
                value={when}
                max={toLocalInput(new Date().toISOString())}
                onChange={(e) => setWhen(e.target.value)}
              />
            </label>
            <label>
              Notiz <span className="muted small">(optional)</span>
              <input
                placeholder="z. B. Gras gefressen, beim Tierarzt …"
                maxLength={140}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            <button className="primary" onClick={save} disabled={busy}>
              {state.mode === 'draft' ? 'Nachtragen' : 'Speichern'}
            </button>
            {poop &&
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
                  🗑️ Eintrag löschen
                </button>
              ))}
          </div>
        ) : (
          <div className="sheet-actions">
            <button className="link" onClick={close}>
              Überspringen
            </button>
            <button className="link" onClick={() => setExpanded(true)}>
              Uhrzeit / Notiz
            </button>
            <button className="link danger-link" onClick={del}>
              ↩︎ Ups, aus Versehen
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
