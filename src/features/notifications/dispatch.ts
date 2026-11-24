import "server-only"
import { getEnabledFeatures, getSettings } from "@/features/settings/queries"
import { getSql } from "@/lib/db"
import { dueNow, planDay, type Outgoing } from "@/lib/nudges"
import { pushConfigured, sendPush, type PushDevice, type PushPayload } from "@/lib/push"
import { listLog, listPushTargets, loadNudgeInput, summarizeLog } from "./queries"

// The dispatcher: run every few minutes by a scheduler (Supabase cron, see
// docs/notifications.md). Each run works out what is due right now and sends
// it, so there is no queue to keep in sync with your plans.

/** Only one run at a time, so nothing goes out twice. */
const LOCK_ID = 7_310_001

export type DispatchResult =
  | { ok: true; sent: number; held: number; devices: number; preview?: Outgoing[] }
  | { ok: false; reason: "off" | "not-configured" | "no-devices" | "busy" }

/** Sends to every device; forgets devices that are gone and notes the ones reached. */
export async function deliver(devices: PushDevice[], payload: PushPayload): Promise<number> {
  const { reached, gone } = await sendPush(devices, payload)
  const sql = getSql()
  if (gone.length) await sql`delete from push_subscriptions where endpoint = any(${gone}::text[])`
  if (reached.length) await sql`update push_subscriptions set last_ok_at = now() where endpoint = any(${reached}::text[])`
  return reached.length
}

async function log(entry: { keys: string[]; kind: string; title: string; body: string | null; url: string | null; status: "sent" | "held" | "failed"; counted: boolean; devices: number }) {
  await getSql()`
    insert into notification_log (keys, kind, title, body, url, status, counted, devices)
    values (${entry.keys}::text[], ${entry.kind}, ${entry.title}, ${entry.body}, ${entry.url}, ${entry.status}, ${entry.counted}, ${entry.devices})`
}

/** Sends whatever is due at `now`. With `dry`, only reports what it would send. */
export async function dispatchNudges(now: Date = new Date(), { dry = false }: { dry?: boolean } = {}): Promise<DispatchResult> {
  const [settings, enabled] = await Promise.all([getSettings(), getEnabledFeatures()])
  if (!enabled.includes("reminders")) return { ok: false, reason: "off" }
  if (!pushConfigured()) return { ok: false, reason: "not-configured" }
  const devices = await listPushTargets()
  if (!devices.length && !dry) return { ok: false, reason: "no-devices" }

  return getSql().begin(async (tx) => {
    const [{ locked }] = await tx<{ locked: boolean }[]>`select pg_try_advisory_xact_lock(${LOCK_ID}) as locked`
    if (!locked) return { ok: false, reason: "busy" } as const

    const { input, shown, start, end } = await loadNudgeInput(now, settings, enabled)
    const { status, used } = summarizeLog(await listLog(start, end))
    const done = new Set([...status.keys(), ...shown])
    const { send, held } = dueNow(planDay(input).nudges, now, done, used, input.prefs.budget)
    if (dry) return { ok: true, sent: 0, held: held.length, devices: devices.length, preview: send } as const

    let sent = 0
    for (const n of send) {
      const reached = await deliver(devices, { title: n.title, body: n.body, url: n.url, tag: n.tag, kind: n.kind })
      await log({ keys: n.keys, kind: n.kind, title: n.title, body: n.body, url: n.url, status: reached ? "sent" : "failed", counted: n.counted, devices: reached })
      if (reached) sent++
      // A reminder that arrived by push isn't shown again inside the app.
      const ids = n.keys.filter((k) => k.startsWith("reminder:")).map((k) => k.split(":")[1])
      if (reached && ids.length) await getSql()`update captures set reminded_at = now() where id = any(${ids}::uuid[])`
    }
    if (held.length) {
      await log({ keys: held.map((h) => h.key), kind: held[0].kind, title: `Held back: ${held.map((h) => h.title).join(", ")}`, body: "Today's limit was reached.", url: null, status: "held", counted: false, devices: 0 })
    }
    return { ok: true, sent, held: held.length, devices: devices.length } as const
  })
}
