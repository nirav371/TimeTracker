import { describe, expect, it } from "vitest"
import { SCIENCE } from "@/content/science"
import { guide, type GuideInput } from "./guide"
import { zonedInstant } from "./time"

const tz = "Asia/Kolkata"
const day = "2026-11-23"
const at = (h: number, m = 0) => zonedInstant(day, h * 60 + m, tz)

function input(p: Partial<GuideInput>): GuideInput {
  return {
    now: at(10),
    tz,
    dayEndHour: 23,
    enabled: ["dashboard", "tasks", "planner", "habits", "focus", "review", "guide", "science", "capture", "reminders", "top3", "matrix", "timelog"],
    blocks: [],
    tasks: [],
    today: day,
    habits: [],
    focusMinutesToday: 0,
    hasDailyReview: false,
    ...p,
  }
}

const ids = (p: Partial<GuideInput>) => guide(input(p)).map((s) => s.id)

describe("guide", () => {
  it("always ends with an on-track message and cites real research", () => {
    const all = guide(input({ blocks: [{ title: "x", startsAt: at(8), endsAt: at(9), status: "planned" }], focusMinutesToday: 300 }))
    expect(all.at(-1)?.id).toBe("on-track")
    const known = new Set(SCIENCE.map((s) => s.id))
    for (const s of all) for (const id of s.science) expect(known, `${s.id} → ${id}`).toContain(id)
  })

  it("asks you to plan when nothing is planned in the morning, not in the evening", () => {
    expect(ids({ now: at(9) })[0]).toBe("plan-the-day")
    expect(ids({ now: at(20) })).not.toContain("plan-the-day")
  })

  it("spots blocks that ended without being marked", () => {
    expect(ids({ blocks: [{ title: "Gym", startsAt: at(7), endsAt: at(8), status: "planned" }] })).toContain("unmarked-blocks")
    expect(ids({ blocks: [{ title: "Gym", startsAt: at(7), endsAt: at(8), status: "done" }] })).not.toContain("unmarked-blocks")
  })

  it("warns when the plan is longer than the time left, as the top suggestion", () => {
    const blocks = [{ title: "Huge", startsAt: at(20), endsAt: at(23, 59), status: "planned" as const }]
    const s = guide(input({ now: at(21), dayEndHour: 22, blocks }))
    expect(s[0].id).toBe("overcommitted")
    expect(s[0].title).toContain("1h 59m")
  })

  it("stays quiet about the plan once the day-end hour has passed", () => {
    const blocks = [{ title: "Read", startsAt: at(23), endsAt: at(23, 55), status: "planned" as const }]
    expect(ids({ now: at(23, 27), dayEndHour: 23, blocks })).not.toContain("overcommitted")
  })

  it("lists overdue tasks but not ones due today", () => {
    expect(ids({ tasks: [{ title: "a", dueDate: "2026-11-20", status: "todo" }] })).toContain("overdue")
    expect(ids({ tasks: [{ title: "a", dueDate: day, status: "todo" }] })).not.toContain("overdue")
  })

  it("applies never-miss-twice only to habits missed yesterday and still open today", () => {
    const habit = { name: "Walk", scheduledToday: true, doneToday: false, missedYesterday: true }
    expect(ids({ habits: [habit] })).toContain("never-miss-twice")
    expect(ids({ habits: [{ ...habit, doneToday: true }] })).not.toContain("never-miss-twice")
    expect(ids({ habits: [habit], enabled: ["dashboard", "tasks"] })).not.toContain("never-miss-twice")
  })

  it("suggests rest after about four hours of focus", () => {
    const s = guide(input({ focusMinutesToday: 250 }))
    expect(s.find((x) => x.id === "deep-work-ceiling")?.tone).toBe("rest")
  })

  it("raises due reminders near the top", () => {
    const s = guide(input({ remindersDue: 2 }))
    expect(s.find((x) => x.id === "reminders-due")?.title).toBe("2 reminders are due")
    expect(ids({ remindersDue: 2, enabled: ["dashboard", "tasks"] })).not.toContain("reminders-due")
  })

  it("suggests sorting the inbox once it piles up or goes stale, not before", () => {
    expect(ids({ inbox: { count: 2, oldestDays: 0 } })).not.toContain("sort-inbox")
    expect(ids({ inbox: { count: 6, oldestDays: 0 } })).toContain("sort-inbox")
    expect(ids({ inbox: { count: 1, oldestDays: 4 } })).toContain("sort-inbox")
    expect(ids({ inbox: { count: 0, oldestDays: null } })).not.toContain("sort-inbox")
  })

  it("asks for a Top 3 in the morning and celebrates when it is done", () => {
    expect(ids({ top3: { picked: 0, done: 0 } })).toContain("pick-top3")
    expect(ids({ top3: { picked: 0, done: 0 }, now: at(15) })).not.toContain("pick-top3")
    expect(ids({ top3: { picked: 3, done: 3 } })).toContain("top3-done")
    expect(ids({ top3: { picked: 3, done: 1 } })).not.toContain("top3-done")
  })

  it("nudges important work that has no time yet", () => {
    expect(guide(input({ importantUnscheduled: 2 })).find((s) => s.id === "schedule-important")?.title).toBe("2 important tasks have no time yet")
    expect(ids({ importantUnscheduled: 0 })).not.toContain("schedule-important")
  })

  it("names the tiny version when a habit slipped yesterday", () => {
    const habit = { name: "Read", scheduledToday: true, doneToday: false, missedYesterday: true, tinyVersion: "one page" }
    expect(guide(input({ habits: [habit] })).find((s) => s.id === "never-miss-twice")?.body).toContain("“one page”")
  })

  it("offers to grow a tiny habit once it's getting easier", () => {
    const habit = { name: "Read", scheduledToday: true, doneToday: true, missedYesterday: false, tinyVersion: "one page" }
    const enabled = ["dashboard", "habits", "habit-strength"]
    expect(ids({ habits: [{ ...habit, strength: 0.7 }], enabled })).toContain("grow-habit")
    expect(ids({ habits: [{ ...habit, strength: 0.3 }], enabled })).not.toContain("grow-habit")
    expect(ids({ habits: [{ ...habit, strength: 0.7, tinyVersion: null }], enabled })).not.toContain("grow-habit")
  })

  it("offers to close the day in the evening, instead of the plain review", () => {
    const enabled = ["dashboard", "review", "shutdown", "gratitude"]
    expect(ids({ now: at(20), enabled })).toContain("close-the-day")
    expect(ids({ now: at(20), enabled })).not.toContain("evening-review")
    expect(ids({ now: at(20), enabled, shutdownDone: true })).not.toContain("close-the-day")
    expect(ids({ now: at(15), enabled })).not.toContain("close-the-day")
    expect(ids({ now: at(20), enabled: ["dashboard", "review"] })).toContain("evening-review")
  })

  it("marks a fresh start in the morning", () => {
    expect(guide(input({ freshStart: "week", now: at(9) })).find((s) => s.id === "fresh-start")?.title).toBe("A new week, a fresh start")
    expect(ids({ freshStart: "week", now: at(16) })).not.toContain("fresh-start")
    expect(ids({ freshStart: null })).not.toContain("fresh-start")
  })

  it("asks about a timer left running for hours, not a normal one", () => {
    const long = guide(input({ timer: { title: "Report", minutes: 5 * 60 + 10 } })).find((s) => s.id === "timer-long")
    expect(long?.title).toBe("Your timer has been running for 5h 10m")
    expect(long?.body).toContain("“Report”")
    expect(ids({ timer: { title: "Report", minutes: 90 } })).not.toContain("timer-long")
    expect(ids({ timer: { title: "Report", minutes: 300 }, enabled: ["dashboard"] })).not.toContain("timer-long")
  })

  it("offers to fill the gaps late in the day only", () => {
    expect(ids({ untrackedMinutes: 120, now: at(18) })).toContain("fill-gaps")
    expect(ids({ untrackedMinutes: 120, now: at(11) })).not.toContain("fill-gaps")
    expect(ids({ untrackedMinutes: 30, now: at(18) })).not.toContain("fill-gaps")
  })

  it("offers an evening review only once it is evening and none exists", () => {
    expect(ids({ now: at(20) })).toContain("evening-review")
    expect(ids({ now: at(20), hasDailyReview: true })).not.toContain("evening-review")
    expect(ids({ now: at(11) })).not.toContain("evening-review")
  })
})
