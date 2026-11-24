import { describe, expect, it } from "vitest"
import { AUTOMATIC, daysToAutomatic, habitStrength, stageOf, type StrengthInput } from "./habit-strength"
import { habitStreaks } from "./streaks"
import { addDays, datesInRange } from "./time"

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6]
const since = "2026-01-01"

/** A habit done on every day in `done`, checked as of `today`. */
function input(today: string, done: string[], p: Partial<StrengthInput> = {}): StrengthInput {
  return { daysOfWeek: EVERY_DAY, targetPerDay: 1, counts: new Map(done.map((d) => [d, 1])), rest: new Set(), since, today, ...p }
}
const days = (from: string, n: number) => datesInRange(from, addDays(from, n - 1))

describe("habit strength", () => {
  it("reaches automatic after 66 done days in a row, not before", () => {
    const d66 = addDays(since, 65)
    expect(habitStrength(input(d66, days(since, 66))).value).toBeGreaterThanOrEqual(AUTOMATIC - 1e-9)
    expect(habitStrength(input(addDays(since, 64), days(since, 65))).value).toBeLessThan(AUTOMATIC)
    expect(habitStrength(input(d66, days(since, 66))).stage).toBe("automatic")
  })

  it("barely notices one miss, but a second in a row costs more", () => {
    const thirty = days(since, 30)
    const today = addDays(since, 32)
    const clean = habitStrength(input(addDays(since, 29), thirty)).value
    const oneMiss = habitStrength(input(addDays(since, 30), thirty)) // day 31 missed, as of day 31... not yet counted
    const twoMisses = habitStrength(input(today, thirty)) // days 31 and 32 missed
    expect(oneMiss.value).toBe(clean) // today unfinished never counts
    const afterOne = habitStrength(input(addDays(since, 31), thirty)) // day 31 missed, today day 32 open
    expect(afterOne.value).toBeCloseTo(clean * 0.99, 10)
    expect(twoMisses.value).toBeCloseTo(clean * 0.99 * 0.94, 10)
    expect(twoMisses.missedInARow).toBe(2)
  })

  it("skips rest days and unscheduled days entirely", () => {
    const today = addDays(since, 10)
    const done = days(since, 10).filter((_, i) => i !== 4)
    const rested = habitStrength(input(today, done, { rest: new Set([addDays(since, 4)]) }))
    const straight = habitStrength(input(addDays(since, 9), days(since, 9)))
    expect(rested.value).toBeCloseTo(straight.value, 10)
    expect(rested.missedInARow).toBe(0)
    // Weekdays only: weekends never count.
    const weekdays = habitStrength(input("2026-01-11", ["2026-01-05", "2026-01-06", "2026-01-07", "2026-01-08", "2026-01-09"], { daysOfWeek: [1, 2, 3, 4, 5], since: "2026-01-05" }))
    expect(weekdays.missedInARow).toBe(0)
  })

  it("gives a partial day half the gain, and keeps the run alive", () => {
    const full = habitStrength(input(since, [since])).value
    const half = habitStrength({ ...input(since, []), targetPerDay: 8, counts: new Map([[since, 3]]) }).value
    expect(half).toBeCloseTo(full / 2, 10)
  })

  it("names stages and counts the days still to go", () => {
    expect([0.1, 0.3, 0.6, 0.9, 0.97].map(stageOf)).toEqual(["starting", "building", "easier", "nearly", "automatic"])
    expect(daysToAutomatic(0)).toBe(66)
    expect(daysToAutomatic(0.96)).toBe(0)
  })
})

describe("streaks", () => {
  it("are not broken by a rest day", () => {
    const counts = new Map([["2026-01-01", 1], ["2026-01-03", 1]])
    const rest = new Set(["2026-01-02"])
    expect(habitStreaks({ daysOfWeek: EVERY_DAY, targetPerDay: 1, counts, since, today: "2026-01-03", rest }).current).toBe(2)
    expect(habitStreaks({ daysOfWeek: EVERY_DAY, targetPerDay: 1, counts, since, today: "2026-01-03" }).current).toBe(1)
  })
})
