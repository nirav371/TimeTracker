import { addDays, dateKey, dayOfWeek } from "./time"

export type StreakInput = {
  daysOfWeek: number[]
  targetPerDay: number
  /** date → count logged that day */
  counts: Map<string, number>
  /** first calendar day the habit existed */
  since: string
  today: string
  /** Rest days: scheduled days that never break a streak. */
  rest?: Set<string>
}

export type Streaks = { current: number; best: number }

/**
 * Streaks count consecutive *scheduled* days on which the target was met.
 * Unscheduled days and rest days never break a streak. Today only adds to the current
 * streak once it is met — an unfinished today does not reset it to zero.
 */
export function habitStreaks({ daysOfWeek, targetPerDay, counts, since, today, rest = new Set() }: StreakInput): Streaks {
  const scheduled = new Set(daysOfWeek)
  if (scheduled.size === 0 || since > today) return { current: 0, best: 0 }

  const met = (date: string) => (counts.get(date) ?? 0) >= targetPerDay

  let best = 0
  let run = 0
  for (let d = since; d <= today; d = addDays(d, 1)) {
    if (!scheduled.has(dayOfWeek(d)) || rest.has(d)) continue
    if (met(d)) {
      run += 1
      best = Math.max(best, run)
    } else if (d !== today) {
      run = 0
    }
  }

  let current = 0
  for (let d = today; d >= since; d = addDays(d, -1)) {
    if (!scheduled.has(dayOfWeek(d)) || rest.has(d)) continue
    if (met(d)) current += 1
    else if (d !== today) break
  }

  return { current, best }
}

export function isScheduled(daysOfWeek: number[], date: string): boolean {
  return daysOfWeek.includes(dayOfWeek(date))
}

/** First day a habit counts from: its creation day, or an earlier back-filled log. */
export function habitSince(createdAt: Date, counts: Map<string, number>, tz: string): string {
  const created = dateKey(createdAt, tz)
  let since = created
  for (const d of counts.keys()) if (d < since) since = d
  return since
}
