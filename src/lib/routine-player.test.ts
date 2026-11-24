import { describe, expect, it } from "vitest"
import { back, begin, dayPart, finishStep, formatCountdown, initialPlayer, pause, remainingMs, resume, skip, summary, tick, type PlayerStep } from "./routine-player"

const steps: PlayerStep[] = [
  { id: "a", title: "Water", seconds: 60, habitId: "h1" },
  { id: "b", title: "Stretch", seconds: 120, habitId: null },
  { id: "c", title: "Plan", seconds: 30, habitId: null },
]

describe("routine player", () => {
  it("counts each step down and moves on by itself", () => {
    let s = begin(initialPlayer(steps), steps, 0)
    expect(s).toMatchObject({ status: "running", index: 0, endsAt: 60_000, startedAt: 0 })
    expect(tick(s, steps, 59_999).completed).toBeNull()
    const t = tick(s, steps, 60_000)
    expect(t.completed).toBe(0)
    s = t.state
    expect(s).toMatchObject({ index: 1, endsAt: 180_000 })
    expect(s.results).toEqual(["done", null, null])
  })

  it("pauses and resumes with the time left", () => {
    let s = begin(initialPlayer(steps), steps, 0)
    s = pause(s, 20_000)
    expect(remainingMs(s, 99_000)).toBe(40_000)
    s = resume(s, 100_000)
    expect(s.endsAt).toBe(140_000)
  })

  it("skips, finishes early and goes back", () => {
    let s = begin(initialPlayer(steps), steps, 0)
    s = skip(s, steps, 5_000)
    expect(s.results).toEqual(["skipped", null, null])
    s = back(s, steps, 6_000)
    expect(s).toMatchObject({ index: 0, endsAt: 66_000 })
    expect(s.results).toEqual([null, null, null])
    s = finishStep(s, steps, 10_000)
    expect(s.results[0]).toBe("done")
    // A paused player moves to the next step but stays paused.
    s = finishStep(pause(s, 11_000), steps, 12_000)
    expect(s).toMatchObject({ status: "paused", index: 2, remainingMs: 30_000 })
  })

  it("finishes after the last step and sums up", () => {
    let s = begin(initialPlayer(steps), steps, 0)
    s = finishStep(s, steps, 1)
    s = skip(s, steps, 2)
    s = tick(s, steps, 2 + 30_000).state
    expect(s).toMatchObject({ status: "finished", finishedAt: 30_002 })
    expect(summary(s)).toEqual({ done: 2, skipped: 1 })
  })

  it("formats the countdown and names the part of the day", () => {
    expect(formatCountdown(65_000)).toBe("1:05")
    expect(formatCountdown(400)).toBe("0:01")
    expect([6 * 60, 13 * 60, 19 * 60].map(dayPart)).toEqual(["morning", "afternoon", "evening"])
  })
})
