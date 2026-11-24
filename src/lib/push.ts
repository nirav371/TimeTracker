import "server-only"
import webpush from "web-push"

// Web Push: notifications that reach a device even when TimeTracker is
// closed. Needs a VAPID key pair (see docs/notifications.md); without one the
// app simply offers no push.

export type PushDevice = { endpoint: string; p256dh: string; auth: string }

/** What the service worker receives (public/sw.js). */
export type PushPayload = { title: string; body: string; url: string; tag: string; kind: string }

/** A nudge older than this is dropped by the push service: late is worse than never. */
const TTL_SECONDS = 30 * 60

export function pushConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY && process.env.VAPID_SUBJECT)
}

let ready = false
function setup() {
  if (ready) return
  webpush.setVapidDetails(process.env.VAPID_SUBJECT!, process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!)
  ready = true
}

/**
 * Sends one payload to every device. Returns the endpoints it reached and
 * those the push service says are gone (unsubscribed or expired), which the
 * caller should forget.
 */
export async function sendPush(devices: PushDevice[], payload: PushPayload): Promise<{ reached: string[]; gone: string[] }> {
  setup()
  const body = JSON.stringify(payload)
  const results = await Promise.allSettled(
    devices.map((d) => webpush.sendNotification({ endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } }, body, { TTL: TTL_SECONDS, urgency: "normal" })),
  )
  const reached: string[] = []
  const gone: string[] = []
  results.forEach((r, i) => {
    if (r.status === "fulfilled") reached.push(devices[i].endpoint)
    else {
      const status = (r.reason as { statusCode?: number })?.statusCode
      if (status === 404 || status === 410) gone.push(devices[i].endpoint)
      else console.error("Push failed", status ?? r.reason)
    }
  })
  return { reached, gone }
}
