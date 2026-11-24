import { describe, expect, it } from "vitest"
import { bestHours, deepWork, wantsABreak, type FocusSample } from "./wellbeing"
import { zonedInstant } from "./time"

const tz = "Asia/Kolkata"
const at = (day: number, hh: number, mm = 0) => zonedInstant(`2026-11-${String(day).padStart(2, "0")}`, hh * 60 + mm, tz)
const session = (day: number, hh: number, minutes: number, quality: number | null = 2): FocusSample => ({ startedAt: at(day, hh), endedAt: new Date(at(day, hh).getTime() + minutes * 60_000), quality })

describe("deep work", () => {
  it("measures the day against about four hours", () => {
    expect(deepWork(60)).toMatchObject({ pct: 25, level: "room" })
    expect(deepWork(150)).toMatchObject({ level: "good" })
    expect(deepWork(300)).toMatchObject({ pct: 100, level: "full" })
  })
})

describe("best hours", () => {
  it("needs enough sessions before naming a window", () => {
    expect(bestHours([session(1, 9, 50)], [], tz, 6, 22).best).toBeNull()
  })

  it("finds the two hours where focus goes best, weighting how deep it felt", () => {
    const sessions = [
      ...[1, 2, 3, 4].map((d) => session(d, 9, 50, 3)), // deep mornings
      ...[1, 2, 3].map((d) => session(d, 15, 50, 1)), // scattered afternoons
    ]
    const r = bestHours(sessions, [{ at: at(1, 9, 30), energy: 3 }, { at: at(2, 9, 10), energy: 2 }], tz, 6, 22)
    expect(r.best).toEqual({ start: 9, end: 11 })
    expect(r.hours.find((h) => h.hour === 9)).toMatchObject({ minutes: 200, energy: 2.5 })
    expect(r.hours.find((h) => h.hour === 15)!.score).toBe(75)
  })

  it("splits a session across the hours it spans", () => {
    const r = bestHours([session(1, 9, 90)], [], tz, 6, 22)
    expect(r.hours.find((h) => h.hour === 9)!.minutes).toBe(60)
    expect(r.hours.find((h) => h.hour === 10)!.minutes).toBe(30)
  })
})

it("offers a break for tense, tired or low", () => {
  expect(["calm", "tense", "tired", "low", "focused"].map((f) => wantsABreak(f as never))).toEqual([false, true, true, true, false])
})
