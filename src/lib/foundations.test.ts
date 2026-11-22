import { describe, expect, it } from "vitest"
import { FEATURES } from "@/content/features"
import { bucketForMinutes, photoForMoment } from "@/content/photos"
import { isAvailable, matchingPreset, presetOverrides, resolveFeatures } from "./features"
import { appearanceAttributes, appearanceInput, DEFAULT_APPEARANCE, parsePrefs } from "./prefs"
import { ACCENT_IDS, getTheme, serverTheme, THEMES } from "./themes"

describe("preferences", () => {
  it("falls back to defaults for missing or broken data", () => {
    expect(parsePrefs(null).appearance).toEqual(DEFAULT_APPEARANCE)
    expect(parsePrefs({}).appearance).toEqual(DEFAULT_APPEARANCE)
    expect(parsePrefs("nonsense").appearance).toEqual(DEFAULT_APPEARANCE)
  })

  it("keeps valid values and repairs invalid ones field by field", () => {
    const prefs = parsePrefs({ appearance: { theme: "aurora", accent: "neon", radius: "round", reduceMotion: "yes" } })
    expect(prefs.appearance).toEqual({ ...DEFAULT_APPEARANCE, theme: "aurora", radius: "round" })
  })

  it("rejects unknown values and keys when saving", () => {
    expect(appearanceInput.safeParse({ theme: "midnight" }).success).toBe(true)
    expect(appearanceInput.safeParse({ theme: "neon" }).success).toBe(false)
    expect(appearanceInput.safeParse({ fontFamily: "Comic Sans" }).success).toBe(false)
  })

  it("turns an appearance into <html> attributes", () => {
    const attrs = appearanceAttributes({ ...DEFAULT_APPEARANCE, theme: "system", reduceTransparency: true }, "daylight")
    expect(attrs["data-theme"]).toBe("daylight")
    expect(attrs["data-theme-choice"]).toBe("system")
    expect(attrs["data-transparency"]).toBe("reduce")
  })
})

describe("themes", () => {
  it("has unique ids and both light and dark options", () => {
    const ids = THEMES.map((t) => t.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(THEMES.some((t) => t.mode === "light")).toBe(true)
    expect(THEMES.some((t) => t.mode === "dark")).toBe(true)
  })

  it("renders Daylight on the server for 'system' and falls back for unknown ids", () => {
    expect(serverTheme("system").id).toBe("daylight")
    expect(serverTheme("midnight").id).toBe("midnight")
    expect(getTheme("does-not-exist").id).toBe(THEMES[0].id)
  })

  it("defines every accent as a default-safe id", () => {
    expect(ACCENT_IDS).toContain(DEFAULT_APPEARANCE.accent)
  })
})

describe("feature toggles", () => {
  const available = FEATURES.filter(isAvailable).map((f) => f.key)

  it("uses defaults when nothing was changed and never includes unbuilt features", () => {
    const on = resolveFeatures({})
    expect(on).toContain("dashboard")
    expect(on.every((k) => available.includes(k))).toBe(true)
  })

  it("honours overrides but keeps locked features on", () => {
    const on = resolveFeatures({ habits: false, tasks: false, dashboard: false })
    expect(on).not.toContain("habits")
    expect(on).toContain("tasks")
    expect(on).toContain("dashboard")
  })

  it("ignores junk overrides", () => {
    expect(resolveFeatures({ habits: "no", nonsense: true })).toEqual(resolveFeatures({}))
  })

  it("applies presets exactly and recognises them again", () => {
    const minimal = resolveFeatures(presetOverrides("minimal"))
    expect(minimal).not.toContain("routines")
    expect(minimal).toContain("habits")
    expect(matchingPreset(presetOverrides("minimal"))).toBe("minimal")
    expect(matchingPreset({ habits: false })).toBeNull()
  })
})

describe("photo of the moment", () => {
  it("picks the bucket from the time of day", () => {
    expect(bucketForMinutes(6 * 60)).toBe("dawn")
    expect(bucketForMinutes(12 * 60)).toBe("day")
    expect(bucketForMinutes(18 * 60)).toBe("dusk")
    expect(bucketForMinutes(23 * 60)).toBe("night")
    expect(bucketForMinutes(2 * 60)).toBe("night")
  })

  it("is stable within a day and changes across days", () => {
    const a = photoForMoment("2026-11-22", 12 * 60)
    expect(photoForMoment("2026-11-22", 15 * 60).id).toBe(a.id)
    expect(a.bucket).toBe("day")
    const week = new Set(["2026-11-22", "2026-11-23", "2026-11-24", "2026-11-25"].map((d) => photoForMoment(d, 12 * 60).id))
    expect(week.size).toBeGreaterThan(1)
  })
})
