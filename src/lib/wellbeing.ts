import { minutesOfDay } from "./time"

// Focus and rest: check-ins in words, the deep-work meter and your best
// hours. Pure, so the rules are tested without a database.

export const FEELINGS = [
  { id: "calm", label: "Calm", lift: true },
  { id: "content", label: "Content", lift: true },
  { id: "focused", label: "Focused", lift: true },
  { id: "tense", label: "Tense", lift: false },
  { id: "tired", label: "Tired", lift: false },
  { id: "low", label: "Low", lift: false },
] as const
export type Feeling = (typeof FEELINGS)[number]["id"]
export const FEELING_IDS = FEELINGS.map((f) => f.id) as [Feeling, ...Feeling[]]

export const ENERGY_LABEL = { 1: "Low energy", 2: "Steady", 3: "High energy" } as const
export type Energy = keyof typeof ENERGY_LABEL

/** Feelings where a short breathing break may help. */
export const wantsABreak = (feeling: Feeling) => feeling === "tense" || feeling === "tired" || feeling === "low"

export type CheckIn = { id: string; at: Date; feeling: Feeling; energy: Energy | null }

// ── Deep work ──────────────────────────────────────────────────────────────

/**
 * About four hours of deep, deliberate work is what experts sustain in a day
 * (Ericsson et al. 1993). A rule of thumb, not a target: past it, rest pays.
 */
export const DEEP_WORK_DAY = 4 * 60

export type DeepWork = { minutes: number; pct: number; level: "room" | "good" | "full" }

export function deepWork(minutes: number): DeepWork {
  const pct = Math.min(100, Math.round((minutes / DEEP_WORK_DAY) * 100))
  return { minutes, pct, level: minutes >= DEEP_WORK_DAY ? "full" : minutes >= DEEP_WORK_DAY / 2 ? "good" : "room" }
}

export const DEEP_WORK_TEXT: Record<DeepWork["level"], string> = {
  room: "Room for a focused block or two, if today allows.",
  good: "A good day's depth. More is fine; rest counts too.",
  full: "A full day of deep work. From here, rest pays more than pushing.",
}

// ── Your best hours ────────────────────────────────────────────────────────

export type FocusSample = { startedAt: Date; endedAt: Date; quality: number | null }
/** Quality weights: a deep session counts more than a scattered one. Unrated counts as okay. */
const QUALITY_WEIGHT: Record<number, number> = { 1: 0.5, 2: 1, 3: 1.5 }

export type HourStat = { hour: number; minutes: number; score: number; energy: number | null }
export type BestHours = { hours: HourStat[]; best: { start: number; end: number } | null; sessions: number }

/** Sessions needed before naming best hours. */
export const BEST_HOURS_MIN_SESSIONS = 6

/**
 * Focused minutes per hour of the day (weighted by how focused they felt),
 * with average check-in energy, and the two-hour window that scores best.
 */
export function bestHours(sessions: FocusSample[], checkins: Pick<CheckIn, "at" | "energy">[], tz: string, fromHour: number, toHour: number): BestHours {
  const hours: HourStat[] = []
  for (let h = fromHour; h < toHour; h++) hours.push({ hour: h, minutes: 0, score: 0, energy: null })
  const at = (h: number) => hours[h - fromHour]

  for (const s of sessions) {
    const weight = QUALITY_WEIGHT[s.quality ?? 2] ?? 1
    // Walk the session minute by minute in your timezone (sessions are short).
    const total = Math.round((s.endedAt.getTime() - s.startedAt.getTime()) / 60_000)
    const startMinute = minutesOfDay(s.startedAt, tz)
    for (let m = 0; m < total; m++) {
      const hour = Math.floor(((startMinute + m) % 1440) / 60)
      const slot = hour >= fromHour && hour < toHour ? at(hour) : null
      if (!slot) continue
      slot.minutes += 1
      slot.score += weight
    }
  }

  const energy = new Map<number, number[]>()
  for (const c of checkins) {
    if (c.energy === null) continue
    const hour = Math.floor(minutesOfDay(c.at, tz) / 60)
    energy.set(hour, [...(energy.get(hour) ?? []), c.energy])
  }
  for (const slot of hours) {
    const e = energy.get(slot.hour)
    slot.energy = e ? e.reduce((a, b) => a + b, 0) / e.length : null
  }

  let best: BestHours["best"] = null
  if (sessions.length >= BEST_HOURS_MIN_SESSIONS) {
    let top = 0
    let topFirst = 0
    for (let i = 0; i + 1 < hours.length; i++) {
      const window = hours[i].score + hours[i + 1].score
      // On a tie, start the window at the stronger hour (your peak), not before it.
      if (window > top || (window === top && window > 0 && hours[i].score > topFirst)) {
        top = window
        topFirst = hours[i].score
        best = { start: hours[i].hour, end: hours[i].hour + 2 }
      }
    }
  }
  return { hours, best, sessions: sessions.length }
}
