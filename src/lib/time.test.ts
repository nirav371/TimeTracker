import { describe, expect, it } from "vitest"
import {
  addDays,
  dateKey,
  dayOfWeek,
  endOfMonth,
  formatDuration,
  isValidTimeZone,
  minutesOfDay,
  rangeBounds,
  splitByDay,
  startOfWeek,
  zonedInstant,
} from "./time"

const IST = "Asia/Kolkata"

describe("date strings", () => {
  it("adds days across month and year ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01")
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28")
  })

  it("finds weekdays and week starts", () => {
    expect(dayOfWeek("2026-10-03")).toBe(6) // Saturday
    expect(startOfWeek("2026-10-03", 1)).toBe("2026-09-28") // Monday start
    expect(startOfWeek("2026-10-03", 0)).toBe("2026-09-27") // Sunday start
    expect(startOfWeek("2026-09-28", 1)).toBe("2026-09-28")
  })

  it("finds month ends", () => {
    expect(endOfMonth("2028-02-10")).toBe("2028-02-29")
    expect(endOfMonth("2026-10-03")).toBe("2026-10-31")
  })
})

describe("timezone day math", () => {
  it("builds instants in the configured zone, not the machine zone", () => {
    expect(zonedInstant("2026-10-03", 9 * 60 + 30, IST).toISOString()).toBe("2026-10-03T04:00:00.000Z")
    expect(zonedInstant("2026-10-03", 24 * 60, IST).toISOString()).toBe("2026-10-03T18:30:00.000Z")
  })

  it("maps instants back to the zone's calendar day", () => {
    const lateUtc = new Date("2026-10-03T20:00:00Z") // 01:30 on the 4th in IST
    expect(dateKey(lateUtc, IST)).toBe("2026-10-04")
    expect(minutesOfDay(lateUtc, IST)).toBe(90)
  })

  it("bounds an inclusive date range", () => {
    const { start, end } = rangeBounds("2026-10-01", "2026-10-03", IST)
    expect(start.toISOString()).toBe("2026-09-30T18:30:00.000Z")
    expect(end.toISOString()).toBe("2026-10-03T18:30:00.000Z")
  })

  it("splits a block that crosses midnight", () => {
    const start = zonedInstant("2026-10-03", 23 * 60, IST)
    const end = zonedInstant("2026-10-04", 30, IST)
    expect(splitByDay(start, end, IST)).toEqual([
      { date: "2026-10-03", minutes: 60 },
      { date: "2026-10-04", minutes: 30 },
    ])
  })

  it("handles a DST transition day in a zone that has one", () => {
    const ny = "America/New_York"
    const { start, end } = rangeBounds("2026-11-01", "2026-11-01", ny) // clocks fall back
    expect((end.getTime() - start.getTime()) / 3_600_000).toBe(25)
  })
})

describe("isValidTimeZone", () => {
  it("accepts modern aliases that ICU does not list", () => {
    expect(isValidTimeZone("Asia/Kolkata")).toBe(true)
    expect(isValidTimeZone("Mars/Olympus")).toBe(false)
  })
})

describe("formatDuration", () => {
  it("formats minutes and hours", () => {
    expect(formatDuration(45)).toBe("45m")
    expect(formatDuration(120)).toBe("2h")
    expect(formatDuration(135)).toBe("2h 15m")
  })
})
