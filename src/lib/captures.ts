import { addDays, dayOfWeek, formatClock, formatDateLabel, minutesOfDay, today as todayIn, zonedInstant } from "./time"

// Capture and reminder logic, pure and tested. Writing something down frees
// your mind (Risko & Gilbert 2016); giving it a plan quiets it (Masicampo &
// Baumeister 2011); a reminder at the right moment is the external aid that
// makes "remember to do it later" work (Einstein & McDaniel 1990).

export const CAPTURE_KINDS = ["inbox", "note", "reminder"] as const
export type CaptureKind = (typeof CAPTURE_KINDS)[number]

export type Capture = {
  id: string
  text: string
  kind: CaptureKind
  taskId: string | null
  remindAt: Date | null
  remindedAt: Date | null
  doneAt: Date | null
  pinned: boolean
  createdAt: Date
}

const TITLE_MAX = 200

/**
 * Turns captured text into a task: the first line is the title, the rest the
 * notes. A first line that is too long is cut at a word, and the whole text
 * is kept in the notes so nothing is lost.
 */
export function splitCapture(text: string): { title: string; notes: string | null } {
  const lines = text.trim().split(/\r?\n/)
  const first = lines[0].trim()
  const rest = lines.slice(1).join("\n").trim()
  if (first.length <= TITLE_MAX) return { title: first, notes: rest || null }
  const cut = first.slice(0, TITLE_MAX - 1)
  const atWord = cut.slice(0, Math.max(cut.lastIndexOf(" "), TITLE_MAX * 0.6))
  return { title: `${atWord.trimEnd()}…`, notes: text.trim() }
}

export type ReminderPreset = { id: string; label: string; at: Date }

/** Quick reminder times, in your timezone: soon, this evening, tomorrow morning, next week. */
export function reminderPresets(now: Date, tz: string): ReminderPreset[] {
  const day = todayIn(tz, now)
  const minute = minutesOfDay(now, tz)
  const out: ReminderPreset[] = []
  // In an hour, rounded up to the next 5 minutes.
  const inHour = Math.ceil((now.getTime() + 60 * 60_000) / 300_000) * 300_000
  out.push({ id: "hour", label: "In 1 hour", at: new Date(inHour) })
  if (minute < 17 * 60 + 30) out.push({ id: "evening", label: "This evening", at: zonedInstant(day, 18 * 60, tz) })
  out.push({ id: "tomorrow", label: "Tomorrow morning", at: zonedInstant(addDays(day, 1), 9 * 60, tz) })
  // Next Monday (a week from today when today is Monday).
  const toMonday = ((8 - dayOfWeek(day)) % 7) || 7
  out.push({ id: "week", label: "Next week", at: zonedInstant(addDays(day, toMonday), 9 * 60, tz) })
  return out
}

/** "Today 18:00", "Tomorrow 09:00", "Mon 30 Nov, 09:00". */
export function describeReminder(at: Date, now: Date, tz: string): string {
  const day = todayIn(tz, now)
  const date = todayIn(tz, at)
  const time = formatClock(minutesOfDay(at, tz))
  if (date === day) return `Today ${time}`
  if (date === addDays(day, 1)) return `Tomorrow ${time}`
  if (date === addDays(day, -1)) return `Yesterday ${time}`
  return `${formatDateLabel(date)}, ${time}`
}

export type ReminderStatus = "due" | "today" | "later"

/** Due once its time has passed; otherwise today or later. */
export function reminderStatus(at: Date, now: Date, tz: string): ReminderStatus {
  if (at <= now) return "due"
  return todayIn(tz, at) === todayIn(tz, now) ? "today" : "later"
}

/**
 * Reminders the app should show now: due, not finished and not shown yet.
 * Already-shown ones stay listed in the app but don't pop up again.
 */
export function remindersToShow<T extends Pick<Capture, "remindAt" | "remindedAt" | "doneAt">>(items: T[], now: Date): T[] {
  return items.filter((c) => c.remindAt && c.remindAt <= now && !c.doneAt && (!c.remindedAt || c.remindedAt < c.remindAt))
}

/** "just now", "12m ago", "3h ago", "2d ago": how long something has waited. */
export function ago(then: Date, now: Date): string {
  const minutes = Math.max(0, Math.round((now.getTime() - then.getTime()) / 60_000))
  if (minutes < 1) return "just now"
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.round(hours / 24)}d ago`
}
