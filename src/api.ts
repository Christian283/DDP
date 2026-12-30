// Datenzugriff. Mit Supabase-Konfiguration echt, sonst ein lokaler Demo-Modus
// (alles nur im Browser gespeichert), damit man die App sofort ausprobieren kann.
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { SKINS, type Purchase, type SkinId } from './coins'

export type Household = { id: string; name: string }
export type Dog = { id: string; household_id: string; name: string; emoji: string }
export type Poop = {
  id: string
  dog_id: string
  household_id: string
  logged_by: string
  logged_at: string
  consistency: number | null
  note: string | null
  /** optionaler GPS-Standort (Spalten kommen per SQL-Migration 002) */
  lat?: number | null
  lng?: number | null
  /** wann der Eintrag angelegt wurde (Spalte kommt per SQL-Migration 008) – für „nachgetragen“ */
  created_at?: string | null
}
export type PoopPatch = Partial<Pick<Poop, 'consistency' | 'note' | 'logged_at' | 'lat' | 'lng'>>
export type Weight = {
  id: string
  dog_id: string
  household_id: string
  logged_by: string
  measured_at: string
  weight_kg: number
  note: string | null
}
export type WeightPatch = Partial<Pick<Weight, 'weight_kg' | 'measured_at' | 'note'>>
export type Member = { user_id: string; role: string; display_name: string }
export type User = { id: string; email: string | null }
export type AccessCode = { code: string; created_at: string; used_at: string | null }

export interface Api {
  demo: boolean
  googleEnabled: boolean
  getUser(): Promise<User | null>
  onAuthChange(cb: (u: User | null) => void): () => void
  signInWithEmail(email: string): Promise<void>
  signInWithGoogle(): Promise<void>
  signOut(): Promise<void>
  getDisplayName(): Promise<string>
  setDisplayName(name: string): Promise<void>
  listHouseholds(): Promise<Household[]>
  createHousehold(name: string, dogName: string): Promise<string>
  renameHousehold(id: string, name: string): Promise<void>
  leaveHousehold(id: string): Promise<void>
  inviteInfo(token: string): Promise<string | null>
  acceptInvite(token: string): Promise<string>
  createInvite(householdId: string): Promise<string>
  /** Anzahl der Einladungslinks, die noch gültig sind */
  countInvites(householdId: string): Promise<number>
  /** Alle Einladungslinks des Rudels ungültig machen */
  revokeInvites(householdId: string): Promise<void>
  /** Nur für den Chef: jemanden aus dem Rudel entfernen */
  removeMember(householdId: string, userId: string): Promise<void>
  listMembers(householdId: string): Promise<Member[]>
  listDogs(householdId: string): Promise<Dog[]>
  addDog(householdId: string, name: string, emoji: string): Promise<void>
  updateDog(id: string, name: string, emoji: string): Promise<void>
  listPoops(householdId: string, since: Date): Promise<Poop[]>
  addPoop(dog: Dog, consistency: number | null, note?: string | null, at?: string): Promise<Poop>
  updatePoop(id: string, patch: PoopPatch): Promise<void>
  removeDog(id: string): Promise<void>
  savePushSub(sub: PushSubscriptionJSON): Promise<void>
  deletePushSub(endpoint: string): Promise<void>
  notifyPoop(poopId: string): Promise<void>
  verifyCode(email: string, code: string): Promise<void>
  /** Login mit E-Mail + Zugangscode (oder selbst festgelegtem Passwort). Legt beim ersten Mal das Konto an. */
  signInWithAccessCode(email: string, code: string): Promise<void>
  setPassword(password: string): Promise<void>
  /** Darf diese Person Zugangscodes erzeugen? */
  canMakeCodes(): Promise<boolean>
  createAccessCode(): Promise<string>
  listAccessCodes(): Promise<AccessCode[]>
  deleteAccessCode(code: string): Promise<void>
  deletePoop(id: string): Promise<void>
  subscribe(householdId: string, onChange: () => void): () => void
  listWeights(householdId: string): Promise<Weight[]>
  addWeight(dog: Dog, kg: number, at?: string, note?: string | null): Promise<Weight>
  updateWeight(id: string, patch: WeightPatch): Promise<void>
  deleteWeight(id: string): Promise<void>
  /** Gekaufte Skins des Rudels */
  listSkins(householdId: string): Promise<Purchase[]>
  /** Kauft fürs Rudel. earned = alles bisher Verdiente; 'poor' = reicht nicht mehr, 'owned' = gab es schon */
  buySkin(householdId: string, skin: SkinId, earned: number): Promise<'ok' | 'owned' | 'poor'>
  /** Skin, den man selbst trägt (null = Original) */
  getSkin(): Promise<string | null>
  setSkin(skin: string | null): Promise<void>
}

// Öffentliche Supabase-Zugangsdaten (publishable key, durch RLS geschützt).
// Env-Variablen überschreiben diese Werte, falls gesetzt.
const DEFAULT_SUPABASE_URL = 'https://maiipmglvyvizmbejxes.supabase.co'
const DEFAULT_SUPABASE_KEY = 'sb_publishable_qf5iwdoXdYmXq2sfbyPtnA_uKmdpAV0'

const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim()
const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim()
const url = (envUrl || DEFAULT_SUPABASE_URL).replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '')
const key = envKey || DEFAULT_SUPABASE_KEY
// „Mit Google anmelden“ erst zeigen, wenn Google in Supabase eingerichtet ist (siehe docs/LOGIN.md).
// Hier auf true stellen oder in Vercel VITE_ENABLE_GOOGLE=true/false setzen.
const GOOGLE_LOGIN_DEFAULT = false
const envGoogle = import.meta.env.VITE_ENABLE_GOOGLE as string | undefined
const googleEnabled = envGoogle ? envGoogle === 'true' : GOOGLE_LOGIN_DEFAULT

// Zugangscodes: 8 Zeichen ohne leicht verwechselbare (0/O, 1/I/L), angezeigt als ABCD-EFGH
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export const normCode = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, '')
export const prettyCode = (c: string) => c.replace(/(.{4})(?=.)/g, '$1-')
function newCode() {
  const r = crypto.getRandomValues(new Uint32Array(8))
  return Array.from(r, (n) => CODE_CHARS[n % CODE_CHARS.length]).join('')
}

/** Supabase-Login-Fehler auf Deutsch */
export function authMsg(m: string): string {
  const l = m.toLowerCase()
  if (l.includes('rate limit') || l.includes('only request this after') || l.includes('security purposes'))
    return 'Gerade wurden zu viele Login-Mails verschickt. Bitte in ein paar Minuten nochmal versuchen – oder den Code aus der letzten Mail nehmen.'
  if (l.includes('invalid login credentials')) return 'E-Mail oder Code stimmt nicht.'
  if (l.includes('already registered') || l.includes('already been registered') || l.includes('already exists'))
    return 'Mit dieser E-Mail gibt es schon ein Konto. Melde dich dort mit „Code per Mail“ an.'
  if (l.includes('password') && (l.includes('at least') || l.includes('weak') || l.includes('short')))
    return 'Das Passwort ist zu kurz oder zu einfach (mindestens 8 Zeichen).'
  if (l.includes('signups not allowed') || l.includes('signup is disabled'))
    return 'Neue Konten sind in Supabase gerade abgeschaltet.'
  if (l.includes('email not confirmed'))
    return 'Konto noch nicht bestätigt. In Supabase muss „Confirm email“ ausgeschaltet sein (siehe Anleitung).'
  if (l.includes('access_code') || l.includes('claim_account') || l.includes('schema cache'))
    return 'Datenbank-Update fehlt: bitte update-6-zugangscodes.sql und update-7-code-bestehende-konten.sql in Supabase ausführen.'
  if (l.includes('expired') || l.includes('invalid') || l.includes('not found'))
    return 'Der Code passt nicht oder ist abgelaufen. Nimm den Code aus der neuesten Mail.'
  if (l.includes('provider is not enabled') || l.includes('unsupported provider'))
    return 'Google-Login ist noch nicht eingerichtet.'
  if (l.includes('failed to fetch') || l.includes('network')) return 'Keine Verbindung. Bist du online?'
  return m
}
const authMust = <R extends Res>(res: R) => {
  if (res.error) throw new Error(authMsg(res.error.message))
}

type Res = { data: unknown; error: { message: string } | null }
function must<R extends Res>(res: R): Extract<R, { error: null }>['data'] {
  if (res.error) throw new Error(res.error.message)
  return res.data as Extract<R, { error: null }>['data']
}

const UPDATE_SICHERHEIT = 'Das hat nicht geklappt. Entweder ist es schon erledigt, oder das Datenbank-Update update-sicherheit.sql fehlt noch.'

function supabaseApi(sb: SupabaseClient): Api {
  const uid = async () => {
    const { data } = await sb.auth.getSession()
    if (!data.session) throw new Error('Nicht angemeldet')
    return data.session.user.id
  }
  return {
    demo: false,
    googleEnabled,
    async getUser() {
      const { data } = await sb.auth.getSession()
      const u = data.session?.user
      return u ? { id: u.id, email: u.email ?? null } : null
    },
    onAuthChange(cb) {
      const { data } = sb.auth.onAuthStateChange((_e, s) =>
        cb(s?.user ? { id: s.user.id, email: s.user.email ?? null } : null),
      )
      return () => data.subscription.unsubscribe()
    },
    async signInWithEmail(email) {
      authMust(await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.search } }))
    },
    async signInWithGoogle() {
      authMust(
        await sb.auth.signInWithOAuth({
          provider: 'google',
          // select_account: bei mehreren Google-Konten fragen statt still das falsche zu nehmen
          options: { redirectTo: location.origin, queryParams: { prompt: 'select_account' } },
        }),
      )
    },
    async signOut() {
      await sb.auth.signOut()
    },
    async getDisplayName() {
      const id = await uid()
      const d = must(await sb.from('profiles').select('display_name').eq('id', id).maybeSingle())
      return d?.display_name ?? ''
    },
    async setDisplayName(name) {
      const id = await uid()
      must(await sb.from('profiles').update({ display_name: name }).eq('id', id))
    },
    async listHouseholds() {
      return must(await sb.from('households').select('id,name').order('created_at')) ?? []
    },
    async createHousehold(name, dogName) {
      return must(await sb.rpc('create_household', { household_name: name, dog_name: dogName })) as string
    },
    async renameHousehold(id, name) {
      must(await sb.from('households').update({ name }).eq('id', id))
    },
    async leaveHousehold(id) {
      const me = await uid()
      must(await sb.from('household_members').delete().eq('household_id', id).eq('user_id', me))
    },
    async inviteInfo(token) {
      const r = await sb.rpc('invite_info', { invite_token: token })
      return r.error ? null : ((r.data as string | null) ?? null)
    },
    async acceptInvite(token) {
      return must(await sb.rpc('accept_invite', { invite_token: token })) as string
    },
    async createInvite(householdId) {
      const d = must(await sb.from('invites').insert({ household_id: householdId }).select('token').single())
      return d.token as string
    },
    async countInvites(householdId) {
      const rows = must(
        await sb.from('invites').select('token').eq('household_id', householdId).gt('expires_at', new Date().toISOString()),
      )
      return rows?.length ?? 0
    },
    async revokeInvites(householdId) {
      // Ohne passende Regel löscht die Datenbank still nichts, daher die gelöschten Zeilen prüfen
      const rows = must(await sb.from('invites').delete().eq('household_id', householdId).select('token'))
      if (!rows?.length) throw new Error(UPDATE_SICHERHEIT)
    },
    async removeMember(householdId, userId) {
      const rows = must(
        await sb.from('household_members').delete().eq('household_id', householdId).eq('user_id', userId).select('user_id'),
      )
      if (!rows?.length) throw new Error(UPDATE_SICHERHEIT)
    },
    async listMembers(householdId) {
      const ms = must(await sb.from('household_members').select('user_id,role').eq('household_id', householdId)) ?? []
      const ps =
        must(await sb.from('profiles').select('id,display_name').in('id', ms.map((m) => m.user_id))) ?? []
      return ms.map((m) => ({
        ...m,
        display_name: ps.find((p) => p.id === m.user_id)?.display_name ?? 'Jemand',
      }))
    },
    async listDogs(householdId) {
      return must(await sb.from('dogs').select('*').eq('household_id', householdId).order('created_at')) ?? []
    },
    async addDog(householdId, name, emoji) {
      must(await sb.from('dogs').insert({ household_id: householdId, name, emoji }))
    },
    async updateDog(id, name, emoji) {
      must(await sb.from('dogs').update({ name, emoji }).eq('id', id))
    },
    async listPoops(householdId, since) {
      // Supabase liefert höchstens 1000 Zeilen pro Abfrage, daher seitenweise holen
      const out: Poop[] = []
      for (let from = 0; ; from += 1000) {
        const page =
          must(
            await sb
              .from('poops')
              .select('*')
              .eq('household_id', householdId)
              .gte('logged_at', since.toISOString())
              .order('logged_at', { ascending: false })
              .order('id')
              .range(from, from + 999),
          ) ?? []
        out.push(...page)
        if (page.length < 1000) return out
      }
    },
    async addPoop(dog, consistency, note, at) {
      const row: Record<string, unknown> = { dog_id: dog.id, household_id: dog.household_id, consistency, note: note || null }
      if (at) row.logged_at = at
      return must(await sb.from('poops').insert(row).select('*').single())
    },
    async updatePoop(id, patch) {
      must(await sb.from('poops').update(patch).eq('id', id))
    },
    async removeDog(id) {
      must(await sb.from('dogs').delete().eq('id', id))
    },
    async savePushSub(sub) {
      must(await sb.rpc('save_push_subscription', { sub }))
    },
    async deletePushSub(endpoint) {
      must(await sb.from('push_subscriptions').delete().eq('endpoint', endpoint))
    },
    async notifyPoop(poopId) {
      // Fehler hier sind nicht schlimm (z. B. Funktion noch nicht eingerichtet) – Eintrag ist ja gespeichert
      const { error } = await sb.functions.invoke('notify', { body: { poop_id: poopId } })
      if (error) console.warn('Push-Versand:', error.message)
    },
    async verifyCode(email, code) {
      authMust(await sb.auth.verifyOtp({ email, token: code, type: 'email' }))
    },
    async signInWithAccessCode(email, code) {
      const mail = email.trim().toLowerCase()
      const c = normCode(code)
      // 1. Schon ein Konto mit diesem Passwort (wie eingegeben) oder Code (normalisiert)? Dann einfach anmelden.
      for (const password of new Set([code.trim(), c])) {
        if (!password) continue
        const r = await sb.auth.signInWithPassword({ email: mail, password })
        if (!r.error) return
        if (!r.error.message.toLowerCase().includes('invalid login credentials')) authMust(r)
      }
      if (c.length < 8) throw new Error('E-Mail oder Passwort stimmt nicht.')
      // 2. Sonst: neuer Code? Dann Konto anlegen und Code verbrauchen.
      const ok = must(await sb.rpc('access_code_valid', { c }))
      if (!ok) throw new Error('E-Mail oder Code stimmt nicht (oder der Code wurde schon benutzt).')
      const res = await sb.auth.signUp({ email: mail, password: c })
      if (res.error && /already (been )?registered|already exists/i.test(res.error.message)) {
        // E-Mail hat schon ein Konto (z. B. früher per Mail-Link): Code als Passwort übernehmen, falls erlaubt
        const cl = await sb.rpc('claim_account_with_code', { p_email: mail, c })
        if (cl.error) throw new Error(authMsg(cl.error.message))
        const r = cl.data as string
        if (r === 'active')
          throw new Error(
            'Zu dieser E-Mail gibt es schon ein Konto, und der Code passt nicht dazu. Gib dein Passwort statt des Codes ein – oder sag der Person, die dir den Code gegeben hat, Bescheid, damit sie dein Konto freischaltet.',
          )
        if (r !== 'ok') throw new Error('E-Mail oder Code stimmt nicht (oder der Code wurde schon benutzt).')
        authMust(await sb.auth.signInWithPassword({ email: mail, password: c }))
        return
      }
      authMust(res)
      if (!res.data.session)
        throw new Error('Supabase verlangt noch eine Mail-Bestätigung. Bitte „Confirm email“ ausschalten (siehe Anleitung).')
      must(await sb.rpc('redeem_access_code', { c }))
    },
    async setPassword(password) {
      authMust(await sb.auth.updateUser({ password }))
    },
    async canMakeCodes() {
      const { data, error } = await sb.from('code_makers').select('user_id').eq('user_id', await uid()).maybeSingle()
      return !error && !!data
    },
    async createAccessCode() {
      const code = newCode()
      must(await sb.from('access_codes').insert({ code }))
      return code
    },
    async listAccessCodes() {
      return (
        must(
          await sb.from('access_codes').select('code, created_at, used_at').order('created_at', { ascending: false }).limit(10),
        ) as AccessCode[]
      )
    },
    async deleteAccessCode(code) {
      must(await sb.from('access_codes').delete().eq('code', code))
    },
    async deletePoop(id) {
      must(await sb.from('poops').delete().eq('id', id))
    },
    async listWeights(householdId) {
      const rows =
        must(
          await sb
            .from('dog_weights')
            .select('*')
            .eq('household_id', householdId)
            .order('measured_at', { ascending: false }),
        ) ?? []
      // numeric kommt von PostgREST als String
      return rows.map((r) => ({ ...r, weight_kg: Number(r.weight_kg) }))
    },
    async addWeight(dog, kg, at, note) {
      const row: Record<string, unknown> = { dog_id: dog.id, household_id: dog.household_id, weight_kg: kg, note: note || null }
      if (at) row.measured_at = at
      const r = must(await sb.from('dog_weights').insert(row).select('*').single())
      return { ...r, weight_kg: Number(r.weight_kg) }
    },
    async updateWeight(id, patch) {
      must(await sb.from('dog_weights').update(patch).eq('id', id))
    },
    async deleteWeight(id) {
      must(await sb.from('dog_weights').delete().eq('id', id))
    },
    async listSkins(householdId) {
      return must(await sb.from('household_skins').select('skin,price').eq('household_id', householdId)) ?? []
    },
    async buySkin(householdId, skin, earned) {
      return must(await sb.rpc('buy_skin', { p_household: householdId, p_skin: skin, p_earned: earned })) as 'ok' | 'owned' | 'poor'
    },
    async getSkin() {
      const d = must(await sb.from('profiles').select('skin').eq('id', await uid()).maybeSingle())
      return d?.skin ?? null
    },
    async setSkin(skin) {
      must(await sb.from('profiles').update({ skin }).eq('id', await uid()))
    },
    subscribe(householdId, onChange) {
      const ch = sb
        .channel('poops-' + householdId)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'poops', filter: `household_id=eq.${householdId}` }, onChange)
        // Löschungen kommen bei Supabase nicht durch einen Filter, daher separat (ohne Filter) lauschen
        .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'poops' }, onChange)
        .subscribe()
      return () => {
        sb.removeChannel(ch)
      }
    },
  }
}

// ---------------- Demo-Modus (localStorage) ----------------

type DemoDb = {
  user: User | null
  name: string
  households: (Household & { members: Member[] })[]
  dogs: Dog[]
  poops: Poop[]
  weights?: Weight[]
  skins?: (Purchase & { household_id: string })[]
  skin?: string | null
  invites: Record<string, string>
}
const DEMO_KEY = 'ddp-demo-db'
const rid = () => Math.random().toString(36).slice(2) + Date.now().toString(36)

function demoApi(): Api {
  const load = (): DemoDb => {
    try {
      const raw = localStorage.getItem(DEMO_KEY)
      if (raw) return JSON.parse(raw)
    } catch {
      /* ignore */
    }
    return { user: null, name: 'Du', households: [], dogs: [], poops: [], invites: {} }
  }
  let db = load()
  const listeners = new Set<(u: User | null) => void>()
  const changeListeners = new Set<() => void>()
  const save = () => {
    try {
      localStorage.setItem(DEMO_KEY, JSON.stringify(db))
    } catch {
      /* ignore */
    }
    changeListeners.forEach((f) => f())
  }
  const tick = () => new Promise((r) => setTimeout(r, 120))
  return {
    demo: true,
    googleEnabled: false,
    async getUser() {
      return db.user
    },
    onAuthChange(cb) {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    async signInWithEmail(email) {
      await tick()
      db.user = { id: 'demo-user', email }
      db.name = email.split('@')[0] || 'Du'
      save()
      listeners.forEach((f) => f(db.user))
    },
    async signInWithGoogle() {},
    async signInWithAccessCode(email) {
      await this.signInWithEmail(email)
    },
    async setPassword() {
      await tick()
    },
    async canMakeCodes() {
      return true
    },
    async createAccessCode() {
      await tick()
      const code = newCode()
      demoCodes.unshift({ code, created_at: new Date().toISOString(), used_at: null })
      return code
    },
    async listAccessCodes() {
      return demoCodes
    },
    async deleteAccessCode(code) {
      demoCodes = demoCodes.filter((c) => c.code !== code)
    },
    async signOut() {
      db.user = null
      save()
      listeners.forEach((f) => f(null))
    },
    async getDisplayName() {
      return db.name
    },
    async setDisplayName(name) {
      db.name = name
      db.households.forEach((h) => h.members.forEach((m) => m.user_id === db.user?.id && (m.display_name = name)))
      save()
    },
    async listHouseholds() {
      await tick()
      return db.households.map(({ id, name }) => ({ id, name }))
    },
    async createHousehold(name, dogName) {
      const id = rid()
      db.households.push({ id, name, members: [{ user_id: db.user!.id, role: 'owner', display_name: db.name }] })
      if (dogName.trim()) db.dogs.push({ id: rid(), household_id: id, name: dogName.trim(), emoji: '🐶' })
      save()
      return id
    },
    async renameHousehold(id, name) {
      const h = db.households.find((x) => x.id === id)
      if (h) h.name = name
      save()
    },
    async leaveHousehold(id) {
      db.households = db.households.filter((h) => h.id !== id)
      save()
    },
    async inviteInfo(token) {
      const hid = db.invites[token]
      return db.households.find((h) => h.id === hid)?.name ?? null
    },
    async acceptInvite(token) {
      const hid = db.invites[token]
      if (!hid) throw new Error('Einladung ungültig oder abgelaufen')
      return hid
    },
    async createInvite(householdId) {
      const t = rid()
      db.invites[t] = householdId
      save()
      return t
    },
    async countInvites(householdId) {
      return Object.values(db.invites).filter((h) => h === householdId).length
    },
    async revokeInvites(householdId) {
      for (const [t, h] of Object.entries(db.invites)) if (h === householdId) delete db.invites[t]
      save()
    },
    async removeMember(householdId, userId) {
      const h = db.households.find((x) => x.id === householdId)
      if (h) h.members = h.members.filter((m) => m.user_id !== userId)
      await this.revokeInvites(householdId)
    },
    async listMembers(householdId) {
      return db.households.find((h) => h.id === householdId)?.members ?? []
    },
    async listDogs(householdId) {
      return db.dogs.filter((d) => d.household_id === householdId)
    },
    async addDog(householdId, name, emoji) {
      db.dogs.push({ id: rid(), household_id: householdId, name, emoji })
      save()
    },
    async updateDog(id, name, emoji) {
      const d = db.dogs.find((x) => x.id === id)
      if (d) Object.assign(d, { name, emoji })
      save()
    },
    async listPoops(householdId, since) {
      return db.poops
        .filter((p) => p.household_id === householdId && new Date(p.logged_at) >= since)
        .sort((a, b) => b.logged_at.localeCompare(a.logged_at))
    },
    async addPoop(dog, consistency, note, at) {
      const p: Poop = {
        id: rid(),
        dog_id: dog.id,
        household_id: dog.household_id,
        logged_by: db.user!.id,
        logged_at: at ?? new Date().toISOString(),
        created_at: new Date().toISOString(),
        consistency,
        note: note || null,
      }
      db.poops.push(p)
      save()
      return p
    },
    async updatePoop(id, patch) {
      const p = db.poops.find((x) => x.id === id)
      if (p) Object.assign(p, patch)
      save()
    },
    async removeDog(id) {
      db.dogs = db.dogs.filter((d) => d.id !== id)
      db.poops = db.poops.filter((p) => p.dog_id !== id)
      db.weights = (db.weights ?? []).filter((w) => w.dog_id !== id)
      save()
    },
    async verifyCode() {},
    async savePushSub() {},
    async deletePushSub() {},
    async notifyPoop() {},
    async deletePoop(id) {
      db.poops = db.poops.filter((p) => p.id !== id)
      save()
    },
    async listWeights(householdId) {
      return (db.weights ?? [])
        .filter((w) => w.household_id === householdId)
        .sort((a, b) => b.measured_at.localeCompare(a.measured_at))
    },
    async addWeight(dog, kg, at, note) {
      const w: Weight = {
        id: rid(),
        dog_id: dog.id,
        household_id: dog.household_id,
        logged_by: db.user!.id,
        measured_at: at ?? new Date().toISOString(),
        weight_kg: kg,
        note: note || null,
      }
      db.weights = [...(db.weights ?? []), w]
      save()
      return w
    },
    async updateWeight(id, patch) {
      const w = db.weights?.find((x) => x.id === id)
      if (w) Object.assign(w, patch)
      save()
    },
    async deleteWeight(id) {
      db.weights = (db.weights ?? []).filter((w) => w.id !== id)
      save()
    },
    async listSkins(householdId) {
      return (db.skins ?? []).filter((s) => s.household_id === householdId)
    },
    async buySkin(householdId, skin, earned) {
      const mine = (db.skins ?? []).filter((s) => s.household_id === householdId)
      const price = SKINS.find((s) => s.id === skin)?.price
      if (price == null) throw new Error('unknown skin')
      if (mine.some((s) => s.skin === skin)) return 'owned'
      if (earned - mine.reduce((n, s) => n + s.price, 0) < price) return 'poor'
      db.skins = [...(db.skins ?? []), { household_id: householdId, skin, price }]
      save()
      return 'ok'
    },
    async getSkin() {
      return db.skin ?? null
    },
    async setSkin(skin) {
      db.skin = skin
      save()
    },
    subscribe(_hid, onChange) {
      changeListeners.add(onChange)
      return () => changeListeners.delete(onChange)
    },
  }
}

let demoCodes: AccessCode[] = []

// VITE_DEMO=true erzwingt den Demo-Modus (lokales Testen ohne Login)
const forceDemo = import.meta.env.VITE_DEMO === 'true'
export const api: Api = url && key && !forceDemo ? supabaseApi(
        createClient(url, key, {
          // Login dauerhaft im Gerät merken und Token automatisch erneuern
          auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
        }),
      ) : demoApi()
