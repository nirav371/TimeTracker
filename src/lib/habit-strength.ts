import { habitSince } from "./streaks"
import { addDays, dayOfWeek } from "./time"
import type { Habit, HabitLog } from "./types"

// Habit strength: how automatic a habit is likely becoming, from your
// check-ins. Modelled on Lally et al. (2010): automaticity rises along a curve
// that flattens out, reaching 95% of its plateau after a median of 66 days of
// repetition, and one missed day doesn't materially set it back. It's an
// estimate, not a measurement: how automatic it feels is the real test.

/** Median days of daily repetition to reach 95% of the plateau (Lally 2010). */
export const DAYS_TO_AUTOMATIC = 66
/** Strength gained per done day, so that 66 done days in a row reach 95%. */
export const GAIN = 1 - Math.pow(0.05, 1 / DAYS_TO_AUTOMATIC)
/**
 * What a miss costs, by how many in a row: the first barely matters, a
 * second in a row costs more ("never miss twice"), and so on.
 */
export const MISS_COST = [0.01, 0.06, 0.1] as const
/** Strength at which a habit counts as automatic. */
export const AUTOMATIC = 0.95

export type StrengthStage = "starting" | "building" | "easier" | "nearly" | "automatic"

export const STAGE_LABEL: Record<StrengthStage, string> = {
  starting: "Just starting",
  building: "Building",
  easier: "Getting easier",
  nearly: "Nearly automatic",
  automatic: "Automatic",
}

export type StrengthInput = {
  daysOfWeek: number[]
  targetPerDay: number
  /** date → count logged that day */
  counts: Map<string, number>
  /** Rest days: scheduled days that don't count either way. */
  rest: Set<string>
  /** First day the habit counts from. */
  since: string
  today: string
}

export type Strength = {
  /** 0 to 1. */
  value: number
  stage: StrengthStage
  /** Done days still needed to reach automatic at this pace (0 once there). */
  daysToGo: number
  /** Misses in a row up to yesterday. */
  missedInARow: number
}

export function stageOf(value: number): StrengthStage {
  if (value >= AUTOMATIC) return "automatic"
  if (value >= 0.8) return "nearly"
  if (value >= 0.5) return "easier"
  if (value >= 0.25) return "building"
  return "starting"
}

/** Done days needed to get from `value` to automatic. */
export function daysToAutomatic(value: number): number {
  if (value >= AUTOMATIC) return 0
  return Math.ceil(Math.log((1 - AUTOMATIC) / (1 - value)) / Math.log(1 - GAIN))
}

/**
 * Walks every scheduled day from `since` to today. A done day adds strength
 * (a partly done one, half as much), a missed one costs a little more for each
 * miss in a row. Unscheduled days and rest days are skipped, and today only
 * counts once it's done.
 */
export function habitStrength({ daysOfWeek, targetPerDay, counts, rest, since, today }: StrengthInput): Strength {
  const scheduled = new Set(daysOfWeek)
  let value = 0
  let misses = 0
  if (scheduled.size > 0 && since <= today) {
    for (let d = since; d <= today; d = addDays(d, 1)) {
      if (!scheduled.has(dayOfWeek(d)) || rest.has(d)) continue
      const count = counts.get(d) ?? 0
      if (count >= targetPerDay) {
        value += (1 - value) * GAIN
        misses = 0
      } else if (count > 0) {
        // A partial day (the tiny version, say) still keeps the cue alive.
        value += (1 - value) * (GAIN / 2)
        misses = 0
      } else if (d !== today) {
        value *= 1 - MISS_COST[Math.min(misses, MISS_COST.length - 1)]
        misses += 1
      }
    }
  }
  return { value, stage: stageOf(value), daysToGo: daysToAutomatic(value), missedInARow: misses }
}

/** A habit's strength from its whole log (every habit's logs may be passed in). */
export function strengthFromLogs(habit: Pick<Habit, "id" | "daysOfWeek" | "targetPerDay" | "createdAt">, logs: HabitLog[], tz: string, today: string): Strength {
  const own = logs.filter((l) => l.habitId === habit.id)
  const counts = new Map(own.map((l) => [l.date, l.count]))
  const rest = new Set(own.filter((l) => l.excused).map((l) => l.date))
  return habitStrength({ daysOfWeek: habit.daysOfWeek, targetPerDay: habit.targetPerDay, counts, rest, since: habitSince(habit.createdAt, counts, tz), today })
}
