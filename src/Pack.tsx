import { useEffect, useState } from 'react'
import { api, prettyCode, type AccessCode, type Dog, type Household, type Member } from './api'
import { DOG_EMOJIS, dbUpdateHint } from './lib'
import { disablePush, enablePush, pushEnabled, pushSupport } from './push'
import { HH_KEY, LOC_KEY, errMsg, getPosition, locationOn, store, toast } from './ui'

export function Pack({
  household,
  households,
  dogs,
  members,
  me,
  reload,
  reloadHouseholds,
  onSwitch,
}: {
  household: Household
  households: Household[]
  dogs: Dog[]
  members: Member[]
  me: string
  reload: () => Promise<void>
  reloadHouseholds: () => Promise<void>
  onSwitch: (id: string) => void
}) {
  const [link, setLink] = useState('')
  const [copied, setCopied] = useState(false)
  const [newDog, setNewDog] = useState('')
  const [newEmoji, setNewEmoji] = useState('🐶')
  const [myName, setMyName] = useState('')
  const [hhName, setHhName] = useState(household.name)
  const [saved, setSaved] = useState('')
  const [leaving, setLeaving] = useState(false)
  const [openInvites, setOpenInvites] = useState(0)
  const [removing, setRemoving] = useState<string | null>(null)
  const iAmOwner = members.some((m) => m.user_id === me && m.role === 'owner')
  const [loc, setLoc] = useState(locationOn())
  const [locBusy, setLocBusy] = useState(false)
  const [push, setPush] = useState(false)
  const [pushBusy, setPushBusy] = useState(false)
  const support = pushSupport()

  useEffect(() => {
    pushEnabled().then(setPush).catch(() => {})
  }, [])

  const loadInvites = () => api.countInvites(household.id).then(setOpenInvites).catch(() => {})
  useEffect(() => {
    loadInvites()
  }, [household.id])

  const togglePush = async (on: boolean) => {
    if (api.demo) return toast('Im Demo-Modus gibt es keine Benachrichtigungen')
    setPushBusy(true)
    try {
      if (on) {
        await enablePush()
        setPush(true)
        toast('🔔 Du bekommst jetzt Bescheid, wenn jemand anders einträgt')
      } else {
        await disablePush()
        setPush(false)
      }
    } catch (e) {
      toast(dbUpdateHint(errMsg(e)), { kind: 'error' })
    } finally {
      setPushBusy(false)
    }
  }

  const toggleLoc = async (on: boolean) => {
    if (!on) {
      store(LOC_KEY, null)
      setLoc(false)
      return
    }
    setLocBusy(true)
    const pos = await getPosition(15000) // löst die Erlaubnis-Abfrage des Browsers aus
    setLocBusy(false)
    if (!pos) {
      toast('Standort nicht erlaubt oder nicht verfügbar. Erlaubnis in den Browser-Einstellungen prüfen.', { kind: 'error' })
      return
    }
    store(LOC_KEY, 'on')
    setLoc(true)
    toast('📍 Ab jetzt wird beim Eintragen der Standort gespeichert')
  }

  useEffect(() => {
    api.getDisplayName().then(setMyName).catch(() => {})
  }, [])

  const flash = (s: string) => {
    setSaved(s)
    setTimeout(() => setSaved(''), 1500)
  }

  const run = async (what: string, f: () => Promise<void>) => {
    try {
      await f()
    } catch (e) {
      toast(`${what} fehlgeschlagen: ${errMsg(e)}`, { kind: 'error' })
    }
  }

  const makeInvite = () =>
    run('Einladung', async () => {
      const t = await api.createInvite(household.id)
      const l = `${location.origin}/?invite=${t}`
      setLink(l)
      loadInvites()
      if (navigator.share) {
        navigator.share({ title: 'DDP', text: `Komm in unser Rudel „${household.name}“ bei DDP 💩`, url: l }).catch(() => {})
      }
    })

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      toast('Kopieren ging nicht – Link bitte manuell markieren', { kind: 'error' })
    }
  }

  return (
    <main>
      <section className="card">
        <h3>Hunde</h3>
        <ul className="plain">
          {dogs.map((d) => (
            <DogRow key={d.id} dog={d} onSaved={reload} canRemove={dogs.length > 1} />
          ))}
        </ul>
        <form
          className="inline"
          onSubmit={(e) => {
            e.preventDefault()
            if (!newDog.trim()) return
            run('Hund anlegen', async () => {
              await api.addDog(household.id, newDog.trim(), newEmoji)
              setNewDog('')
              await reload()
              toast(`${newEmoji} ${newDog.trim()} ist jetzt im Rudel!`)
            })
          }}
        >
          <select value={newEmoji} onChange={(e) => setNewEmoji(e.target.value)} aria-label="Emoji">
            {DOG_EMOJIS.map((e) => (
              <option key={e}>{e}</option>
            ))}
          </select>
          <input placeholder={dogs.length ? 'Weiterer Hund' : 'Name des Hundes'} value={newDog} onChange={(e) => setNewDog(e.target.value)} />
          <button className="secondary" aria-label="Hund hinzufügen">
            +
          </button>
        </form>
      </section>

      <section className="card">
        <h3>Rudelmitglieder</h3>
        <ul className="plain">
          {members.map((m) => (
            <li key={m.user_id}>
              <span className="avatar">{(m.display_name || '?').slice(0, 1).toUpperCase()}</span>
              {m.display_name}
              {m.user_id === me && <span className="muted"> (du)</span>}
              {m.role === 'owner' && <span className="pill">Chef</span>}
              {iAmOwner && m.user_id !== me && removing !== m.user_id && (
                <button className="link danger-link" onClick={() => setRemoving(m.user_id)}>
                  entfernen
                </button>
              )}
              {removing === m.user_id && (
                <div className="confirm">
                  <span>{m.display_name} aus dem Rudel entfernen? Die Einträge bleiben, offene Einladungslinks werden ungültig.</span>
                  <button
                    className="danger"
                    onClick={() =>
                      run('Entfernen', async () => {
                        await api.removeMember(household.id, m.user_id)
                        setRemoving(null)
                        setLink('')
                        await reload()
                        await loadInvites()
                      })
                    }
                  >
                    Entfernen
                  </button>
                  <button className="link" onClick={() => setRemoving(null)}>
                    Nein
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
        <button className="primary" onClick={makeInvite}>
          Jemanden einladen
        </button>
        {link && (
          <div className="invite">
            <input readOnly value={link} onFocus={(e) => e.target.select()} />
            <button className="secondary" onClick={copy}>
              {copied ? 'Kopiert ✓' : 'Kopieren'}
            </button>
            <p className="muted small">Link ist 14 Tage gültig. Wer ihn öffnet und sich anmeldet, ist im Rudel.</p>
          </div>
        )}
        {openInvites > 0 && (
          <p className="muted small">
            {openInvites === 1 ? 'Ein Einladungslink ist' : `${openInvites} Einladungslinks sind`} noch gültig.{' '}
            <button
              className="link"
              onClick={() =>
                run('Zurückziehen', async () => {
                  await api.revokeInvites(household.id)
                  setLink('')
                  await loadInvites()
                  toast('Alte Einladungslinks gehen jetzt nicht mehr')
                })
              }
            >
              {openInvites === 1 ? 'Zurückziehen' : 'Alle zurückziehen'}
            </button>
          </p>
        )}
      </section>

      <AccessCodes />

      <section className="card">
        <h3>Einstellungen</h3>
        <form
          className="inline"
          onSubmit={(e) => {
            e.preventDefault()
            if (!myName.trim()) return
            run('Speichern', async () => {
              await api.setDisplayName(myName.trim())
              await reload()
              flash('name')
            })
          }}
        >
          <label className="grow">
            Dein Name
            <input value={myName} maxLength={30} onChange={(e) => setMyName(e.target.value)} />
          </label>
          <button className="secondary">{saved === 'name' ? '✓' : 'Speichern'}</button>
        </form>
        <form
          className="inline"
          onSubmit={(e) => {
            e.preventDefault()
            if (!hhName.trim()) return
            run('Speichern', async () => {
              await api.renameHousehold(household.id, hhName.trim())
              await reloadHouseholds()
              flash('hh')
            })
          }}
        >
          <label className="grow">
            Name des Rudels
            <input value={hhName} maxLength={40} onChange={(e) => setHhName(e.target.value)} />
          </label>
          <button className="secondary">{saved === 'hh' ? '✓' : 'Speichern'}</button>
        </form>
        <label className="toggle">
          <input type="checkbox" checked={loc} disabled={locBusy} onChange={(e) => toggleLoc(e.target.checked)} />
          <span className="switch" />
          <span>
            📍 Standort beim Eintragen speichern
            <small className="muted">
              {locBusy ? 'Frage Standort ab …' : 'Nur auf diesem Gerät. Sichtbar für dein Rudel.'}
            </small>
          </span>
        </label>
        <label className={'toggle' + (support !== 'ok' ? ' off' : '')}>
          <input
            type="checkbox"
            checked={push}
            disabled={pushBusy || support !== 'ok'}
            onChange={(e) => togglePush(e.target.checked)}
          />
          <span className="switch" />
          <span>
            🔔 Benachrichtigen, wenn andere eintragen
            <small className="muted">
              {pushBusy
                ? 'Einen Moment …'
                : support === 'ios-homescreen'
                  ? 'Auf dem iPhone erst über Teilen → „Zum Home-Bildschirm“ installieren, dann dort einschalten.'
                  : support === 'unsupported'
                    ? 'Dieser Browser kann leider keine Benachrichtigungen.'
                    : 'Nur auf diesem Gerät.'}
            </small>
          </span>
        </label>
        <Account />
        <div className="actions">
          <button
            className="link"
            onClick={() =>
              run('Rudel anlegen', async () => {
                const id = await api.createHousehold('Neues Rudel', '')
                await reloadHouseholds()
                onSwitch(id)
                toast('Neues Rudel angelegt – gib ihm unten einen Namen und füge einen Hund hinzu')
              })
            }
          >
            Weiteres Rudel anlegen
          </button>
          <button className="link" onClick={async () => {
              await disablePush().catch(() => {}) // keine Nachrichten mehr an ein abgemeldetes Gerät
              await api.signOut()
            }}>
            Abmelden
          </button>
        </div>
        {leaving ? (
          <div className="confirm">
            <span>„{household.name}“ wirklich verlassen?</span>
            <button
              className="danger"
              onClick={() =>
                run('Verlassen', async () => {
                  await api.leaveHousehold(household.id)
                  store(HH_KEY, null)
                  await reloadHouseholds()
                })
              }
            >
              Ja, verlassen
            </button>
            <button className="link" onClick={() => setLeaving(false)}>
              Nein
            </button>
          </div>
        ) : (
          <button className="link danger-link" onClick={() => setLeaving(true)}>
            Rudel verlassen
          </button>
        )}
        {households.length > 1 && <p className="muted small">Du bist in {households.length} Rudeln. Wechseln oben über den Namen.</p>}
      </section>
      <p className="muted small center-text">DDP v0.2 · mit 💩 gemacht</p>
    </main>
  )
}

function DogRow({ dog, onSaved, canRemove }: { dog: Dog; onSaved: () => Promise<void>; canRemove: boolean }) {
  const [edit, setEdit] = useState(false)
  const [name, setName] = useState(dog.name)
  const [emoji, setEmoji] = useState(dog.emoji)
  const [confirm, setConfirm] = useState(false)
  if (!edit)
    return (
      <li>
        <span className="dog-emoji">{dog.emoji}</span> {dog.name}{' '}
        <button className="link" onClick={() => setEdit(true)}>
          bearbeiten
        </button>
      </li>
    )
  return (
    <li>
      <form
        className="inline"
        onSubmit={async (e) => {
          e.preventDefault()
          try {
            await api.updateDog(dog.id, name.trim() || dog.name, emoji)
            setEdit(false)
            await onSaved()
          } catch (err) {
            toast('Speichern fehlgeschlagen: ' + errMsg(err), { kind: 'error' })
          }
        }}
      >
        <select value={emoji} onChange={(e) => setEmoji(e.target.value)} aria-label="Emoji">
          {DOG_EMOJIS.map((e) => (
            <option key={e}>{e}</option>
          ))}
        </select>
        <input value={name} onChange={(e) => setName(e.target.value)} />
        <button className="secondary">✓</button>
      </form>
      {canRemove &&
        (confirm ? (
          <div className="confirm">
            <span>{dog.name} samt allen Einträgen entfernen?</span>
            <button
              className="danger"
              onClick={async () => {
                try {
                  await api.removeDog(dog.id)
                  await onSaved()
                } catch (err) {
                  toast('Entfernen fehlgeschlagen: ' + errMsg(err), { kind: 'error' })
                }
              }}
            >
              Entfernen
            </button>
            <button className="link" onClick={() => setConfirm(false)}>
              Nein
            </button>
          </div>
        ) : (
          <button className="link danger-link" onClick={() => setConfirm(true)}>
            Hund entfernen
          </button>
        ))}
    </li>
  )
}

/** Anmeldename anzeigen und Passwort setzen (z. B. damit man sich am Desktop ohne Mail anmelden kann) */
function Account() {
  const [who, setWho] = useState('')
  const [open, setOpen] = useState(false)
  const [pw, setPw] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    api.getUser().then((u) => setWho(u?.email ?? ''))
  }, [])
  return (
    <div className="account">
      <p className="muted small">
        Angemeldet als <b>{who || '…'}</b>
      </p>
      {open ? (
        <form
          className="inline"
          onSubmit={async (e) => {
            e.preventDefault()
            if (pw.length < 8) return toast('Mindestens 8 Zeichen', { kind: 'error' })
            setBusy(true)
            try {
              await api.setPassword(pw)
              toast('Gespeichert 🔑 – du kannst dich jetzt überall mit deiner E-Mail und diesem Passwort anmelden')
              setPw('')
              setOpen(false)
            } catch (err) {
              toast(errMsg(err), { kind: 'error' })
            } finally {
              setBusy(false)
            }
          }}
        >
          <label className="grow">
            Neues Passwort
            <input type="password" autoComplete="new-password" minLength={8} value={pw} onChange={(e) => setPw(e.target.value)} />
          </label>
          <button className="secondary" disabled={busy}>
            Speichern
          </button>
        </form>
      ) : (
        <button className="link" onClick={() => setOpen(true)}>
          🔑 Eigenes Passwort / Code festlegen
        </button>
      )}
    </div>
  )
}

/** Zugangscodes für Leute mit eigenem Hund: E-Mail + Code eingeben, eigenes Rudel anlegen */
function AccessCodes() {
  const [allowed, setAllowed] = useState(false)
  const [codes, setCodes] = useState<AccessCode[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState('')
  const load = () =>
    api
      .listAccessCodes()
      .then(setCodes)
      .catch(() => setCodes([]))
  useEffect(() => {
    api.canMakeCodes().then((ok) => {
      setAllowed(ok)
      if (ok) load()
    })
  }, [])

  const shareText = (c: string) =>
    `Hier dein Zugang zu DDP 💩: ${location.origin} öffnen, deine E-Mail und diesen Code eingeben: ${prettyCode(c)}`

  const share = async (c: string) => {
    const text = shareText(c)
    try {
      if (navigator.share) await navigator.share({ text })
      else {
        await navigator.clipboard.writeText(text)
        setCopied(c)
      }
    } catch {
      /* abgebrochen */
    }
  }

  if (!allowed) return null

  return (
    <section className="card">
      <h3>Zugangscode für Freunde</h3>
      <p className="muted small">
        Für Leute mit eigenem Hund: Sie geben ihre E-Mail und den Code ein und legen ihr eigenes Rudel an – ganz ohne Mail.
        Jeder Code geht einmal.
      </p>
      <button
        className="primary"
        disabled={busy}
        onClick={async () => {
          setBusy(true)
          try {
            const c = await api.createAccessCode()
            await load()
            await share(c)
          } catch (e) {
            toast(dbUpdateHint(errMsg(e)), { kind: 'error' })
          } finally {
            setBusy(false)
          }
        }}
      >
        Code erzeugen
      </button>
      {!!codes?.length && (
        <ul className="plain codes">
          {codes.map((c) => (
            <li key={c.code}>
              <span className={'mono' + (c.used_at ? ' muted' : '')}>{c.used_at ? '••••-••••' : prettyCode(c.code)}</span>
              {c.used_at ? (
                <span className="pill">benutzt</span>
              ) : (
                <>
                  <button className="link" onClick={() => share(c.code)}>
                    {copied === c.code ? 'Kopiert ✓' : 'Teilen'}
                  </button>
                  <button
                    className="link"
                    aria-label="Code löschen"
                    onClick={() => api.deleteAccessCode(c.code).then(load).catch((e) => toast(errMsg(e), { kind: 'error' }))}
                  >
                    ✕
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
