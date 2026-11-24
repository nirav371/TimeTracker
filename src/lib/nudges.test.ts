import { describe, expect, it } from "vitest"
import { deviceLabel, dueNow, habitNudge, mergeNudges, nudgeStatus, planDay, type NudgeHabit, type NudgeInput, type NudgeRoutine } from "./nudges"
import { zonedInstant } from "./time"

const tz = "Asia/Kolkata"
const date = "2026-11-25" // a Wednesday
const at = (hh: number, mm = 0) => zonedInstant(date, hh * 60 + mm, tz)
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6]

const habit = (over: Partial<NudgeHabit> = {}): NudgeHabit => ({
  id: "h1",
  name: "Meditate",
  cue: "pour my morning coffee",
  anchor: null,
  cueTime: "07:30:00",
  daysOfWeek: EVERY_DAY,
  done: false,
  rest: false,
  tinyVersion: "One slow breath",
  stage: "starting",
  ...over,
})

const routine = (over: Partial<NudgeRoutine> = {}): NudgeRoutine => ({
  id: "r1",
  name: "Morning routine",
  start: "07:00:00",
  daysOfWeek: EVERY_DAY,
  remind: true,
  steps: 4,
  minutes: 25,
  habitIds: [],
  played: false,
  ...over,
})

const input = (over: Partial<NudgeInput> = {}): NudgeInput => ({
  date,
  tz,
  prefs: { budget: 4, digests: ["12:30", "18:00"] },
  fading: true,
  player: true,
  routines: [],
  habits: [],
  reminders: [],
  top3Left: 0,
  inbox: 0,
  ...over,
})

describe("habit nudges fade as the habit grows", () => {
  it("nudges on time while new, in a digest once easier, and not at all once nearly automatic", () => {
    expect(habitNudge({ cueTime: "07:30", stage: "starting" }, true, false)).toBe("on-time")
    expect(habitNudge({ cueTime: "07:30", stage: "building" }, true, false)).toBe("on-time")
    expect(habitNudge({ cueTime: "07:30", stage: "easier" }, true, false)).toBe("digest")
    expect(habitNudge({ cueTime: "07:30", stage: "nearly" }, true, false)).toBe("none")
    expect(habitNudge({ cueTime: "07:30", stage: "automatic" }, true, false)).toBe("none")
  })

  it("keeps nudging on time when fading is off", () => {
    expect(habitNudge({ cueTime: "07:30", stage: "automatic" }, false, false)).toBe("on-time")
  })

  it("leaves habits without a time to the digests, and routine habits to the routine", () => {
    expect(habitNudge({ cueTime: null, stage: "starting" }, true, false)).toBe("digest")
    expect(habitNudge({ cueTime: "07:30", stage: "starting" }, true, true)).toBe("routine")
  })
})

describe("planning a day", () => {
  it("sends one nudge per routine, opening the player, and none for the habits inside it", () => {
    const plan = planDay(input({ routines: [routine({ habitIds: ["h1"] })], habits: [habit()] }))
    const own = plan.nudges.filter((n) => n.kind !== "digest")
    expect(own).toHaveLength(1)
    expect(own[0]).toMatchObject({ kind: "routine", title: "Morning routine", url: "/routines/r1/play", at: at(7) })
    expect(plan.quiet).toEqual([{ name: "Meditate", why: "routine" }])
  })

  it("skips routines played already, switched off, empty or not scheduled today", () => {
    const plan = planDay(
      input({
        routines: [routine({ id: "a", played: true }), routine({ id: "b", remind: false }), routine({ id: "c", steps: 0 }), routine({ id: "d", daysOfWeek: [0] })],
      }),
    )
    expect(plan.nudges).toEqual([])
  })

  it("nudges a new habit at its cue time, in plain words", () => {
    const [n] = planDay(input({ prefs: { budget: 4, digests: [] }, habits: [habit()] })).nudges
    expect(n).toMatchObject({ kind: "habit", at: at(7, 30), title: "Meditate", body: "After I pour my morning coffee. On a busy day: one slow breath." })
  })

  it("names the habit a stacked habit follows", () => {
    const [n] = planDay(input({ prefs: { budget: 4, digests: [] }, habits: [habit({ cue: null, anchor: "Meditate", name: "Journal", tinyVersion: null })] })).nudges
    expect(n.body).toBe("After meditate.")
  })

  it("says why a strong habit stays quiet", () => {
    const plan = planDay(input({ habits: [habit({ stage: "nearly" })] }))
    expect(plan.nudges).toEqual([])
    expect(plan.quiet).toEqual([{ name: "Meditate", why: "strong" }])
  })

  it("leaves done and rest-day habits alone", () => {
    expect(planDay(input({ habits: [habit({ done: true }), habit({ id: "h2", rest: true })] })).nudges).toEqual([])
  })

  it("gathers what's still open into digests, only after each habit's time", () => {
    const plan = planDay(input({ habits: [habit({ cueTime: "13:00", stage: "easier" }), habit({ id: "h2", name: "Read", cueTime: null })], top3Left: 2, inbox: 3 }))
    const digests = plan.nudges.filter((n) => n.kind === "digest")
    expect(digests.map((d) => d.body)).toEqual(["Read · Top 3: 2 left · 3 in your inbox", "Meditate, Read · Top 3: 2 left · 3 in your inbox"])
    expect(digests[0]).toMatchObject({ title: "Still open today", at: at(12, 30), key: `digest:${date}:12:30` })
  })

  it("sends no digest when nothing is open", () => {
    expect(planDay(input({ habits: [habit({ done: true })] })).nudges).toEqual([])
  })

  it("keeps at most three digest times", () => {
    const plan = planDay(input({ prefs: { budget: 4, digests: ["09:00", "12:00", "15:00", "18:00"] }, inbox: 1 }))
    expect(plan.nudges).toHaveLength(3)
  })

  it("includes reminders you set, uncounted", () => {
    const remindAt = at(10, 15)
    const [n] = planDay(input({ reminders: [{ id: "c1", text: "Call the bank", remindAt }] })).nudges
    expect(n).toMatchObject({ kind: "reminder", title: "Call the bank", counted: false, key: `reminder:c1:${remindAt.getTime()}` })
  })
})

describe("sending", () => {
  const plan = planDay(
    input({
      routines: [routine()],
      habits: [habit({ cueTime: "07:00:00" })],
      reminders: [{ id: "c1", text: "Call the bank", remindAt: at(7, 2) }],
    }),
  ).nudges

  it("sends what's due in one notification, and your reminders on their own", () => {
    const { send, held } = dueNow(plan, at(7, 5), new Set(), 0, 4)
    expect(held).toEqual([])
    expect(send).toHaveLength(2)
    expect(send[0]).toMatchObject({ kind: "reminder", counted: false })
    expect(send[1]).toMatchObject({ kind: "routine", title: "Morning routine", counted: true })
    expect(send[1].body).toContain("Also: Meditate.")
    expect(send[1].keys).toHaveLength(2)
  })

  it("never sends the same nudge twice", () => {
    const sent = new Set(plan.map((n) => n.key))
    expect(dueNow(plan, at(7, 5), sent, 1, 4).send).toEqual([])
  })

  it("holds the app's nudges once today's limit is reached, but not your reminders", () => {
    const { send, held } = dueNow(plan, at(7, 5), new Set(), 4, 4)
    expect(send.map((s) => s.kind)).toEqual(["reminder"])
    expect(held).toHaveLength(2)
  })

  it("doesn't send nudges that are too old or not due yet", () => {
    expect(dueNow(plan, at(6, 59), new Set(), 0, 4).send).toEqual([])
    expect(dueNow(plan, at(8, 0), new Set(), 0, 4).send).toEqual([])
  })

  it("reports where each nudge stands", () => {
    const [first] = plan
    expect(nudgeStatus(first, at(6), new Map())).toBe("coming")
    expect(nudgeStatus(first, at(9), new Map())).toBe("missed")
    expect(nudgeStatus(first, at(9), new Map([[first.key, "held"]]))).toBe("held")
  })

  it("leads a merged notification with the most specific nudge", () => {
    const merged = mergeNudges([...plan].reverse().filter((n) => n.counted))
    expect(merged.tag).toBe(`routine:r1:${date}`)
  })
})

describe("device names", () => {
  it("names common browsers and systems", () => {
    expect(deviceLabel("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0 Safari/537.36")).toBe("Chrome on Windows")
    expect(deviceLabel("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1")).toBe("Safari on iPhone")
    expect(deviceLabel("Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0 Mobile Safari/537.36 EdgA/142.0")).toBe("Chrome on Android")
  })
})
