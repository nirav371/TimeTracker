import { describe, expect, it } from "vitest"
import { mergeIntervals, subtractIntervals } from "./intervals"
import { coveredIntervals, dayLog, dayWindow, findGaps, formatElapsed, untrackedMinutes } from "./timelog"
import { formatMoney, workMinutes, workValue } from "./money"
import { zonedInstant } from "./time"
import type { FocusSession, TimeBlock, TimeEntry } from "./types"

const tz = "Asia/Kolkata"
const at = (hh: number, mm = 0, date = "2026-11-24") => zonedInstant(date, hh * 60 + mm, tz)
const hours = { dayStartHour: 8, dayEndHour: 20 }

let seq = 0
const block = (p: Partial<TimeBlock> & Pick<TimeBlock, "startsAt" | "endsAt">): TimeBlock => ({
  id: `b${++seq}`,
  title: "Block",
  categoryId: null,
  taskId: null,
  routineId: null,
  status: "planned",
  actualMinutes: null,
  notes: null,
  ...p,
})
const focus = (p: Pick<FocusSession, "startedAt" | "endedAt">): FocusSession => ({ id: `f${++seq}`, taskId: null, categoryId: null, plannedMinutes: 25, kind: "focus", completed: true, ...p })
const entry = (p: Partial<TimeEntry> & Pick<TimeEntry, "startedAt" | "endedAt">): TimeEntry => ({ id: `e${++seq}`, title: "Entry", categoryId: null, taskId: null, note: null, source: "timer", ...p })

describe("intervals", () => {
  it("merges overlapping and touching intervals", () => {
    expect(mergeIntervals([{ start: 5, end: 8 }, { start: 0, end: 3 }, { start: 3, end: 6 }])).toEqual([{ start: 0, end: 8 }])
  })
  it("subtracts covered parts, leaving the holes", () => {
    expect(subtractIntervals({ start: 0, end: 10 }, [{ start: 2, end: 4 }, { start: 6, end: 12 }])).toEqual([
      { start: 0, end: 2 },
      { start: 4, end: 6 },
    ])
  })
})

describe("dayWindow", () => {
  it("runs from day start to now on the current day", () => {
    expect(dayWindow("2026-11-24", tz, hours, at(13))).toEqual({ start: at(8), end: at(13) })
  })
  it("runs to day end on a past day, and is empty before the day starts", () => {
    expect(dayWindow("2026-11-23", tz, hours, at(13))).toEqual({ start: at(8, 0, "2026-11-23"), end: at(20, 0, "2026-11-23") })
    expect(dayWindow("2026-11-24", tz, hours, at(7))).toBeNull()
  })
})

describe("gaps", () => {
  const now = at(13)
  const blocks = [
    block({ startsAt: at(8), endsAt: at(9), status: "done" }),
    block({ startsAt: at(9), endsAt: at(10), status: "partial" }), // covers 9:00–9:30
    block({ startsAt: at(11), endsAt: at(12) }), // planned, not marked
  ]
  const covered = coveredIntervals({
    blocks,
    focus: [focus({ startedAt: at(10), endedAt: at(10, 25) })],
    entries: [entry({ startedAt: at(12, 30), endedAt: null })], // running until now
    now,
  })
  const gaps = findGaps(dayWindow("2026-11-24", tz, hours, now), covered, blocks)

  it("finds untracked stretches, ignoring ones under 15 minutes", () => {
    // 9:30–10:00 (30), 10:25–12:30 (125); the running entry covers 12:30–13:00.
    expect(gaps.map((g) => [g.start, g.end])).toEqual([
      [at(9, 30), at(10)],
      [at(10, 25), at(12, 30)],
    ])
    expect(untrackedMinutes(gaps)).toBe(155)
  })

  it("offers the planned block that falls in a gap", () => {
    expect(gaps[1].planned.map((b) => b.startsAt)).toEqual([at(11)])
    expect(gaps[0].planned).toEqual([])
  })

  it("lists the day in time order", () => {
    const log = dayLog({ entries: [entry({ startedAt: at(12, 30), endedAt: null })], blocks, focus: [focus({ startedAt: at(10), endedAt: at(10, 25) })], gaps })
    expect(log.map((i) => i.kind)).toEqual(["block", "block", "gap", "focus", "gap", "entry"])
  })
})

describe("value of time", () => {
  it("counts work categories only", () => {
    const cats = [
      { id: "w", kind: "work" as const },
      { id: "r", kind: "life" as const },
    ]
    expect(workMinutes([{ id: "w", tracked: 150 }, { id: "r", tracked: 90 }, { id: "none", tracked: 30 }], cats)).toBe(150)
    expect(workValue(150, 800)).toBe(2000)
  })
  it("formats money the same everywhere", () => {
    expect(formatMoney(2000, "INR")).toBe("₹2,000")
    expect(formatMoney(12.5, "USD")).toBe("$12.50")
  })
})

it("formats a running timer", () => {
  expect(formatElapsed(65_000)).toBe("1:05")
  expect(formatElapsed(3_909_000)).toBe("1:05:09")
})
