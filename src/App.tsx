import { useCallback, useEffect, useState } from 'react'
import { api, type Household, type User } from './api'
import { Main } from './Home'
import { Poop } from './Poop'
import { Snow } from './Season'
import { HH_KEY, INVITE_KEY, Toaster, errMsg, store } from './ui'

// Einladungs-Token aus der URL merken (überlebt den Login-Redirect)
const urlInvite = new URLSearchParams(location.search).get('invite')
if (urlInvite) {
  store(INVITE_KEY, urlInvite)
  history.replaceState(null, '', location.pathname)
}

export default function App() {
  return (
    <>
      <DemoBanner />
      <Screens />
      <Toaster />
      <Snow />
    </>
  )
}

function Screens() {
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
      setLoadErr(errMsg(e))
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
  const [code, setCode] = useState('')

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
      setErr(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page narrow">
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
          <form
            className="code"
            onSubmit={async (e) => {
              e.preventDefault()
              setBusy(true)
              setErr('')
              try {
                await api.verifyCode(email.trim(), code.replace(/\s/g, ''))
              } catch (e) {
                setErr('Code passt nicht: ' + errMsg(e))
              } finally {
                setBusy(false)
              }
            }}
          >
            <label>
              <span className="muted small">Steht ein Code in der Mail? (praktisch, wenn die App auf dem Homescreen installiert ist)</span>
              <input
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="123456"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </label>
            {code.replace(/\s/g, '').length >= 6 && (
              <button className="primary" disabled={busy}>
                Mit Code anmelden
              </button>
            )}
          </form>
          {err && <p className="error">{err}</p>}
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
      setErr(errMsg(e))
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
      setErr(errMsg(e))
      setBusy(false)
    }
  }

  return (
    <div className="page narrow">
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

