import "server-only"
import { z } from "zod"
import { getSql } from "@/lib/db"
import { UserError } from "@/lib/action"
import { defineCommand } from "@/lib/commands"
import { notificationsInput } from "@/lib/prefs"
import { pushConfigured } from "@/lib/push"
import { deliver } from "./dispatch"
import { listPushTargets } from "./queries"

const endpoint = z.url({ protocol: /^https$/, message: "Not a push address." }).max(1000)

export const addDevice = defineCommand({
  name: "notifications.addDevice",
  title: "Send notifications to a device",
  description: "Registers a browser's Web Push subscription (endpoint and keys) so reminders, routine and habit nudges reach that device even when the app is closed.",
  feature: "reminders",
  kind: "write",
  input: z.object({
    endpoint,
    p256dh: z.string().min(20).max(200),
    auth: z.string().min(8).max(100),
    label: z.string().trim().max(80).nullable(),
  }),
  run: async (d) => {
    await getSql()`
      insert into push_subscriptions (endpoint, p256dh, auth, label) values (${d.endpoint}, ${d.p256dh}, ${d.auth}, ${d.label})
      on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, label = excluded.label`
    return null
  },
})

export const removeDevice = defineCommand({
  name: "notifications.removeDevice",
  title: "Stop notifications on a device",
  description: "Forgets a device's push subscription, so nothing more is sent to it. Turning it on again later works as before.",
  feature: "reminders",
  kind: "destructive",
  input: z.object({ endpoint }),
  run: async ({ endpoint: address }) => {
    await getSql()`delete from push_subscriptions where endpoint = ${address}`
    return null
  },
})

export const updateNotifications = defineCommand({
  name: "notifications.update",
  title: "Set your notification limit",
  description: "Sets the most nudges the app may send in a day (1–10) and up to three digest times (HH:MM) for what's still open. Reminders you set yourself are never limited.",
  feature: "reminders",
  kind: "write",
  input: notificationsInput,
  run: async (prefs) => {
    const sql = getSql()
    await sql`update settings set prefs = jsonb_set(prefs, '{notifications}', ${sql.json(prefs)}), updated_at = now() where id = 1`
    return null
  },
})

export const sendTest = defineCommand({
  name: "notifications.sendTest",
  title: "Send a test notification",
  description: "Sends one test notification to every device that has notifications on. It doesn't count toward the daily limit.",
  feature: "reminders",
  kind: "write",
  input: z.object({}),
  run: async () => {
    if (!pushConfigured()) throw new UserError("Notifications aren't set up on the server yet.")
    const devices = await listPushTargets()
    if (!devices.length) throw new UserError("No device has notifications on yet.")
    const payload = { title: "Notifications are on", body: "This is how your nudges will look.", url: "/settings?tab=notifications", tag: "test", kind: "test" }
    const reached = await deliver(devices, payload)
    await getSql()`
      insert into notification_log (keys, kind, title, body, url, status, counted, devices)
      values (${[`test:${Date.now()}`]}::text[], 'test', ${payload.title}, ${payload.body}, ${payload.url}, ${reached ? "sent" : "failed"}, false, ${reached})`
    if (!reached) throw new UserError("The push service didn't accept it. Try turning notifications off and on again on this device.")
    return reached
  },
})

export const NOTIFICATION_COMMANDS = [addDevice, removeDevice, updateNotifications, sendTest]
