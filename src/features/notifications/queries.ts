import "server-only"
import type { FeatureKey } from "@/content/features"
import { inboxSummary, listOpenReminders } from "@/features/captures/queries"
import { listHabitLogs, listHabits } from "@/features/habits/queries"
import { listRoutines, playedRoutineIds } from "@/features/routines/queries"
import type { AppSettings } from "@/features/settings/queries"
import { listTop3 } from "@/features/top3/queries"
import { readSql } from "@/lib/db"
import { strengthFromLogs } from "@/lib/habit-strength"
import { nudgeStatus, planDay, SEND_WINDOW_MIN, type Nudge, type NudgeInput, type NudgeStatus, type QuietHabit } from "@/lib/nudges"
import { pushConfigured, type PushDevice } from "@/lib/push"
import { rangeBounds, today as todayIn } from "@/lib/time"

/** A device that receives notifications. */
export type Device = { id: string; endpoint: string; label: string | null; createdAt: Date; lastOkAt: Date | null }

export async function listDevices(): Promise<Device[]> {
  const sql = await readSql()
  return [...(await sql<Device[]>`select id, endpoint, label, created_at, last_ok_at from push_subscriptions order by created_at`)]
}

/** Devices with their keys, for sending. */
export async function listPushTargets(): Promise<PushDevice[]> {
  const sql = await readSql()
  return [...(await sql<PushDevice[]>`select endpoint, p256dh, auth from push_subscriptions`)]
}

export type LogStatus = "sent" | "held" | "failed"
export type LogEntry = { keys: string[]; status: LogStatus; counted: boolean; sentAt: Date }

/** What was sent (or held back) inside [start, end). */
export async function listLog(start: Date, end: Date): Promise<LogEntry[]> {
  const sql = await readSql()
  return [...(await sql<LogEntry[]>`select keys, status, counted, sent_at from notification_log where sent_at >= ${start} and sent_at < ${end} order by sent_at`)]
}

/** What each nudge became, and how many counted notifications went out. */
export function summarizeLog(log: LogEntry[]): { status: Map<string, LogStatus>; used: number } {
  const status = new Map<string, LogStatus>()
  for (const entry of log) for (const key of entry.keys) status.set(key, entry.status)
  return { status, used: log.filter((l) => l.counted && l.status === "sent").length }
}

/**
 * Everything the nudge rules need for today, read fresh. `shown` lists
 * reminders already shown inside the app, so they never also arrive by push.
 */
export async function loadNudgeInput(now: Date, settings: AppSettings, enabled: FeatureKey[]): Promise<{ input: NudgeInput; shown: Set<string>; start: Date; end: Date }> {
  const has = (key: FeatureKey) => enabled.includes(key)
  const tz = settings.timezone
  const date = todayIn(tz, now)
  const { start, end } = rangeBounds(date, date, tz)
  const habitsOn = has("habits")
  const fading = has("fading-reminders")

  const [routines, played, habits, todayLogs, history, reminders, top3, inbox] = await Promise.all([
    has("routines") ? listRoutines() : Promise.resolve([]),
    has("routines") ? playedRoutineIds(start, end) : Promise.resolve(new Set<string>()),
    habitsOn ? listHabits() : Promise.resolve([]),
    habitsOn ? listHabitLogs(date, date) : Promise.resolve([]),
    habitsOn && fading ? listHabitLogs() : Promise.resolve([]),
    listOpenReminders(),
    has("top3") ? listTop3(date) : Promise.resolve([]),
    has("capture") ? inboxSummary() : Promise.resolve({ count: 0, oldest: null }),
  ])

  const from = start.getTime() - SEND_WINDOW_MIN * 60_000
  const todays = reminders.filter((r) => r.remindAt && r.remindAt.getTime() >= from && r.remindAt < end)
  const shown = new Set(todays.filter((r) => r.remindedAt && r.remindedAt >= r.remindAt!).map((r) => `reminder:${r.id}:${r.remindAt!.getTime()}`))
  const logged = new Map(todayLogs.map((l) => [l.habitId, l]))
  const names = new Map(habits.map((h) => [h.id, h.name]))

  const input: NudgeInput = {
    date,
    tz,
    prefs: settings.prefs.notifications,
    fading,
    player: has("routine-player"),
    routines: routines.map((r) => ({
      id: r.id,
      name: r.name,
      start: r.defaultStart,
      daysOfWeek: r.daysOfWeek,
      remind: r.remind,
      steps: r.items.length,
      minutes: r.items.reduce((sum, i) => sum + i.gapBeforeMin + i.durationMin, 0),
      habitIds: r.items.flatMap((i) => (i.habitId ? [i.habitId] : [])),
      played: played.has(r.id),
    })),
    habits: habits.map((h) => ({
      id: h.id,
      name: h.name,
      cue: h.cue,
      anchor: h.anchorHabitId ? (names.get(h.anchorHabitId) ?? null) : null,
      cueTime: h.cueTime,
      daysOfWeek: h.daysOfWeek,
      done: (logged.get(h.id)?.count ?? 0) >= h.targetPerDay,
      rest: logged.get(h.id)?.excused ?? false,
      tinyVersion: h.tinyVersion,
      stage: fading ? strengthFromLogs(h, history, tz, date).stage : null,
    })),
    reminders: todays.map((r) => ({ id: r.id, text: r.text, remindAt: r.remindAt! })),
    top3Left: top3.filter((t) => t.status !== "done").length,
    inbox: inbox.count,
  }
  return { input, shown, start, end }
}

/** Today's nudges for the Today widget: each with where it stands, plus the limit and devices. */
export type NudgesToday = {
  items: { nudge: Nudge; status: NudgeStatus }[]
  quiet: QuietHabit[]
  used: number
  budget: number
  devices: number
  configured: boolean
}

export async function loadNudgesToday(now: Date, settings: AppSettings, enabled: FeatureKey[]): Promise<NudgesToday> {
  const [{ input, shown, start, end }, devices] = await Promise.all([loadNudgeInput(now, settings, enabled), listDevices()])
  const plan = planDay(input)
  const { status, used } = summarizeLog(await listLog(start, end))
  // A reminder already shown inside the app counts as delivered.
  for (const key of shown) if (!status.has(key)) status.set(key, "sent")
  return {
    items: plan.nudges.map((nudge) => ({ nudge, status: nudgeStatus(nudge, now, status) })),
    quiet: plan.quiet,
    used,
    budget: input.prefs.budget,
    devices: devices.length,
    configured: pushConfigured(),
  }
}
