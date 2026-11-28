// Web-Push: Benachrichtigung, wenn jemand anders im Rudel einträgt.
import { api } from './api'

// Öffentlicher VAPID-Schlüssel (der private liegt nur als Secret in Supabase).
const VAPID_PUBLIC_KEY =
  (import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined) ||
  'BC8vNmbQRE7B61vhDFCuNkLwQcHaIqL1quJUkaWCdtMDxU-kc6ZHgfinIgl6Ql8gci8r1ju_j9vmBYfhSg8YBPE'

const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent)
const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

export type PushSupport = 'ok' | 'ios-homescreen' | 'unsupported'

export function pushSupport(): PushSupport {
  if (isIos() && !isStandalone()) return 'ios-homescreen'
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'unsupported'
  return 'ok'
}

function keyBytes(b64: string) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4)
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

async function registration() {
  const reg = (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register('/sw.js'))
  await navigator.serviceWorker.ready
  return reg
}

export async function pushEnabled() {
  if (pushSupport() !== 'ok' || Notification.permission !== 'granted') return false
  const reg = await navigator.serviceWorker.getRegistration()
  return !!(await reg?.pushManager.getSubscription())
}

/** Fragt die Erlaubnis ab, abonniert und speichert das Abo. Wirft mit verständlicher Meldung. */
export async function enablePush() {
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') throw new Error('Benachrichtigungen wurden nicht erlaubt. Das lässt sich in den Browser-Einstellungen ändern.')
  const reg = await registration()
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID_PUBLIC_KEY) }))
  try {
    await api.savePushSub(sub.toJSON())
  } catch (e) {
    await sub.unsubscribe().catch(() => {})
    throw e
  }
}

export async function disablePush() {
  const reg = await navigator.serviceWorker.getRegistration()
  const sub = await reg?.pushManager.getSubscription()
  if (!sub) return
  await api.deletePushSub(sub.endpoint).catch(() => {})
  await sub.unsubscribe()
}
