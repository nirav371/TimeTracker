import { describe, expect, it } from "vitest"
import { blockActualMinutes, computeInsights, type InsightsInput } from "./insights"
import { zonedInstant } from "./time"
import type { Category, FocusSession, Habit, TimeBlock, TimeEntry } from "./types"

const tz = "Asia/Kolkata"
const at = (date: string, hh: number, mm = 0) => zonedInstant(date, hh * 60 + mm, tz)

const work: Category = { id: "work", name: "Work", color: "#111", goalMinutesPerWeek: 700, goalType: "at_least", kind: "work", sortOrder: 1, archived: false }
const social: Category = { id: "social", name: "Social media", color: "#222", goalMinutesPerWeek: 70, goalType: "at_most", kind: "life", sortOrder: 2, archived: false }

let seq = 0
function block(p: Partial<TimeBlock> & Pick<TimeBlock, "startsAt" | "endsAt">): TimeBlock {
  return { id: `b${++seq}`, title: "x", categoryId: "work", taskId: null, routineId: null, status: "planned", actualMinutes: null, notes: null, ...p }
}
function focus(p: Partial<FocusSession> & Pick<FocusSession, "startedAt" | "endedAt">): FocusSession {
  return { id: `f${++seq}`, taskId: null, categoryId: "work", plannedMinutes: 25, kind: "focus", completed: true, ...p }
}
function entry(p: Partial<TimeEntry> & Pick<TimeEntry, "startedAt" | "endedAt">): TimeEntry {
  return { id: `e${++seq}`, title: "x", categoryId: "work", taskId: null, note: null, source: "manual", ...p }
}

function input(p: Partial<InsightsInput>): InsightsInput {
  return {
    from: "2026-10-01",
    to: "2026-10-07",
    today: "2026-10-07",
    tz,
    now: at("2026-10-07", 23, 59),
    categories: [work, social],
    blocks: [],
    focus: [],
    tasksDone: [],
    taskBlocks: [],
    taskFocus: [],
    habits: [],
    habitLogs: [],
    ...p,
  }
}

describe("blockActualMinutes", () => {
  const base = { startsAt: at("2026-10-01", 9), endsAt: at("2026-10-01", 10) }
  it("uses the planned length for done blocks without an explicit actual", () => {
    expect(blockActualMinutes({ ...base, status: "done", actualMinutes: null })).toBe(60)
    expect(blockActualMinutes({ ...base, status: "done", actualMinutes: 75 })).toBe(75)
  })
  it("treats planned and skipped blocks as zero", () => {
    expect(blockActualMinutes({ ...base, status: "planned", actualMinutes: null })).toBe(0)
    expect(blockActualMinutes({ ...base, status: "skipped", actualMinutes: 30 })).toBe(0)
  })
  it("defaults partial blocks to half", () => {
    expect(blockActualMinutes({ ...base, status: "partial", actualMinutes: null })).toBe(30)
  })
})

describe("computeInsights", () => {
  it("splits a block across midnight into both days", () => {
    const r = computeInsights(
      input({ blocks: [block({ startsAt: at("2026-10-02", 23), endsAt: at("2026-10-03", 1), status: "done" })] }),
    )
    const d2 = r.byDay.find((d) => d.date === "2026-10-02")!
    const d3 = r.byDay.find((d) => d.date === "2026-10-03")!
    expect([d2.planned, d2.tracked, d3.planned, d3.tracked]).toEqual([60, 60, 60, 60])
    expect(r.totals.planned).toBe(120)
  })

  it("clips blocks to the requested range", () => {
    const r = computeInsights(
      input({ blocks: [block({ startsAt: at("2026-09-30", 23), endsAt: at("2026-10-01", 1), status: "done" })] }),
    )
    expect(r.totals.planned).toBe(60)
  })

  it("does not double count focus inside a done block", () => {
    const r = computeInsights(
      input({
        blocks: [block({ startsAt: at("2026-10-01", 9), endsAt: at("2026-10-01", 10), status: "done" })],
        focus: [
          focus({ startedAt: at("2026-10-01", 9, 10), endedAt: at("2026-10-01", 9, 35) }), // inside
          focus({ startedAt: at("2026-10-01", 9, 50), endedAt: at("2026-10-01", 10, 15) }), // 15 min outside
        ],
      }),
    )
    expect(r.totals.focus).toBe(50)
    expect(r.totals.tracked).toBe(75)
  })

  it("adds time-log entries only where nothing else counted, never twice", () => {
    const r = computeInsights(
      input({
        blocks: [block({ startsAt: at("2026-10-01", 9), endsAt: at("2026-10-01", 10), status: "done" })], // 60
        focus: [focus({ startedAt: at("2026-10-01", 11), endedAt: at("2026-10-01", 11, 30) })], // 30
        entries: [
          entry({ startedAt: at("2026-10-01", 9, 30), endedAt: at("2026-10-01", 10, 30), categoryId: "social" }), // 30 after the block
          entry({ startedAt: at("2026-10-01", 10, 15), endedAt: at("2026-10-01", 10, 45) }), // overlaps the entry above: 15 new
          entry({ startedAt: at("2026-10-01", 11, 15), endedAt: at("2026-10-01", 12) }), // 30 after the focus session
        ],
      }),
    )
    expect(r.totals.logged).toBe(75)
    expect(r.totals.tracked).toBe(60 + 30 + 75)
    expect(r.byCategory.find((c) => c.id === "social")!.tracked).toBe(30)
  })

  it("counts a running entry up to now, split across midnight", () => {
    const r = computeInsights(
      input({
        now: at("2026-10-03", 1),
        entries: [entry({ startedAt: at("2026-10-02", 23), endedAt: null })],
      }),
    )
    expect(r.byDay.find((d) => d.date === "2026-10-02")!.tracked).toBe(60)
    expect(r.byDay.find((d) => d.date === "2026-10-03")!.tracked).toBe(60)
  })

  it("includes logged time in a task's actual minutes for estimates", () => {
    const r = computeInsights(
      input({
        tasksDone: [{ id: "t1", title: "Report", completedAt: at("2026-10-02", 18), estimateMinutes: 60 }],
        taskBlocks: [block({ startsAt: at("2026-10-02", 9), endsAt: at("2026-10-02", 10), status: "done", taskId: "t1" })],
        taskEntries: [entry({ startedAt: at("2026-10-02", 14), endedAt: at("2026-10-02", 14, 45), taskId: "t1" })],
      }),
    )
    expect(r.estimates.actual).toBe(105)
  })

  it("scores at-least and at-most goals over the range length", () => {
    const r = computeInsights(
      input({
        blocks: [
          block({ startsAt: at("2026-10-01", 9), endsAt: at("2026-10-01", 21), status: "done" }), // 720 work
          block({ startsAt: at("2026-10-02", 20), endsAt: at("2026-10-02", 22), status: "done", categoryId: "social" }), // 120 social
        ],
      }),
    )
    const w = r.byCategory.find((c) => c.id === "work")!
    const s = r.byCategory.find((c) => c.id === "social")!
    expect(w.goal).toMatchObject({ target: 700, onTrack: true })
    expect(s.goal).toMatchObject({ target: 70, onTrack: false, pct: 171 })
  })

  it("reports completion and unreviewed blocks only for blocks already over", () => {
    const r = computeInsights(
      input({
        now: at("2026-10-03", 12),
        blocks: [
          block({ startsAt: at("2026-10-01", 9), endsAt: at("2026-10-01", 10), status: "done" }),
          block({ startsAt: at("2026-10-02", 9), endsAt: at("2026-10-02", 10) }), // past, unmarked
          block({ startsAt: at("2026-10-05", 9), endsAt: at("2026-10-05", 10) }), // future
        ],
      }),
    )
    expect(r.totals.completionPct).toBe(50)
    expect(r.totals.unreviewedBlocks).toBe(1)
  })

  it("rates habits only on scheduled days up to today", () => {
    const habit: Habit = {
      id: "h",
      name: "Read",
      categoryId: null,
      color: "#000",
      daysOfWeek: [1, 2, 3, 4, 5],
      targetPerDay: 1,
      unit: null,
      archived: false,
      cue: null,
      cueTime: null,
      anchorHabitId: null,
      tinyVersion: null,
      createdAt: at("2026-09-01", 8),
    }
    // Thu 1 … Wed 7 Oct with today = Mon 5 → scheduled Thu 1, Fri 2, Mon 5
    const r = computeInsights(
      input({
        today: "2026-10-05",
        habits: [habit],
        habitLogs: [
          { habitId: "h", date: "2026-10-01", count: 1, excused: false },
          { habitId: "h", date: "2026-10-05", count: 1, excused: false },
        ],
      }),
    )
    expect(r.habits[0]).toMatchObject({ scheduled: 3, met: 2 })
  })

  it("never counts a rest day against a habit", () => {
    const habit: Habit = {
      id: "h",
      name: "Run",
      categoryId: null,
      color: "#000",
      daysOfWeek: [1, 2, 3, 4, 5],
      targetPerDay: 1,
      unit: null,
      archived: false,
      cue: null,
      cueTime: null,
      anchorHabitId: null,
      tinyVersion: null,
      createdAt: at("2026-09-01", 8),
    }
    // Scheduled Thu 1, Fri 2, Mon 5; Fri 2 was a rest day.
    const r = computeInsights(
      input({
        today: "2026-10-05",
        habits: [habit],
        habitLogs: [
          { habitId: "h", date: "2026-10-01", count: 1, excused: false },
          { habitId: "h", date: "2026-10-02", count: 0, excused: true },
          { habitId: "h", date: "2026-10-05", count: 1, excused: false },
        ],
      }),
    )
    expect(r.habits[0]).toMatchObject({ scheduled: 2, met: 2, rate: 1 })
  })

  it("does not count an unfinished today as missed", () => {
    const habit: Habit = {
      id: "h",
      name: "Water",
      categoryId: null,
      color: "#000",
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      targetPerDay: 8,
      unit: null,
      archived: false,
      cue: null,
      cueTime: null,
      anchorHabitId: null,
      tinyVersion: null,
      createdAt: at("2026-10-07", 8),
    }
    const r = computeInsights(input({ habits: [habit], habitLogs: [{ habitId: "h", date: "2026-10-07", count: 3, excused: false }] }))
    expect(r.habits[0]).toMatchObject({ scheduled: 0, met: 0, rate: null })
  })

  it("compares task estimates against linked block and focus time", () => {
    const r = computeInsights(
      input({
        tasksDone: [{ id: "t", title: "Report", completedAt: at("2026-10-02", 18), estimateMinutes: 60 }],
        taskBlocks: [block({ startsAt: at("2026-10-02", 9), endsAt: at("2026-10-02", 10), status: "done", taskId: "t" })],
        taskFocus: [focus({ startedAt: at("2026-10-02", 15), endedAt: at("2026-10-02", 15, 25), taskId: "t" })],
      }),
    )
    expect(r.estimates).toMatchObject({ compared: 1, estimate: 60, actual: 85 })
    expect(r.estimates.overruns[0]).toEqual({ title: "Report", estimate: 60, actual: 85 })
    expect(r.totals.tasksDone).toBe(1)
  })
})
