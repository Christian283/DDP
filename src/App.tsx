import { useCallback, useEffect, useState } from 'react'
import { api, authMsg, normUser, usernameError, type Household, type User } from './api'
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
    // Wenn der Login in einem anderen Tab passiert ist (z. B. Mail-Link im Browser),
    // beim Zurückkehren in die App nachschauen statt weiter den Login zu zeigen.
    const recheck = () => {
      if (document.visibilityState === 'visible') api.getUser().then((u) => u && setUser(u))
    }
    document.addEventListener('visibilitychange', recheck)
    const off = api.onAuthChange(setUser)
    return () => {
      off()
      document.removeEventListener('visibilitychange', recheck)
    }
  }, [])

  useEffect(() => {
    // Browser bitten, die Daten (inkl. Login) nicht beim Aufräumen zu löschen
    if (user) navigator.storage?.persist?.().catch(() => {})
  }, [user])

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

// Fehler, die Supabase nach einem missglückten Google-Login an die URL hängt
const urlAuthError = (() => {
  const q = new URLSearchParams(location.search)
  const h = new URLSearchParams(location.hash.replace(/^#/, ''))
  const d = q.get('error_description') || h.get('error_description')
  if (d) history.replaceState(null, '', location.pathname)
  return d ? authMsg(d.replace(/\+/g, ' ')) : ''
})()

const EMAIL_KEY = 'ddp-login-email'
const LOGIN_KEY = 'ddp-login-name'

type LoginMode = 'password' | 'signup' | 'mail' | 'sent'

function Login({ invite }: { invite: string | null }) {
  const [mode, setMode] = useState<LoginMode>(invite ? 'signup' : 'password')
  const [email, setEmail] = useState(store(EMAIL_KEY) ?? '')
  const [login, setLogin] = useState(store(LOGIN_KEY) ?? '')
  const [pw, setPw] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(urlAuthError)
  const [inviteName, setInviteName] = useState<string | null>(null)
  const [code, setCode] = useState('')

  useEffect(() => {
    if (invite) api.inviteInfo(invite).then(setInviteName)
  }, [invite])

  const go = (m: LoginMode) => {
    setMode(m)
    setErr('')
  }

  const run = async (f: () => Promise<void>) => {
    setBusy(true)
    setErr('')
    try {
      await f()
    } catch (e) {
      setErr(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  const sendCode = (e?: React.FormEvent) => {
    e?.preventDefault()
    return run(async () => {
      store(EMAIL_KEY, email.trim())
      await api.signInWithEmail(email.trim())
      setCode('')
      setMode('sent')
    })
  }

  const google = async () => {
    setBusy(true)
    setErr('')
    try {
      await api.signInWithGoogle()
    } catch (e) {
      setErr(errMsg(e))
      setBusy(false)
    }
  }

  const digits = code.replace(/\D/g, '')
  const showGoogle = api.googleEnabled && !api.demo
  const userErr = mode === 'signup' && login.trim() ? usernameError(normUser(login)) : ''

  const pwField = (autoComplete: string) => (
    <label>
      Passwort
      <div className="pw">
        <input
          type={showPw ? 'text' : 'password'}
          required
          minLength={8}
          autoComplete={autoComplete}
          value={pw}
          onChange={(e) => setPw(e.target.value)}
        />
        <button type="button" className="eye" aria-label="Passwort zeigen" onClick={() => setShowPw((v) => !v)}>
          {showPw ? '🙈' : '👁️'}
        </button>
      </div>
    </label>
  )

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
          Du wurdest {inviteName ? <b>zu „{inviteName}“</b> : 'zu einem Rudel'} eingeladen. Leg dir ein Konto an oder melde
          dich an, um beizutreten.
        </div>
      )}

      {mode === 'password' && (
        <form
          className="card"
          onSubmit={(e) => {
            e.preventDefault()
            run(async () => {
              store(LOGIN_KEY, login.trim())
              await api.signInWithPassword(login, pw)
            })
          }}
        >
          {showGoogle && (
            <>
              <button type="button" className="google" disabled={busy} onClick={google}>
                <GoogleG /> Mit Google anmelden
              </button>
              <p className="or muted small">oder</p>
            </>
          )}
          <label>
            Benutzername oder E-Mail
            <input
              required
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="username"
              value={login}
              onChange={(e) => setLogin(e.target.value)}
            />
          </label>
          {pwField('current-password')}
          <button className="primary" disabled={busy}>
            Anmelden
          </button>
          {err && <p className="error">{err}</p>}
          <div className="links">
            <button type="button" className="link" onClick={() => go('signup')}>
              Neu hier? Konto anlegen
            </button>
            <button type="button" className="link" onClick={() => go('mail')}>
              Ohne Passwort (Code per Mail)
            </button>
          </div>
        </form>
      )}

      {mode === 'signup' && (
        <form
          className="card"
          onSubmit={(e) => {
            e.preventDefault()
            const u = normUser(login)
            const ue = usernameError(u)
            if (ue) return setErr(ue)
            if (pw.length < 8) return setErr('Das Passwort braucht mindestens 8 Zeichen.')
            run(async () => {
              store(LOGIN_KEY, u)
              await api.signUpWithPassword(u, pw)
            })
          }}
        >
          <h2>Konto anlegen</h2>
          {showGoogle && (
            <>
              <button type="button" className="google" disabled={busy} onClick={google}>
                <GoogleG /> Mit Google weiter
              </button>
              <p className="or muted small">oder mit Benutzername</p>
            </>
          )}
          <label>
            Benutzername
            <input
              required
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="username"
              placeholder="z. B. anna"
              value={login}
              onChange={(e) => setLogin(e.target.value)}
            />
          </label>
          {userErr && <p className="error small">{userErr}</p>}
          {pwField('new-password')}
          <p className="muted small">Mindestens 8 Zeichen. Keine Mail nötig – merk dir Benutzername und Passwort.</p>
          <button className="primary" disabled={busy}>
            Konto anlegen
          </button>
          {err && <p className="error">{err}</p>}
          <div className="links">
            <button type="button" className="link" onClick={() => go('password')}>
              Ich hab schon ein Konto
            </button>
          </div>
        </form>
      )}

      {mode === 'mail' && (
        <form className="card" onSubmit={sendCode}>
          <h2>Code per Mail</h2>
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
            {api.demo ? 'Demo starten' : 'Code schicken'}
          </button>
          {err && <p className="error">{err}</p>}
          <p className="muted small">Supabase schickt nur wenige Mails pro Stunde. Mit Passwort geht's schneller.</p>
          <div className="links">
            <button type="button" className="link" onClick={() => go('password')}>
              Zurück
            </button>
          </div>
        </form>
      )}

      {mode === 'sent' && (
        <form
          className="card"
          onSubmit={(e) => {
            e.preventDefault()
            if (digits.length >= 6) run(() => api.verifyCode(email.trim(), digits))
          }}
        >
          <h2>📬 Check deine Mails</h2>
          <p>
            Wir haben dir eine Mail an <b>{email}</b> geschickt. Gib hier den <b>Code</b> aus der Mail ein – so bleibst du
            genau in dieser App angemeldet.
          </p>
          <label className="code">
            Code aus der Mail
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123456"
              maxLength={12}
              autoFocus
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </label>
          <button className="primary" disabled={busy || digits.length < 6}>
            Anmelden
          </button>
          {err && <p className="error">{err}</p>}
          <p className="muted small">
            Kein Code in der Mail? Dann tipp auf den Link in der Mail – das klappt aber nur auf dem Gerät, auf dem du die Mail
            öffnest.
          </p>
          <div className="links">
            <button type="button" className="link" disabled={busy} onClick={() => sendCode()}>
              Neue Mail schicken
            </button>
            <button type="button" className="link" onClick={() => go('mail')}>
              Andere Adresse
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

function GoogleG() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.9 6.2C12.4 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17z" />
      <path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.9-6.2z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.2C6.6 42.6 14.6 48 24 48z" />
    </svg>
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

