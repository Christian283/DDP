import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ACHIEVEMENTS, evaluate, type Progress } from './achievements'
import { api, type Dog, type Household, type Member, type Poop as PoopT, type Weight as WeightT } from './api'
import { ConsistencyIcon } from './ConsistencyIcon'
import { EntrySheet, type SheetState } from './EntrySheet'
import {
  CONSISTENCY,
  addDays,
  ago,
  consistencyOf,
  dayKey,
  dayLabel,
  dbUpdateHint,
  healthHint,
  startOfDay,
  statusText,
  streak,
  time,
  weekday,
} from './lib'
import { Kiosk } from './Kiosk'
import { Pack } from './Pack'
import { Poop } from './Poop'
import { Coin, Skin } from './Skin'
import { Tower, TowerCard } from './Tower'
import { CM_PER_POOP, fmtHeight, possessive } from './tower'
import { Trophies, UnlockPopup, type Unlock } from './Trophies'
import { LevelUp, WalkCard } from './WalkCard'
import { Weight } from './Weight'
import { SKINS, earnedTotal, levelOf, num, ownedSkins, type Purchase, type SkinId } from './xp'
import { Burst, DOG_KEY, errMsg, getPosition, locationOn, store, toast, useLongPress } from './ui'

let locSchemaMissing = false // nur einmal pro Sitzung meckern, falls die Spalten noch fehlen
type Tab = 'today' | 'history' | 'weight' | 'trophies' | 'pack'
// Tab merken, wenn Main beim Rudelwechsel neu aufgebaut wird
let lastTab: Tab = 'today'

export function Main({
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
  const [tab, setTabState] = useState<Tab>(lastTab)
  const setTab = (t: Tab) => {
    lastTab = t
    setTabState(t)
  }
  const [dogs, setDogs] = useState<Dog[]>([])
  const [dogId, setDogId] = useState<string | null>(store(DOG_KEY))
  const [members, setMembers] = useState<Member[]>([])
  const [poops, setPoops] = useState<PoopT[]>([])
  const [me, setMe] = useState<string>('')
  const [weights, setWeights] = useState<WeightT[]>([])
  // null = noch nicht geladen oder Datenbank-Update 009 fehlt
  const [bought, setBought] = useState<Purchase[] | null>(null)
  const [mySkin, setMySkin] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)
  const known = useRef<Set<string> | null>(null)
  // Ältere Einträge (für die Erfolge) nur einmal laden, danach nur die letzten 60 Tage neu holen
  const older = useRef<PoopT[] | null>(null)

  const load = useCallback(async () => {
    try {
      const cutoff = addDays(startOfDay(new Date()), -60)
      const first = older.current === null
      const [ds, ms, recent, u, ws, sk, wear] = await Promise.all([
        api.listDogs(household.id),
        api.listMembers(household.id),
        api.listPoops(household.id, first ? new Date(0) : cutoff),
        api.getUser(),
        api.listWeights(household.id).catch(() => [] as WeightT[]), // Tabelle fehlt evtl. noch
        api.listSkins(household.id).catch(() => null),
        api.getSkin().catch(() => undefined),
      ])
      if (first) older.current = recent.filter((p) => new Date(p.logged_at) < cutoff)
      const ps = first ? recent : [...recent.filter((p) => new Date(p.logged_at) >= cutoff), ...older.current!]
      // Live-Hinweis, wenn jemand anderes gerade etwas eingetragen hat
      if (known.current && u) {
        const fresh = ps.filter(
          (p) => !known.current!.has(p.id) && p.logged_by !== u.id && Date.now() - new Date(p.logged_at).getTime() < 10 * 60e3,
        )
        fresh.forEach((p) => {
          const who = ms.find((m) => m.user_id === p.logged_by)?.display_name ?? 'Jemand'
          const d = ds.find((x) => x.id === p.dog_id)
          toast(`💩 ${who} hat für ${d?.name ?? 'den Hund'} eingetragen`)
        })
      }
      known.current = new Set(ps.map((p) => p.id))
      setDogs(ds)
      setMembers(ms)
      setPoops(ps)
      setWeights(ws)
      if (sk) setBought(sk)
      if (wear !== undefined) setMySkin(wear)
      setMe(u?.id ?? '')
      setLoaded(true)
    } catch (e) {
      toast('Laden fehlgeschlagen: ' + errMsg(e), { kind: 'error' })
    }
  }, [household.id])

  // eigene Einträge sofort als "bekannt" merken, damit kein Live-Hinweis für einen selbst kommt
  useEffect(() => {
    if (known.current) poops.forEach((p) => known.current!.add(p.id))
  }, [poops])

  useEffect(() => {
    load()
    const unsub = api.subscribe(household.id, load)
    const onVis = () => document.visibilityState === 'visible' && load()
    document.addEventListener('visibilitychange', onVis)
    // um Mitternacht (bzw. jede Minute) "Heute" und "vor X Min" aktuell halten
    const iv = window.setInterval(() => setPoops((ps) => [...ps]), 60_000)
    return () => {
      unsub()
      document.removeEventListener('visibilitychange', onVis)
      window.clearInterval(iv)
    }
  }, [household.id, load])

  const dog = dogs.find((d) => d.id === dogId) ?? dogs[0]
  useEffect(() => {
    if (dog) store(DOG_KEY, dog.id)
  }, [dog])

  // ---- Erfolge: für jeden Hund berechnen, neu freigeschaltete als Popup zeigen ----
  const progress = useMemo<Record<string, Record<string, Progress>> | null>(
    () =>
      loaded
        ? Object.fromEntries(
            dogs.map((d) => [
              d.id,
              evaluate({
                poops: poops.filter((p) => p.dog_id === d.id),
                weights: weights.filter((w) => w.dog_id === d.id),
                members,
              }),
            ]),
          )
        : null,
    [loaded, dogs, poops, weights, members],
  )
  // Gewicht wird im Gewicht-Tab selbst gepflegt: beim Tab-Wechsel für die Erfolge neu holen
  useEffect(() => {
    if (loaded) api.listWeights(household.id).then(setWeights, () => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab])
  const [towerOpen, setTowerOpen] = useState(false)
  const openTower = () => {
    history.pushState({ turm: true }, '')
    setTowerOpen(true)
  }
  const closeTower = useCallback(() => setTowerOpen(false), [])
  const [unlocks, setUnlocks] = useState<Unlock[]>([])
  useEffect(() => {
    if (!progress) return
    const fresh: Unlock[] = []
    let seeded = 0
    for (const d of dogs) {
      const key = 'ddp-erfolge-' + d.id
      const done = ACHIEVEMENTS.filter((a) => progress[d.id]?.[a.id]?.done)
      const raw = store(key)
      if (raw == null) {
        // erstes Mal auf diesem Gerät: schon Erreichtes still merken statt alles auf einmal zu feiern
        store(key, JSON.stringify(done.map((a) => a.id)))
        store('ddp-turm-' + d.id, '1')
        seeded += done.length
        continue
      }
      let seen: string[] = []
      try {
        seen = JSON.parse(raw)
      } catch {
        /* kaputt – neu anfangen */
      }
      // Turm ist neu dazugekommen: schon erreichte Höhen beim ersten Mal still merken, ein Hinweis reicht
      if (!store('ddp-turm-' + d.id)) {
        const tower = done.filter((a) => a.group === 'Turm')
        seen = [...seen, ...tower.map((a) => a.id)]
        store(key, JSON.stringify(seen))
        if (tower.length && !store('ddp-turm-intro')) {
          store('ddp-turm-intro', '1')
          const n = poops.filter((p) => p.dog_id === d.id).length
          toast(`Neu: ${possessive(d.name)} Turm ist schon ${fmtHeight(n * CM_PER_POOP)} hoch.`, {
            action: {
              label: 'Ansehen',
              run: () => {
                setDogId(d.id)
                openTower()
              },
            },
          })
        }
      }
      store('ddp-turm-' + d.id, '1')
      const neu = done.filter((a) => !seen.includes(a.id))
      if (!neu.length) continue
      store(key, JSON.stringify([...seen, ...neu.map((a) => a.id)]))
      fresh.push(...neu.map((a) => ({ dog: d, a })))
    }
    if (fresh.length) setTimeout(() => setUnlocks((q) => [...q, ...fresh]), 600)
    if (seeded && !store('ddp-erfolge-intro')) {
      store('ddp-erfolge-intro', '1')
      toast(`🏆 Neu: Erfolge! ${seeded} hast du schon freigeschaltet.`, { action: { label: 'Ansehen', run: () => setTab('trophies') } })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress])

  // ---- XP, Goldköttel und Skins: gehören dem Rudel, getragen wird pro Person ----
  const xp = useMemo(() => (progress ? earnedTotal(dogs, poops, progress) : 0), [progress, dogs, poops])
  const balance = Math.max(0, xp - (bought ?? []).reduce((n, b) => n + b.price, 0))
  const owned = useMemo(() => ownedSkins((bought ?? []).map((b) => b.skin), progress ?? {}), [bought, progress])
  const skin: SkinId = SKINS.find((s) => s.id === mySkin && owned.has(s.id))?.id ?? 'original'
  const [kioskOpen, setKioskOpen] = useState(false)
  const openKiosk = () => {
    history.pushState({ kiosk: true }, '')
    setKioskOpen(true)
  }
  const closeKiosk = useCallback(() => setKioskOpen(false), [])
  const wear = async (id: SkinId) => {
    try {
      await api.setSkin(id === 'original' ? null : id)
      setMySkin(id)
      return true
    } catch (e) {
      toast(dbUpdateHint(errMsg(e)), { kind: 'error' })
      return false
    }
  }
  const buy = async (id: SkinId) => {
    try {
      const res = await api.buySkin(household.id, id, xp)
      setBought(await api.listSkins(household.id))
      if (res === 'poor') {
        // Jemand anderes aus dem Rudel war schneller
        toast('Dafür reichen eure Goldköttel nicht mehr.', { kind: 'error' })
        return false
      }
    } catch (e) {
      toast(dbUpdateHint(errMsg(e)), { kind: 'error' })
      return false
    }
    navigator.vibrate?.([30, 40, 60])
    await wear(id)
    return true
  }

  // Aufstieg feiern. Beim ersten Mal auf diesem Gerät nur still merken und auf den Kiosk hinweisen.
  const [levelUp, setLevelUp] = useState<number | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false) // nicht über das Konsistenz-Blatt legen
  useEffect(() => {
    if (!progress) return
    const key = 'ddp-level-' + household.id
    const { level } = levelOf(xp)
    const seen = Number(store(key) ?? 0)
    if (level > seen) store(key, String(level))
    if (!seen) {
      if (xp > 0 && !store('ddp-kiosk-intro')) {
        store('ddp-kiosk-intro', '1')
        toast(`Neu: Der Kiosk hat offen. Ihr habt schon ${num(balance)} Goldköttel.`, { action: { label: 'Ansehen', run: openKiosk } })
      }
    } else if (level > seen) setTimeout(() => setLevelUp(level), 700) // Erfolge kommen nach 600 ms zuerst
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress, xp, household.id])

  const nameOf = (uid: string) => (uid === me ? 'Du' : (members.find((m) => m.user_id === uid)?.display_name ?? 'Jemand'))
  const dogPoops = useMemo(() => poops.filter((p) => p.dog_id === dog?.id), [poops, dog])

  return (
    <div className="page">
      <header className="top">
        {households.length > 1 ? (
          <label className="hh-wrap">
            <select className="hh" value={household.id} onChange={(e) => onSwitch(e.target.value)} aria-label="Rudel wechseln">
              {households.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </select>
            <span className="caret">▾</span>
          </label>
        ) : (
          <span className="hh">{household.name}</span>
        )}
        {loaded && tab === 'today' && dog && (
          <button className="wallet" onClick={openKiosk} aria-label={`Kiosk öffnen, ${num(balance)} Goldköttel`}>
            <Coin size={24} />
            {num(balance)}
          </button>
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

      <div className="view" key={tab + (dog?.id ?? '')}>
        {tab === 'today' &&
          (dog ? (
            <Today dog={dog} poops={dogPoops} nameOf={nameOf} reload={load} setPoops={setPoops} onTower={openTower} skin={skin} xp={xp} onSheet={setSheetOpen} />
          ) : loaded ? (
            <div className="card center-text">
              <p style={{ fontSize: 48, margin: 0 }}>🐕</p>
              <p>Noch kein Hund im Rudel.</p>
              <button className="primary" onClick={() => setTab('pack')}>
                Hund hinzufügen
              </button>
            </div>
          ) : (
            <div className="center-text loading">
              <div className="wobble">
                <Poop size={80} ghost />
              </div>
            </div>
          ))}
        {tab === 'history' && dog && <History dog={dog} poops={dogPoops} nameOf={nameOf} reload={load} setPoops={setPoops} />}
        {tab === 'weight' && dog && <Weight dog={dog} nameOf={nameOf} />}
        {tab === 'trophies' && dog && progress?.[dog.id] && <Trophies dog={dog} progress={progress[dog.id]} />}
        {tab === 'pack' && (
          <Pack
            household={household}
            households={households}
            dogs={dogs}
            members={members}
            me={me}
            reload={load}
            reloadHouseholds={reloadHouseholds}
            onSwitch={onSwitch}
          />
        )}
      </div>

      <nav className="tabs">
        {(
          [
            ['today', '💩', 'Heute'],
            ['history', '📅', 'Verlauf'],
            ['weight', '⚖️', 'Gewicht'],
            ['trophies', '🏆', 'Erfolge'],
            ['pack', '🐾', 'Rudel'],
          ] as const
        ).map(([t, icon, label]) => (
          <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)} aria-current={tab === t}>
            <span>{icon}</span>
            {label}
          </button>
        ))}
      </nav>

      {towerOpen && dog && <Tower dog={dog} poops={dogPoops} onClose={closeTower} />}

      {kioskOpen && (
        <Kiosk
          balance={balance}
          owned={owned}
          worn={skin}
          towerCount={Math.max(0, ...dogs.map((d) => poops.filter((p) => p.dog_id === d.id).length))}
          onBuy={buy}
          onWear={wear}
          onClose={closeKiosk}
        />
      )}

      {/* Erst die Erfolge zeigen, dann das Level, das sie vielleicht gebracht haben */}
      {levelUp && !unlocks.length && !sheetOpen && (
        <LevelUp
          level={levelUp}
          xp={xp}
          skin={skin}
          onClose={() => setLevelUp(null)}
          onKiosk={() => {
            setLevelUp(null)
            if (!kioskOpen) openKiosk()
          }}
        />
      )}

      <UnlockPopup
        queue={unlocks}
        onNext={() => setUnlocks((q) => q.slice(1))}
        onShowAll={() => {
          const first = unlocks[0]
          setUnlocks([])
          if (towerOpen) history.back()
          if (first) setDogId(first.dog.id)
          setTab('trophies')
        }}
      />
    </div>
  )
}

// ---------------- Heute ----------------

function Today({
  dog,
  poops,
  nameOf,
  reload,
  setPoops,
  onTower,
  skin,
  xp,
  onSheet,
}: {
  dog: Dog
  poops: PoopT[]
  nameOf: (id: string) => string
  reload: () => Promise<void>
  setPoops: React.Dispatch<React.SetStateAction<PoopT[]>>
  onTower: () => void
  skin: SkinId
  xp: number
  onSheet: (open: boolean) => void
}) {
  const [sheet, setSheet] = useState<SheetState | null>(null)
  useEffect(() => {
    onSheet(!!sheet)
    return () => onSheet(false)
  }, [sheet, onSheet])
  const [pop, setPop] = useState(0)
  const [busy, setBusy] = useState(false)

  const todayKey = dayKey(new Date())
  const today = poops.filter((p) => dayKey(new Date(p.logged_at)) === todayKey)
  const count = today.length
  const s = statusText(dog.name, count)
  const days = useMemo(() => new Set(poops.map((p) => dayKey(new Date(p.logged_at)))), [poops])
  const st = streak(days)
  const last = poops[0]
  const hint = healthHint(dog.name, poops)

  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(startOfDay(new Date()), i - 6)
    const k = dayKey(d)
    return { d, n: poops.filter((p) => dayKey(new Date(p.logged_at)) === k).length, today: i === 6 }
  })

  const log = async () => {
    if (busy) return
    setBusy(true)
    navigator.vibrate?.(40)
    try {
      const p = await api.addPoop(dog, null)
      setPoops((ps) => (ps.some((x) => x.id === p.id) ? ps : [p, ...ps]))
      setPop((n) => n + 1)
      setSheet({ mode: 'new', poop: p })
      if (locationOn()) attachLocation(p.id)
      api.notifyPoop(p.id).catch(() => {}) // Push an die anderen im Rudel
      // Meilenstein feiern, wenn heute der erste Eintrag ist
      if (count === 0) {
        const next = streak(new Set([...days, todayKey]))
        // 7, 30 und 100 Tage feiern die Erfolge
        if ([3, 14, 50, 365].includes(next)) {
          setTimeout(() => toast(`🏆 ${next} Tage am Stück! ${dog.name} ist eine Maschine.`), 700)
          navigator.vibrate?.([40, 60, 40, 60, 80])
        }
      }
    } catch (e) {
      toast('Eintragen fehlgeschlagen: ' + errMsg(e), { kind: 'error' })
    } finally {
      setBusy(false)
    }
  }

  // Standort im Hintergrund nachreichen, damit das Eintragen nicht wartet
  const attachLocation = async (id: string) => {
    const pos = await getPosition()
    if (!pos) return toast('📍 Standort nicht verfügbar – Eintrag ist trotzdem gespeichert')
    try {
      await api.updatePoop(id, pos)
      setPoops((ps) => ps.map((x) => (x.id === id ? { ...x, ...pos } : x)))
    } catch (e) {
      const m = errMsg(e)
      const schema = /lat|lng|column|schema/i.test(m)
      if (schema && locSchemaMissing) return
      if (schema) locSchemaMissing = true
      toast(
        schema
          ? '📍 Standort kann erst nach dem Datenbank-Update gespeichert werden'
          : 'Standort nicht gespeichert: ' + m,
        { kind: 'error' },
      )
    }
  }

  const press = useLongPress(log, () => {
    if (today[0]) setSheet({ mode: 'edit', poop: today[0] })
    else toast('Heute gibt’s noch nichts zu bearbeiten')
  })

  return (
    <main>
      <section className="status">
        <div className="big-wrap">
          <button
            className={'big' + (count ? ' done' : '') + (press.holding && count ? ' holding' : '')}
            {...press.props}
            disabled={busy}
            aria-label="Häufchen eintragen (gedrückt halten zum Bearbeiten)"
          >
            {/* Beim Eintragen: Häufchen plumpst rein (Squash & Stretch), danach wieder sanftes Wackeln */}
            <div key={pop} className={pop ? 'plop' : count ? 'wobble' : 'bob'}>
              {count === 0 ? (
                <Poop size={150} ghost />
              ) : (
                <div className={'stack n' + Math.min(count, 3)}>
                  {Array.from({ length: Math.min(count, 3) }, (_, i) => (
                    <span key={i} className="stack-item" style={{ animationDelay: `${i * 0.6}s` }}>
                      <Skin id={skin} size={count === 1 ? 150 : count === 2 ? 110 : 84} />
                    </span>
                  ))}
                </div>
              )}
            </div>
            {count > 0 && (
              <span className="badge" key={'b' + count}>
                {count}
              </span>
            )}
          </button>
          <Burst seed={pop} />
        </div>
        <h1 key={s.title} className="rise">
          {s.title}
        </h1>
        <p className="muted">{s.sub}</p>
        <p className="tap">
          {count === 0 ? 'Antippen, wenn erledigt' : 'Noch eins? Antippen · Gedrückt halten zum Bearbeiten'}
        </p>
        {last && (
          <p className="last">
            Zuletzt {ago(last.logged_at)} · {nameOf(last.logged_by)}
          </p>
        )}
      </section>

      {hint && (
        <section className="card hint">
          <span>🩺</span>
          <p>{hint}</p>
        </section>
      )}

      <WalkCard count={count} xp={xp} />

      <section className="card row">
        <div className="streak">
          <b key={st}>{st}</b>
          <span>{st === 1 ? 'Tag' : 'Tage'} am Stück {st >= 3 ? '🔥' : ''}</span>
        </div>
        <div className="week">
          {week.map(({ d, n, today: isToday }) => (
            <div key={d.toISOString()} className={'day' + (n ? ' yes' : '') + (isToday ? ' now' : '')}>
              <div className="dot" key={n ? 'y' + n : 'n'}>{n ? (n > 1 ? n : '💩') : ''}</div>
              <small>{isToday ? 'heute' : weekday(d)}</small>
            </div>
          ))}
        </div>
      </section>

      <TowerCard dog={dog} count={poops.length} onOpen={onTower} />

      {today.length > 0 && (
        <section className="card">
          <h3>Heute</h3>
          <ul className="log">
            {today.map((p) => (
              <Entry key={p.id} p={p} who={nameOf(p.logged_by)} onOpen={() => setSheet({ mode: 'edit', poop: p })} />
            ))}
          </ul>
          {/* Hinweis nur, solange noch eine Konsistenz fehlt – der Geist (0) ist eine endgültige Wahl */}
          {today.some((p) => p.consistency == null) && (
            <p className="muted small">Eintrag antippen, um die Konsistenz nachzutragen.</p>
          )}
        </section>
      )}

      {sheet && (
        <EntrySheet
          key={sheet.mode + ('poop' in sheet ? sheet.poop.id : '')}
          state={sheet}
          dog={dog}
          who={'poop' in sheet ? nameOf(sheet.poop.logged_by) : undefined}
          onClose={() => setSheet(null)}
          setPoops={setPoops}
          reload={reload}
        />
      )}
    </main>
  )
}

function Entry({ p, who, onOpen }: { p: PoopT; who: string; onOpen: () => void }) {
  const c = consistencyOf(p.consistency)
  return (
    <li>
      <button className="entry" onClick={onOpen}>
        <span className="t">{time(p.logged_at)}</span>
        <span className="ci" key={c ? c.v : 'x'}>
          {c ? <ConsistencyIcon v={c.v} size={30} /> : <span className="ci-empty">?</span>}
        </span>
        <span className="c">
          {c ? c.label : <span className="muted">+ Konsistenz</span>}
          {p.note && <small className="note">„{p.note}“</small>}
        </span>
        {p.lat != null && <span className="pin" title="mit Standort">📍</span>}
        <span className="who">{who}</span>
        <span className="chev">›</span>
      </button>
    </li>
  )
}

// ---------------- Verlauf ----------------

function History({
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
  const [sheet, setSheet] = useState<SheetState | null>(null)
  const [showAll, setShowAll] = useState(false)
  const days = Array.from({ length: 30 }, (_, i) => addDays(startOfDay(new Date()), -i))
  const byDay = new Map<string, PoopT[]>()
  poops.forEach((p) => {
    const k = dayKey(new Date(p.logged_at))
    byDay.set(k, [...(byDay.get(k) ?? []), p])
  })
  const inRange = poops.filter((p) => new Date(p.logged_at) >= days[29])
  const total = inRange.length
  const missed = days.slice(1).filter((d) => !byDay.has(dayKey(d))).length
  const rated = inRange.filter((p) => p.consistency != null && p.consistency > 0)
  const unknown = inRange.filter((p) => p.consistency === 0).length
  const dist = CONSISTENCY.map((c) => ({ ...c, n: rated.filter((p) => p.consistency === c.v).length }))
  const top = dist.reduce((a, b) => (b.n > a.n ? b : a), dist[0])

  return (
    <main>
      <section className="card stats">
        <div>
          <b>{total}</b>
          <small>Häufchen in 30 Tagen</small>
        </div>
        <div>
          <b>{(total / 30).toFixed(1).replace('.', ',')}</b>
          <small>pro Tag</small>
        </div>
        <div>
          <b>{missed}</b>
          <small>Tage ohne</small>
        </div>
      </section>

      {(rated.length > 0 || unknown > 0) && (
        <section className="card">
          <h3>
            Konsistenz {top.n > 0 && <span className="muted small">· meistens {top.label}</span>}
          </h3>
          <div className="dist">
            {dist.map((c) => (
              <div key={c.v} className="dist-col" title={`${c.label}: ${c.n}`}>
                <div className="bar-wrap">
                  <div className={'bar c' + c.v} style={{ height: `${rated.length ? (c.n / Math.max(1, ...dist.map((x) => x.n))) * 100 : 0}%` }} />
                </div>
                <b>{c.n}</b>
                <ConsistencyIcon v={c.v} size={30} />
              </div>
            ))}
          </div>
          {unknown > 0 && (
            <p className="muted small center-text">
              + {unknown}× 👻 unbekannt
            </p>
          )}
        </section>
      )}

      <section className="cal card">
        {days
          .slice()
          .reverse()
          .map((d, i) => {
            const n = byDay.get(dayKey(d))?.length ?? 0
            return (
              <div
                key={dayKey(d)}
                className={'cell l' + Math.min(n, 3) + (i === 29 ? ' now' : '')}
                title={`${dayLabel(d)}: ${n}`}
                style={{ animationDelay: `${i * 12}ms` }}
              >
                {d.getDate()}
              </div>
            )
          })}
      </section>

      <button className="secondary add-past" onClick={() => setSheet({ mode: 'draft' })}>
        ＋ Vergessen? Häufchen nachtragen
      </button>

      {days
        .filter((d) => byDay.has(dayKey(d)))
        .slice(0, showAll ? 30 : 7)
        .map((d) => {
        const list = byDay.get(dayKey(d))!
        return (
          <section key={dayKey(d)} className="card">
            <h3>
              {dayLabel(d)} <span className="muted">· {list.length}× 💩</span>
            </h3>
            <ul className="log">
              {list.map((p) => (
                <Entry key={p.id} p={p} who={nameOf(p.logged_by)} onOpen={() => setSheet({ mode: 'edit', poop: p })} />
              ))}
            </ul>
          </section>
        )
      })}
      {!showAll && days.filter((d) => byDay.has(dayKey(d))).length > 7 && (
        <button className="secondary" onClick={() => setShowAll(true)}>
          Ältere Tage anzeigen
        </button>
      )}
      {total === 0 && <p className="muted center-text">Noch keine Einträge für {dog.name}.</p>}

      {sheet && (
        <EntrySheet
          key={sheet.mode + ('poop' in sheet ? sheet.poop.id : '')}
          state={sheet}
          dog={dog}
          who={'poop' in sheet ? nameOf(sheet.poop.logged_by) : undefined}
          onClose={() => setSheet(null)}
          setPoops={setPoops}
          reload={reload}
        />
      )}
    </main>
  )
}
