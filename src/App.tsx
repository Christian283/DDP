import { useCallback, useEffect, useMemo, useState } from 'react'
import { api, type Dog, type Household, type Member, type Poop as PoopT, type User } from './api'
import { Poop } from './Poop'
import {
  CONSISTENCY,
  DOG_EMOJIS,
  addDays,
  consistencyOf,
  dayKey,
  dayLabel,
  startOfDay,
  statusText,
  streak,
  time,
  weekday,
} from './lib'

const INVITE_KEY = 'ddp-pending-invite'
const HH_KEY = 'ddp-household'
const DOG_KEY = 'ddp-dog'

function store(k: string, v?: string | null) {
  try {
    if (v === undefined) return localStorage.getItem(k)
    if (v === null) localStorage.removeItem(k)
    else localStorage.setItem(k, v)
  } catch {
    /* ignore */
  }
  return null
}

// Einladungs-Token aus der URL merken (überlebt den Login-Redirect)
const urlInvite = new URLSearchParams(location.search).get('invite')
if (urlInvite) {
  store(INVITE_KEY, urlInvite)
  history.replaceState(null, '', location.pathname)
}

export default function App() {
  const [user, setUser] = useState<User | null | undefined>(undefined)
  const [households, setHouseholds] = useState<Household[] | null>(null)
  const [invite, setInvite] = useState<string | null>(store(INVITE_KEY))
  const [hid, setHid] = useState<string | null>(store(HH_KEY))
  const [loadErr, setLoadErr] = useState('')

  useEffect(() => {
    api.getUser().then(setUser)
    return api.onAuthChange(setUser)
  }, [])

  const loadHouseholds = useCallback(async () => {
    let hs: Household[]
    try {
      hs = await api.listHouseholds()
      setLoadErr('')
    } catch (e) {
      setLoadErr(e instanceof Error ? e.message : String(e))
      return
    }
    setHouseholds(hs)
    setHid((cur) => (cur && hs.some((h) => h.id === cur) ? cur : (hs[0]?.id ?? null)))
  }, [])

  useEffect(() => {
    if (user) loadHouseholds()
    else setHouseholds(null)
  }, [user, loadHouseholds])

  useEffect(() => {
    if (hid) store(HH_KEY, hid)
  }, [hid])

  if (user === undefined) return <Splash />
  if (!user) return <Login invite={invite} />
  if (invite)
    return (
      <AcceptInvite
        token={invite}
        onDone={async (newHid) => {
          store(INVITE_KEY, null)
          if (newHid) store(HH_KEY, newHid)
          // erst Rudel neu laden, dann wechseln – sonst zeigt Main ein Rudel, das noch nicht in der Liste ist
          await loadHouseholds()
          if (newHid) setHid(newHid)
          setInvite(null)
        }}
      />
    )
  if (loadErr)
    return (
      <div className="center">
        <Poop size={72} />
        <p className="error">Daten konnten nicht geladen werden: {loadErr}</p>
        <button onClick={() => loadHouseholds()}>Nochmal versuchen</button>
      </div>
    )
  if (!households) return <Splash />
  const household = households.find((h) => h.id === hid) ?? households[0]
  if (!household)
    return (
      <Onboarding
        onCreated={async (id) => {
          await loadHouseholds()
          setHid(id)
        }}
      />
    )

  return (
    <Main
      key={household.id}
      households={households}
      household={household}
      onSwitch={setHid}
      reloadHouseholds={loadHouseholds}
    />
  )
}

function Splash() {
  return (
    <div className="center">
      <div className="wobble">
        <Poop size={96} />
      </div>
    </div>
  )
}

function DemoBanner() {
  if (!api.demo) return null
  return <div className="demo">Demo-Modus: Daten bleiben nur in diesem Browser.</div>
}

// ---------------- Login ----------------

function Login({ invite }: { invite: string | null }) {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [inviteName, setInviteName] = useState<string | null>(null)

  useEffect(() => {
    if (invite) api.inviteInfo(invite).then(setInviteName)
  }, [invite])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setErr('')
    try {
      await api.signInWithEmail(email.trim())
      setSent(true)
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page narrow">
      <DemoBanner />
      <div className="hero">
        <div className="wobble">
          <Poop size={140} />
        </div>
        <h1>DDP</h1>
        <p className="muted">Daily Dog Poop – hat der Hund heute schon?</p>
      </div>
      {invite && (
        <div className="card note">
          Du wurdest {inviteName ? <b>zu „{inviteName}“</b> : 'zu einem Rudel'} eingeladen. Melde dich an, um beizutreten.
        </div>
      )}
      {sent && !api.demo ? (
        <div className="card">
          <h2>📬 Check deine Mails</h2>
          <p>
            Wir haben dir einen Login-Link an <b>{email}</b> geschickt. Einfach antippen – fertig.
          </p>
          <button className="link" onClick={() => setSent(false)}>
            Andere Adresse
          </button>
        </div>
      ) : (
        <form className="card" onSubmit={submit}>
          <label>
            E-Mail
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="du@beispiel.de"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <button className="primary" disabled={busy}>
            {api.demo ? 'Demo starten' : 'Login-Link schicken'}
          </button>
          {api.googleEnabled && (
            <button type="button" className="secondary" onClick={() => api.signInWithGoogle()}>
              Mit Google anmelden
            </button>
          )}
          {err && <p className="error">{err}</p>}
          <p className="muted small">Kein Passwort nötig.</p>
        </form>
      )}
    </div>
  )
}

// ---------------- Einladung ----------------

function AcceptInvite({ token, onDone }: { token: string; onDone: (hid: string | null) => void }) {
  const [name, setName] = useState<string | null | undefined>(undefined)
  const [err, setErr] = useState('')
  useEffect(() => {
    api.inviteInfo(token).then(setName)
  }, [token])

  const accept = async () => {
    try {
      onDone(await api.acceptInvite(token))
    } catch (e) {
      setErr((e as Error).message)
    }
  }

  return (
    <div className="page narrow">
      <div className="hero">
        <div className="wobble">
          <Poop size={110} />
        </div>
      </div>
      <div className="card">
        {name === undefined ? (
          <p>Einladung wird geladen…</p>
        ) : name === null ? (
          <>
            <h2>Hmm 🤔</h2>
            <p>Diese Einladung ist ungültig oder abgelaufen. Frag nach einem neuen Link.</p>
            <button className="secondary" onClick={() => onDone(null)}>
              Weiter
            </button>
          </>
        ) : (
          <>
            <h2>Willkommen im Rudel!</h2>
            <p>
              Möchtest du <b>„{name}“</b> beitreten? Dann siehst du alle Häufchen und kannst selbst welche eintragen.
            </p>
            <button className="primary" onClick={accept}>
              Beitreten
            </button>
            <button className="link" onClick={() => onDone(null)}>
              Nein danke
            </button>
          </>
        )}
        {err && <p className="error">{err}</p>}
      </div>
    </div>
  )
}

// ---------------- Onboarding ----------------

function Onboarding({ onCreated }: { onCreated: (id: string) => void }) {
  const [name, setName] = useState('')
  const [dog, setDog] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      onCreated(await api.createHousehold(name.trim() || `Rudel von ${dog.trim()}`, dog))
    } catch (e) {
      setErr((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <div className="page narrow">
      <DemoBanner />
      <div className="hero">
        <div className="wobble">
          <Poop size={110} />
        </div>
        <h1>Los geht's!</h1>
        <p className="muted">Leg dein Rudel an. Familie und Mitbewohner lädst du danach per Link ein.</p>
      </div>
      <form className="card" onSubmit={submit}>
        <label>
          Wie heißt dein Hund?
          <input required placeholder="z. B. Ivy" value={dog} onChange={(e) => setDog(e.target.value)} />
        </label>
        <label>
          Name des Rudels <span className="muted small">(optional)</span>
          <input placeholder="z. B. Familie Müller" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <button className="primary" disabled={busy}>
          Rudel anlegen
        </button>
        {err && <p className="error">{err}</p>}
      </form>
    </div>
  )
}

// ---------------- Hauptansicht ----------------

type Tab = 'today' | 'history' | 'pack'

function Main({
  households,
  household,
  onSwitch,
  reloadHouseholds,
}: {
  households: Household[]
  household: Household
  onSwitch: (id: string) => void
  reloadHouseholds: () => Promise<void>
}) {
  const [tab, setTab] = useState<Tab>('today')
  const [dogs, setDogs] = useState<Dog[]>([])
  const [dogId, setDogId] = useState<string | null>(store(DOG_KEY))
  const [members, setMembers] = useState<Member[]>([])
  const [poops, setPoops] = useState<PoopT[]>([])
  const [me, setMe] = useState<string>('')

  const load = useCallback(async () => {
    const [ds, ms, ps, u] = await Promise.all([
      api.listDogs(household.id),
      api.listMembers(household.id),
      api.listPoops(household.id, addDays(startOfDay(new Date()), -60)),
      api.getUser(),
    ])
    setDogs(ds)
    setMembers(ms)
    setPoops(ps)
    setMe(u?.id ?? '')
  }, [household.id])

  useEffect(() => {
    load()
    const unsub = api.subscribe(household.id, load)
    const onVis = () => document.visibilityState === 'visible' && load()
    document.addEventListener('visibilitychange', onVis)
    return () => {
      unsub()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [household.id, load])

  const dog = dogs.find((d) => d.id === dogId) ?? dogs[0]
  useEffect(() => {
    if (dog) store(DOG_KEY, dog.id)
  }, [dog])

  const nameOf = (uid: string) => (uid === me ? 'Du' : (members.find((m) => m.user_id === uid)?.display_name ?? 'Jemand'))
  const dogPoops = useMemo(() => poops.filter((p) => p.dog_id === dog?.id), [poops, dog])

  return (
    <div className="page">
      <DemoBanner />
      <header className="top">
        {households.length > 1 ? (
          <select className="hh" value={household.id} onChange={(e) => onSwitch(e.target.value)}>
            {households.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </select>
        ) : (
          <span className="hh">{household.name}</span>
        )}
      </header>

      {dogs.length > 1 && tab !== 'pack' && (
        <div className="chips">
          {dogs.map((d) => (
            <button key={d.id} className={'chip' + (d.id === dog?.id ? ' on' : '')} onClick={() => setDogId(d.id)}>
              {d.emoji} {d.name}
            </button>
          ))}
        </div>
      )}

      {tab === 'today' &&
        (dog ? (
          <Today dog={dog} poops={dogPoops} nameOf={nameOf} reload={load} setPoops={setPoops} />
        ) : (
          <div className="card">
            <p>Noch kein Hund im Rudel.</p>
            <button className="primary" onClick={() => setTab('pack')}>
              Hund hinzufügen
            </button>
          </div>
        ))}
      {tab === 'history' && dog && <History dog={dog} poops={dogPoops} nameOf={nameOf} />}
      {tab === 'pack' && (
        <Pack household={household} dogs={dogs} members={members} me={me} reload={load} reloadHouseholds={reloadHouseholds} />
      )}

      <nav className="tabs">
        <button className={tab === 'today' ? 'on' : ''} onClick={() => setTab('today')}>
          <span>💩</span>Heute
        </button>
        <button className={tab === 'history' ? 'on' : ''} onClick={() => setTab('history')}>
          <span>📅</span>Verlauf
        </button>
        <button className={tab === 'pack' ? 'on' : ''} onClick={() => setTab('pack')}>
          <span>🐾</span>Rudel
        </button>
      </nav>
    </div>
  )
}

function Today({
  dog,
  poops,
  nameOf,
  reload,
  setPoops,
}: {
  dog: Dog
  poops: PoopT[]
  nameOf: (id: string) => string
  reload: () => Promise<void>
  setPoops: React.Dispatch<React.SetStateAction<PoopT[]>>
}) {
  const [rate, setRate] = useState<PoopT | null>(null)
  const [pop, setPop] = useState(0)
  const [busy, setBusy] = useState(false)
  const [confirmDel, setConfirmDel] = useState<string | null>(null)

  const todayKey = dayKey(new Date())
  const today = poops.filter((p) => dayKey(new Date(p.logged_at)) === todayKey)
  const count = today.length
  const s = statusText(dog.name, count)
  const days = useMemo(() => new Set(poops.map((p) => dayKey(new Date(p.logged_at)))), [poops])
  const st = streak(days)

  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(startOfDay(new Date()), i - 6)
    const k = dayKey(d)
    return { d, n: poops.filter((p) => dayKey(new Date(p.logged_at)) === k).length }
  })

  const log = async () => {
    if (busy) return
    setBusy(true)
    navigator.vibrate?.(40)
    try {
      const p = await api.addPoop(dog, null)
      setPoops((ps) => (ps.some((x) => x.id === p.id) ? ps : [p, ...ps]))
      setPop((n) => n + 1)
      setRate(p)
    } finally {
      setBusy(false)
    }
  }

  const setConsistency = async (v: number | null) => {
    if (rate && v !== null) {
      setPoops((ps) => ps.map((p) => (p.id === rate.id ? { ...p, consistency: v } : p)))
      await api.updatePoop(rate.id, v)
    }
    setRate(null)
  }

  const del = async (id: string) => {
    setPoops((ps) => ps.filter((p) => p.id !== id))
    setConfirmDel(null)
    await api.deletePoop(id)
    reload()
  }

  return (
    <main>
      <section className="status">
        <button className={'big' + (count ? ' done' : '')} onClick={log} aria-label="Häufchen eintragen">
          <div key={pop} className={pop ? 'pop' : 'wobble'}>
            {count === 0 ? (
              <Poop size={150} ghost />
            ) : (
              <div className="stack">
                {Array.from({ length: Math.min(count, 3) }, (_, i) => (
                  <Poop key={i} size={count === 1 ? 150 : count === 2 ? 110 : 84} />
                ))}
              </div>
            )}
          </div>
          {count > 0 && <span className="badge">{count}</span>}
        </button>
        <h1>{s.title}</h1>
        <p className="muted">{s.sub}</p>
        <p className="tap">{count === 0 ? 'Antippen, wenn erledigt' : 'Noch eins? Nochmal antippen'}</p>
      </section>

      <section className="card row">
        <div className="streak">
          <b>{st}</b>
          <span>{st === 1 ? 'Tag' : 'Tage'} am Stück 🔥</span>
        </div>
        <div className="week">
          {week.map(({ d, n }) => (
            <div key={d.toISOString()} className={'day' + (n ? ' yes' : '')}>
              <div className="dot">{n ? (n > 1 ? n : '💩') : ''}</div>
              <small>{weekday(d)}</small>
            </div>
          ))}
        </div>
      </section>

      {today.length > 0 && (
        <section className="card">
          <h3>Heute</h3>
          <ul className="log">
            {today.map((p) => (
              <Entry
                key={p.id}
                p={p}
                who={nameOf(p.logged_by)}
                confirm={confirmDel === p.id}
                onAsk={() => setConfirmDel(confirmDel === p.id ? null : p.id)}
                onDelete={() => del(p.id)}
                onRate={() => setRate(p)}
              />
            ))}
          </ul>
        </section>
      )}

      {rate && (
        <div className="sheet-bg" onClick={() => setConsistency(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <h2>Eingetragen! Wie war's?</h2>
            <p className="muted small">Optional – für die Statistik-Nerds.</p>
            <div className="scale">
              {CONSISTENCY.map((c) => (
                <button key={c.v} className={rate.consistency === c.v ? 'on' : ''} onClick={() => setConsistency(c.v)}>
                  <span className="e">{c.emoji}</span>
                  <b>{c.label}</b>
                  <small>{c.hint}</small>
                </button>
              ))}
            </div>
            <button className="link" onClick={() => setConsistency(null)}>
              Überspringen
            </button>
          </div>
        </div>
      )}
    </main>
  )
}

function Entry({
  p,
  who,
  confirm,
  onAsk,
  onDelete,
  onRate,
}: {
  p: PoopT
  who: string
  confirm?: boolean
  onAsk?: () => void
  onDelete?: () => void
  onRate?: () => void
}) {
  const c = consistencyOf(p.consistency)
  return (
    <li>
      <span className="t">{time(p.logged_at)}</span>
      <button className="c" onClick={onRate} disabled={!onRate} title="Konsistenz">
        {c ? `${c.emoji} ${c.label}` : onRate ? <span className="muted">+ Konsistenz</span> : '💩'}
      </button>
      <span className="who">{who}</span>
      {onAsk &&
        (confirm ? (
          <button className="del yes" onClick={onDelete}>
            Löschen
          </button>
        ) : (
          <button className="del" onClick={onAsk} aria-label="Löschen">
            ✕
          </button>
        ))}
    </li>
  )
}

function History({ dog, poops, nameOf }: { dog: Dog; poops: PoopT[]; nameOf: (id: string) => string }) {
  const days = Array.from({ length: 30 }, (_, i) => addDays(startOfDay(new Date()), -i))
  const byDay = new Map<string, PoopT[]>()
  poops.forEach((p) => {
    const k = dayKey(new Date(p.logged_at))
    byDay.set(k, [...(byDay.get(k) ?? []), p])
  })
  const total = days.reduce((n, d) => n + (byDay.get(dayKey(d))?.length ?? 0), 0)
  const missed = days.slice(1).filter((d) => !byDay.has(dayKey(d))).length

  return (
    <main>
      <section className="card stats">
        <div>
          <b>{total}</b>
          <small>Häufchen in 30 Tagen</small>
        </div>
        <div>
          <b>{(total / 30).toFixed(1)}</b>
          <small>pro Tag</small>
        </div>
        <div>
          <b>{missed}</b>
          <small>Tage ohne</small>
        </div>
      </section>
      <section className="cal card">
        {days
          .slice()
          .reverse()
          .map((d) => {
            const n = byDay.get(dayKey(d))?.length ?? 0
            return (
              <div key={dayKey(d)} className={'cell l' + Math.min(n, 3)} title={`${dayLabel(d)}: ${n}`}>
                {d.getDate()}
              </div>
            )
          })}
      </section>
      {days.map((d) => {
        const list = byDay.get(dayKey(d))
        if (!list) return null
        return (
          <section key={dayKey(d)} className="card">
            <h3>
              {dayLabel(d)} <span className="muted">· {list.length}× 💩</span>
            </h3>
            <ul className="log">
              {list.map((p) => (
                <Entry key={p.id} p={p} who={nameOf(p.logged_by)} />
              ))}
            </ul>
          </section>
        )
      })}
      {total === 0 && <p className="muted center-text">Noch keine Einträge für {dog.name}.</p>}
    </main>
  )
}

// ---------------- Rudel / Einstellungen ----------------

function Pack({
  household,
  dogs,
  members,
  me,
  reload,
  reloadHouseholds,
}: {
  household: Household
  dogs: Dog[]
  members: Member[]
  me: string
  reload: () => Promise<void>
  reloadHouseholds: () => Promise<void>
}) {
  const [link, setLink] = useState('')
  const [copied, setCopied] = useState(false)
  const [newDog, setNewDog] = useState('')
  const [newEmoji, setNewEmoji] = useState('🐶')
  const [myName, setMyName] = useState('')
  const [hhName, setHhName] = useState(household.name)
  const [saved, setSaved] = useState('')

  useEffect(() => {
    api.getDisplayName().then(setMyName)
  }, [])

  const flash = (s: string) => {
    setSaved(s)
    setTimeout(() => setSaved(''), 1500)
  }

  const makeInvite = async () => {
    const t = await api.createInvite(household.id)
    const l = `${location.origin}/?invite=${t}`
    setLink(l)
    if (navigator.share) {
      navigator.share({ title: 'DDP', text: `Komm in unser Rudel „${household.name}“ bei DDP 💩`, url: l }).catch(() => {})
    }
  }

  const copy = async () => {
    await navigator.clipboard?.writeText(link)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <main>
      <section className="card">
        <h3>Hunde</h3>
        <ul className="plain">
          {dogs.map((d) => (
            <DogRow key={d.id} dog={d} onSaved={reload} />
          ))}
        </ul>
        <form
          className="inline"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!newDog.trim()) return
            await api.addDog(household.id, newDog.trim(), newEmoji)
            setNewDog('')
            reload()
          }}
        >
          <select value={newEmoji} onChange={(e) => setNewEmoji(e.target.value)} aria-label="Emoji">
            {DOG_EMOJIS.map((e) => (
              <option key={e}>{e}</option>
            ))}
          </select>
          <input placeholder="Weiterer Hund" value={newDog} onChange={(e) => setNewDog(e.target.value)} />
          <button className="secondary">+</button>
        </form>
      </section>

      <section className="card">
        <h3>Rudelmitglieder</h3>
        <ul className="plain">
          {members.map((m) => (
            <li key={m.user_id}>
              🧑 {m.display_name}
              {m.user_id === me && <span className="muted"> (du)</span>}
              {m.role === 'owner' && <span className="pill">Chef</span>}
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
      </section>

      <section className="card">
        <h3>Einstellungen</h3>
        <form
          className="inline"
          onSubmit={async (e) => {
            e.preventDefault()
            await api.setDisplayName(myName.trim())
            await reload()
            flash('name')
          }}
        >
          <label className="grow">
            Dein Name
            <input value={myName} onChange={(e) => setMyName(e.target.value)} />
          </label>
          <button className="secondary">{saved === 'name' ? '✓' : 'Speichern'}</button>
        </form>
        <form
          className="inline"
          onSubmit={async (e) => {
            e.preventDefault()
            await api.renameHousehold(household.id, hhName.trim())
            await reloadHouseholds()
            flash('hh')
          }}
        >
          <label className="grow">
            Name des Rudels
            <input value={hhName} onChange={(e) => setHhName(e.target.value)} />
          </label>
          <button className="secondary">{saved === 'hh' ? '✓' : 'Speichern'}</button>
        </form>
        <div className="actions">
          <button
            className="link"
            onClick={async () => {
              store(HH_KEY, null)
              await api.createHousehold('Neues Rudel', '')
              await reloadHouseholds()
            }}
          >
            Weiteres Rudel anlegen
          </button>
          <button className="link" onClick={() => api.signOut()}>
            Abmelden
          </button>
        </div>
      </section>
      <p className="muted small center-text">DDP v0.1 · mit 💩 gemacht</p>
    </main>
  )
}

function DogRow({ dog, onSaved }: { dog: Dog; onSaved: () => void }) {
  const [edit, setEdit] = useState(false)
  const [name, setName] = useState(dog.name)
  const [emoji, setEmoji] = useState(dog.emoji)
  if (!edit)
    return (
      <li>
        {dog.emoji} {dog.name}{' '}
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
          await api.updateDog(dog.id, name.trim() || dog.name, emoji)
          setEdit(false)
          onSaved()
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
    </li>
  )
}
