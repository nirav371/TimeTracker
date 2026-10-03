import { describe, expect, it } from "vitest"
import { habitStreaks } from "./streaks"

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6]
const WEEKDAYS = [1, 2, 3, 4, 5]

function counts(...dates: string[]) {
  return new Map(dates.map((d) => [d, 1]))
}

describe("habitStreaks", () => {
  it("counts consecutive met days ending today", () => {
    const r = habitStreaks({
      daysOfWeek: EVERY_DAY,
      targetPerDay: 1,
      counts: counts("2026-10-01", "2026-10-02", "2026-10-03"),
      since: "2026-09-01",
      today: "2026-10-03",
    })
    expect(r).toEqual({ current: 3, best: 3 })
  })

  it("does not reset the current streak just because today is not logged yet", () => {
    const r = habitStreaks({
      daysOfWeek: EVERY_DAY,
      targetPerDay: 1,
      counts: counts("2026-10-01", "2026-10-02"),
      since: "2026-09-01",
      today: "2026-10-03",
    })
    expect(r.current).toBe(2)
  })

  it("breaks on a missed past day", () => {
    const r = habitStreaks({
      daysOfWeek: EVERY_DAY,
      targetPerDay: 1,
      counts: counts("2026-09-28", "2026-09-29", "2026-09-30", "2026-10-02"),
      since: "2026-09-01",
      today: "2026-10-03",
    })
    expect(r).toEqual({ current: 1, best: 3 })
  })

  it("skips unscheduled days instead of breaking on them", () => {
    // Fri 2 Oct, (Sat 3, Sun 4 unscheduled), Mon 5 Oct
    const r = habitStreaks({
      daysOfWeek: WEEKDAYS,
      targetPerDay: 1,
      counts: counts("2026-10-01", "2026-10-02", "2026-10-05"),
      since: "2026-10-01",
      today: "2026-10-05",
    })
    expect(r).toEqual({ current: 3, best: 3 })
  })

  it("requires the daily target, not just any log", () => {
    const r = habitStreaks({
      daysOfWeek: EVERY_DAY,
      targetPerDay: 8,
      counts: new Map([
        ["2026-10-02", 8],
        ["2026-10-03", 5],
      ]),
      since: "2026-10-01",
      today: "2026-10-03",
    })
    expect(r).toEqual({ current: 1, best: 1 })
  })

  it("returns zeros for a habit with no scheduled days", () => {
    expect(
      habitStreaks({ daysOfWeek: [], targetPerDay: 1, counts: counts("2026-10-03"), since: "2026-10-01", today: "2026-10-03" }),
    ).toEqual({ current: 0, best: 0 })
  })
})
