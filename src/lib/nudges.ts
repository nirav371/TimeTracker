import type { StrengthStage } from "./habit-strength"
import { isScheduled } from "./streaks"
import { formatClock, formatDuration, parseClock, zonedInstant } from "./time"

// Real reminders (Subplan 10) as pure rules: what the app would send today,
// and what to send at a given moment. The dispatcher and the Today widget
// both use them, so the widget shows exactly what will happen.
//
// - A routine is one nudge, at its start time (not one per habit inside it).
// - A habit with a time is nudged at that time while it's new. As it gets
//   easier the nudge steps back into a digest, and once it's nearly
//   automatic it stops (Stawarz 2015, Renfree 2016).
// - Whatever is still open gathers into a few digests a day (Fitz 2019).
// - Everything the app decides to send counts toward a daily limit you set.
//   Reminders you set yourself always arrive and never count.

export type NudgeKind = "routine" | "habit" | "digest" | "reminder" | "test"

/** How many nudges a day, and when the "still open" digests come ("HH:MM"). */
export type NudgePrefs = { budget: number; digests: string[] }
export const DEFAULT_NUDGE_PREFS: NudgePrefs = { budget: 4, digests: ["12:30", "18:00"] }
export const BUDGET_CHOICES = [1, 2, 3, 4, 5, 6, 8, 10] as const
export const MAX_DIGESTS = 3
/** A nudge still goes out this long after its time (the dispatcher runs every few minutes). */
export const SEND_WINDOW_MIN = 30

export type NudgeRoutine = {
  id: string
  name: string
  /** "HH:MM" or "HH:MM:SS". */
  start: string
  daysOfWeek: number[]
  remind: boolean
  steps: number
  minutes: number
  /** Habits ticked off by its steps: the routine's nudge covers them. */
  habitIds: string[]
  /** Already played today. */
  played: boolean
}

export type NudgeHabit = {
  id: string
  name: string
  /** The moment after "After I…", in your words: "pour my morning coffee". */
  cue: string | null
  /** Stacked: the name of the habit this one follows. */
  anchor: string | null
  cueTime: string | null
  daysOfWeek: number[]
  done: boolean
  rest: boolean
  tinyVersion: string | null
  /** Null while habit strength isn't known. */
  stage: StrengthStage | null
}

export type NudgeReminder = { id: string; text: string; remindAt: Date }

export type NudgeInput = {
  date: string
  tz: string
  prefs: NudgePrefs
  /** Reminders that fade is on. */
  fading: boolean
  /** The routine player is on: a routine's nudge opens it. */
  player: boolean
  routines: NudgeRoutine[]
  habits: NudgeHabit[]
  reminders: NudgeReminder[]
  top3Left: number
  inbox: number
}

export type Nudge = {
  /** Stable per thing and day, so nothing is ever sent twice. */
  key: string
  kind: NudgeKind
  at: Date
  title: string
  body: string
  /** A page in the app to open when it's tapped. */
  url: string
  /** Counts toward the daily limit (everything except reminders you set). */
  counted: boolean
}

/** Why a habit gets no nudge of its own today. */
export type QuietHabit = { name: string; why: "routine" | "strong" }

export type DayPlan = { nudges: Nudge[]; quiet: QuietHabit[] }

export type HabitNudge = "on-time" | "digest" | "routine" | "none"

/** How a habit is nudged today. */
export function habitNudge(h: Pick<NudgeHabit, "cueTime" | "stage">, fading: boolean, inRoutine: boolean): HabitNudge {
  if (inRoutine) return "routine"
  if (fading && (h.stage === "nearly" || h.stage === "automatic")) return "none"
  if (!h.cueTime) return "digest"
  if (fading && h.stage === "easier") return "digest"
  return "on-time"
}

// "I pour my coffee" keeps its capital I; "Pour my coffee" reads on as "pour my coffee".
const lowerFirst = (s: string) => (/^I\b/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1))
const trimDot = (s: string) => s.trim().replace(/[.!]+$/, "")

/** The habit's when-then plan in the dialog's words, then its tiny version. */
function habitBody(h: NudgeHabit): string {
  const cue = h.anchor ? `After ${h.anchor.toLowerCase()}.` : h.cue ? `After I ${trimDot(h.cue).replace(/^i /i, "")}.` : null
  const tiny = h.tinyVersion ? `On a busy day: ${lowerFirst(trimDot(h.tinyVersion))}.` : null
  return [cue, tiny].filter(Boolean).join(" ") || "A good moment for it."
}

function listNames(names: string[], max = 3): string {
  return names.length <= max ? names.join(", ") : `${names.slice(0, max).join(", ")} and ${names.length - max} more`
}

/** Everything the app would send on `date`, in time order, plus the habits left quiet. */
export function planDay(input: NudgeInput): DayPlan {
  const { date, tz } = input
  const at = (clock: string) => zonedInstant(date, parseClock(clock), tz)
  const nudges: Nudge[] = []
  const quiet: QuietHabit[] = []

  const routines = input.routines.filter((r) => r.remind && r.steps > 0 && isScheduled(r.daysOfWeek, date))
  const covered = new Set(routines.flatMap((r) => r.habitIds))
  for (const r of routines) {
    if (r.played) continue
    nudges.push({
      key: `routine:${r.id}:${date}`,
      kind: "routine",
      at: at(r.start),
      title: r.name,
      body: `${r.steps} ${r.steps === 1 ? "step" : "steps"}, about ${formatDuration(r.minutes)}. Start when you're ready.`,
      url: input.player ? `/routines/${r.id}/play` : "/routines",
      counted: true,
    })
  }

  const habits = input.habits.filter((h) => !h.rest && isScheduled(h.daysOfWeek, date)).map((h) => ({ h, mode: habitNudge(h, input.fading, covered.has(h.id)) }))
  for (const { h, mode } of habits) {
    if (mode === "routine") quiet.push({ name: h.name, why: "routine" })
    if (mode === "none") quiet.push({ name: h.name, why: "strong" })
    if (mode !== "on-time" || h.done) continue
    nudges.push({ key: `habit:${h.id}:${date}`, kind: "habit", at: at(h.cueTime!), title: h.name, body: habitBody(h), url: "/habits", counted: true })
  }

  const digests = [...new Set(input.prefs.digests)].sort().slice(0, MAX_DIGESTS)
  for (const time of digests) {
    const minute = parseClock(time)
    const open = habits.filter(({ h, mode }) => !h.done && (mode === "on-time" || mode === "digest") && (!h.cueTime || parseClock(h.cueTime) <= minute)).map(({ h }) => h.name)
    const parts = [
      open.length ? listNames(open) : null,
      input.top3Left > 0 ? `Top 3: ${input.top3Left} left` : null,
      input.inbox > 0 ? `${input.inbox} in your inbox` : null,
    ].filter((p): p is string => p !== null)
    if (!parts.length) continue
    nudges.push({ key: `digest:${date}:${formatClock(minute)}`, kind: "digest", at: at(time), title: "Still open today", body: parts.join(" · "), url: "/today", counted: true })
  }

  for (const r of input.reminders) {
    nudges.push({ key: `reminder:${r.id}:${r.remindAt.getTime()}`, kind: "reminder", at: r.remindAt, title: r.text, body: "Reminder", url: "/inbox", counted: false })
  }

  return { nudges: nudges.sort((a, b) => a.at.getTime() - b.at.getTime()), quiet }
}

/** One notification as sent: it may carry several nudges. */
export type Outgoing = { keys: string[]; kind: NudgeKind; title: string; body: string; url: string; counted: boolean; tag: string }

const PRIORITY: Record<NudgeKind, number> = { reminder: 0, routine: 1, habit: 2, digest: 3, test: 4 }

/** Several nudges due at once become one notification, led by the most specific. */
export function mergeNudges(nudges: Nudge[]): Outgoing {
  const [lead, ...rest] = [...nudges].sort((a, b) => PRIORITY[a.kind] - PRIORITY[b.kind] || a.at.getTime() - b.at.getTime())
  return {
    keys: [lead, ...rest].map((n) => n.key),
    kind: lead.kind,
    title: lead.title,
    body: rest.length ? `${lead.body} Also: ${listNames(rest.map((n) => n.title))}.` : lead.body,
    url: lead.url,
    counted: [lead, ...rest].some((n) => n.counted),
    tag: lead.key,
  }
}

/**
 * What to send at `now`: nudges whose time has come (within the send
 * window) and that weren't sent or held before. Reminders you set go out one
 * by one; the app's own nudges share one notification while today's limit
 * allows, and are held back once it's reached.
 */
export function dueNow(nudges: Nudge[], now: Date, done: ReadonlySet<string>, usedToday: number, budget: number): { send: Outgoing[]; held: Nudge[] } {
  const due = nudges.filter((n) => n.at <= now && now.getTime() - n.at.getTime() < SEND_WINDOW_MIN * 60_000 && !done.has(n.key))
  const send = due.filter((n) => !n.counted).map((n) => mergeNudges([n]))
  const counted = due.filter((n) => n.counted)
  if (!counted.length) return { send, held: [] }
  if (usedToday >= budget) return { send, held: counted }
  return { send: [...send, mergeNudges(counted)], held: [] }
}

export type NudgeStatus = "sent" | "held" | "failed" | "coming" | "missed"

/** Where a planned nudge stands, given what was logged for it. */
export function nudgeStatus(n: Nudge, now: Date, logged: ReadonlyMap<string, "sent" | "held" | "failed">): NudgeStatus {
  const status = logged.get(n.key)
  if (status) return status
  if (n.at > now) return "coming"
  return now.getTime() - n.at.getTime() < SEND_WINDOW_MIN * 60_000 ? "coming" : "missed"
}

/** "Chrome on Windows" style name for a device, so you can tell them apart. */
export function deviceLabel(userAgent: string): string {
  const ua = userAgent
  const browser = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Browser"
  const os = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS X|Macintosh/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : null
  return os ? `${browser} on ${os}` : browser
}
