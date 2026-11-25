import { describe, expect, it } from "vitest"
import { FEATURE_PRESETS } from "@/content/features"
import { DEFAULT_WELCOME, parsePrefs } from "./prefs"
import { daySpan, hourLabel, presetContents, stepBeside, stepIndex, welcomeSteps, WELCOME_STEPS } from "./welcome"

describe("first-visit welcome flag", () => {
  it("is not done for a new account", () => {
    expect(parsePrefs(undefined).welcome).toEqual(DEFAULT_WELCOME)
    expect(parsePrefs({}).welcome.done).toBe(false)
  })

  it("reads a finished welcome", () => {
    expect(parsePrefs({ welcome: { done: true } }).welcome.done).toBe(true)
  })

  it("falls back to not done for a broken value, without resetting other prefs", () => {
    const prefs = parsePrefs({ welcome: { done: "yes" }, appearance: { theme: "aurora" } })
    expect(prefs.welcome.done).toBe(false)
    expect(prefs.appearance.theme).toBe("aurora")
  })
})

describe("welcome steps", () => {
  it("shows every step while capture is on", () => {
    expect(welcomeSteps(["capture", "tasks"])).toEqual([...WELCOME_STEPS])
  })

  it("leaves out the capture step when the inbox is off", () => {
    expect(welcomeSteps(["tasks"])).not.toContain("capture")
    expect(welcomeSteps(["tasks"]).at(-1)).toBe("done")
  })

  it("moves forward and back among the shown steps", () => {
    const shown = welcomeSteps(["tasks"])
    expect(stepBeside("features", shown, 1)).toBe("done")
    expect(stepBeside("done", shown, -1)).toBe("features")
    expect(stepBeside("hello", shown, -1)).toBe("hello")
    expect(stepBeside("done", shown, 1)).toBe("done")
  })

  it("still finds a way on from a step that was just hidden", () => {
    const shown = welcomeSteps([])
    expect(stepBeside("capture", shown, 1)).toBe("done")
    expect(stepBeside("capture", shown, -1)).toBe("features")
    expect(stepIndex("capture", shown)).toBe(shown.indexOf("features"))
  })
})

describe("your day", () => {
  it("labels hours like Settings does, with 24:00 for the end of the day", () => {
    expect(hourLabel(7)).toBe("07:00")
    expect(hourLabel(0)).toBe("00:00")
    expect(hourLabel(24)).toBe("24:00")
  })

  it("places the day on a 24-hour track", () => {
    expect(daySpan(6, 18)).toEqual({ hours: 12, left: 25, width: 50 })
    expect(daySpan(0, 24)).toEqual({ hours: 24, left: 0, width: 100 })
  })

  it("has no span when the day ends before it starts", () => {
    expect(daySpan(9, 9)).toBeNull()
    expect(daySpan(22, 6)).toBeNull()
  })
})

describe("preset contents", () => {
  it("lists every feature of a preset exactly once, grouped", () => {
    for (const preset of Object.keys(FEATURE_PRESETS) as (keyof typeof FEATURE_PRESETS)[]) {
      const labels = presetContents(preset).flatMap((g) => g.labels)
      expect(labels).toHaveLength(FEATURE_PRESETS[preset].length)
    }
  })

  it("skips groups the preset has nothing from", () => {
    expect(presetContents("minimal").map((g) => g.group)).not.toContain("Ambient")
  })
})
