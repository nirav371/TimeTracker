import { describe, expect, it } from "vitest"
import { ago, describeReminder, reminderPresets, remindersToShow, reminderStatus, splitCapture } from "./captures"
import { minutesOfDay, today, zonedInstant } from "./time"

const tz = "Asia/Kolkata"
const at = (date: string, h: number, m = 0) => zonedInstant(date, h * 60 + m, tz)

describe("splitCapture", () => {
  it("makes the first line the title and the rest the notes", () => {
    expect(splitCapture("Call the bank\nAsk about the card fee\n")).toEqual({ title: "Call the bank", notes: "Ask about the card fee" })
    expect(splitCapture("  Buy milk  ")).toEqual({ title: "Buy milk", notes: null })
  })

  it("cuts a long first line at a word and keeps everything in the notes", () => {
    const long = "word ".repeat(80).trim()
    const { title, notes } = splitCapture(long)
    expect(title.length).toBeLessThanOrEqual(200)
    expect(title.endsWith("word…")).toBe(true)
    expect(notes).toBe(long)
  })
})

describe("reminder presets", () => {
  it("offers an hour from now, this evening, tomorrow morning and next week", () => {
    // Monday 23 Nov 2026, 10:07 in Kolkata.
    const now = at("2026-11-23", 10, 7)
    const presets = reminderPresets(now, tz)
    expect(presets.map((p) => p.id)).toEqual(["hour", "evening", "tomorrow", "week"])
    expect(minutesOfDay(presets[0].at, tz)).toBe(11 * 60 + 10)
    expect(presets[1].at).toEqual(at("2026-11-23", 18))
    expect(presets[2].at).toEqual(at("2026-11-24", 9))
    expect(presets[3].at).toEqual(at("2026-11-30", 9))
  })

  it("drops this evening once it is evening", () => {
    expect(reminderPresets(at("2026-11-23", 19), tz).map((p) => p.id)).not.toContain("evening")
  })

  it("lands every preset in the future", () => {
    for (const h of [0, 6, 12, 17, 23]) {
      const now = at("2026-11-27", h, 50)
      for (const p of reminderPresets(now, tz)) expect(p.at > now, `${h}:50 ${p.id}`).toBe(true)
    }
  })
})

describe("reminder labels and status", () => {
  const now = at("2026-11-23", 10)
  it("speaks in days people use", () => {
    expect(describeReminder(at("2026-11-23", 18), now, tz)).toBe("Today 18:00")
    expect(describeReminder(at("2026-11-24", 9), now, tz)).toBe("Tomorrow 09:00")
    expect(describeReminder(at("2026-11-22", 9), now, tz)).toBe("Yesterday 09:00")
    expect(describeReminder(at("2026-11-30", 9), now, tz)).toContain("09:00")
  })

  it("is due once the time has passed", () => {
    expect(reminderStatus(at("2026-11-23", 9), now, tz)).toBe("due")
    expect(reminderStatus(at("2026-11-23", 18), now, tz)).toBe("today")
    expect(reminderStatus(at("2026-11-24", 9), now, tz)).toBe("later")
    expect(today(tz, now)).toBe("2026-11-23")
  })

  it("pops a reminder up once, and again only after a snooze", () => {
    const base = { remindAt: at("2026-11-23", 9), remindedAt: null, doneAt: null }
    expect(remindersToShow([base], now)).toHaveLength(1)
    expect(remindersToShow([{ ...base, remindedAt: at("2026-11-23", 9, 1) }], now)).toHaveLength(0)
    // Snoozed: the reminder time moved past the last time it was shown.
    expect(remindersToShow([{ ...base, remindAt: at("2026-11-23", 9, 30), remindedAt: at("2026-11-23", 9, 1) }], now)).toHaveLength(1)
    expect(remindersToShow([{ ...base, doneAt: now }], now)).toHaveLength(0)
    expect(remindersToShow([{ ...base, remindAt: at("2026-11-23", 11) }], now)).toHaveLength(0)
  })
})

describe("ago", () => {
  const now = new Date("2026-11-23T10:00:00Z")
  it("reads naturally", () => {
    expect(ago(new Date("2026-11-23T09:59:50Z"), now)).toBe("just now")
    expect(ago(new Date("2026-11-23T09:48:00Z"), now)).toBe("12m ago")
    expect(ago(new Date("2026-11-23T07:00:00Z"), now)).toBe("3h ago")
    expect(ago(new Date("2026-11-21T10:00:00Z"), now)).toBe("2d ago")
  })
})
