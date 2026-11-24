// Browser-side Web Push helpers (used by client components only).

export type PushSupport = "ok" | "unsupported" | "needs-install"

/** Can this browser receive push? iPhone and iPad can, once the app is on the home screen. */
export function pushSupport(): PushSupport {
  if (typeof window === "undefined") return "unsupported"
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent)
  const installed = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
  if ("serviceWorker" in navigator && "PushManager" in window && "Notification" in window) return "ok"
  return ios && !installed ? "needs-install" : "unsupported"
}

export function registerServiceWorker(): Promise<ServiceWorkerRegistration> | null {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return null
  return navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" })
}

function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer> {
  const padded = (value + "=".repeat((4 - (value.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/")
  const raw = atob(padded)
  const bytes = new Uint8Array(new ArrayBuffer(raw.length))
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  return bytes
}

export async function currentSubscription(): Promise<PushSubscription | null> {
  const registration = await (registerServiceWorker() ?? Promise.resolve(null))
  return registration ? registration.pushManager.getSubscription() : null
}

/**
 * Asks for permission (the browser shows its own prompt) and subscribes.
 * Returns null when permission isn't given.
 */
export async function subscribe(publicKey: string): Promise<PushSubscription | null> {
  if ((await Notification.requestPermission()) !== "granted") return null
  await registerServiceWorker()
  const registration = await navigator.serviceWorker.ready
  return (await registration.pushManager.getSubscription()) ?? registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64UrlToBytes(publicKey) })
}

/** The parts the server needs to send to this subscription. */
export function subscriptionKeys(sub: PushSubscription): { endpoint: string; p256dh: string; auth: string } {
  const json = sub.toJSON()
  return { endpoint: sub.endpoint, p256dh: json.keys?.p256dh ?? "", auth: json.keys?.auth ?? "" }
}
