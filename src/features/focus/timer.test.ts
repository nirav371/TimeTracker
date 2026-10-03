import { describe, expect, it } from "vitest"
import { finish, formatCountdown, initialTimer, pause, remaining, start, type Durations } from "./timer"

const d: Durations = { focus: 25, short: 5, long: 15 }
const MIN = 60_000

describe("focus timer", () => {
  it("counts down and pauses without losing time", () => {
    let s = start(initialTimer, d, 0)
    expect(remaining(s, d, 10 * MIN)).toBe(15 * MIN)
    s = pause(s, 10 * MIN)
    expect(remaining(s, d, 99 * MIN)).toBe(15 * MIN) // frozen while paused
    s = start(s, d, 20 * MIN)
    expect(s.endsAt).toBe(35 * MIN)
  })

  it("records only focused time, excluding pauses", () => {
    let s = start(initialTimer, d, 0)
    s = pause(s, 10 * MIN)
    s = start(s, d, 30 * MIN) // 20 minute pause
    const { session, next } = finish(s, d, 45 * MIN, true)
    expect(session).toMatchObject({ plannedMinutes: 25, completed: true })
    expect(session!.endedAt.getTime() - session!.startedAt.getTime()).toBe(25 * MIN)
    expect(next).toMatchObject({ mode: "short", status: "idle", cycle: 1 })
  })

  it("caps a session that finished while the tab was closed at its scheduled end", () => {
    const s = start(initialTimer, d, 0)
    const { session } = finish(s, d, 3 * 60 * MIN, true)
    expect(session!.endedAt.getTime()).toBe(25 * MIN)
  })

  it("saves an early finish as incomplete and skips sessions under a minute", () => {
    const s = start(initialTimer, d, 0)
    expect(finish(s, d, 12 * MIN, false).session).toMatchObject({ completed: false })
    expect(finish(s, d, 30_000, false).session).toBeNull()
  })

  it("does not advance the cycle for an early finish", () => {
    const s = start(initialTimer, d, 0)
    expect(finish(s, d, 12 * MIN, false).next).toMatchObject({ mode: "short", cycle: 0 })
  })

  it("takes a long break every fourth focus session and resets after it", () => {
    let s = { ...initialTimer, cycle: 3 }
    s = start(s, d, 0)
    const { next } = finish(s, d, 25 * MIN, true)
    expect(next).toMatchObject({ mode: "long", cycle: 4 })
    const afterLong = finish(start(next, d, 0), d, 15 * MIN, true).next
    expect(afterLong).toMatchObject({ mode: "focus", cycle: 0 })
  })

  it("never saves break time", () => {
    const s = start({ ...initialTimer, mode: "short" }, d, 0)
    expect(finish(s, d, 5 * MIN, true).session).toBeNull()
  })

  it("formats the countdown", () => {
    expect(formatCountdown(25 * MIN)).toBe("25:00")
    expect(formatCountdown(61_500)).toBe("01:02")
  })
})
