import { describe, expect, it } from "vitest"
import { FEATURES } from "@/content/features"
import { resolveLayout } from "./layout"
import { DEFAULT_DASHBOARD, parsePrefs, type DashboardLayout } from "./prefs"
import { arrangeWidgets, visibleWidgets, WIDGET_IDS, widgetFeatures, WIDGETS, widgetSpans, WIDGET_PARTS, restingWidgets } from "./widgets"

const all = FEATURES.map((f) => f.key)
const ids = (list: { id: string }[]) => list.map((w) => w.id)
const layout = (p: Partial<DashboardLayout>): DashboardLayout => ({ ...DEFAULT_DASHBOARD, ...p })

describe("widgets", () => {
  it("have unique ids tied to real features", () => {
    expect(new Set(WIDGET_IDS).size).toBe(WIDGETS.length)
    for (const w of WIDGETS) for (const f of widgetFeatures(w)) expect(all).toContain(f)
  })

  it("show every widget in registry order by default", () => {
    expect(ids(visibleWidgets(DEFAULT_DASHBOARD, all))).toEqual([...WIDGET_IDS])
  })

  it("keep the saved order and drop unknown ids", () => {
    const order = ["week", "nope", "tasks", "week"]
    const got = ids(visibleWidgets(layout({ order }), all))
    expect(got.filter((id) => order.includes(id))).toEqual(["week", "tasks"])
    expect(got).toHaveLength(WIDGETS.length)
    expect(got).not.toContain("nope")
  })

  it("slot a widget you have not ordered yet in at its registry place", () => {
    const saved = WIDGET_IDS.filter((id) => id !== "moment").reverse()
    const got = ids(visibleWidgets(layout({ order: [...saved] }), all))
    // "moment" lands just before its next neighbour in the registry.
    const neighbour = WIDGET_IDS[WIDGET_IDS.indexOf("moment") + 1]
    expect(got.indexOf("moment")).toBe(got.indexOf(neighbour) - 1)
    expect(got.filter((id) => id !== "moment")).toEqual(saved)
  })

  it("show a widget with several features while any of them is on", () => {
    const on = (keys: string[]) => ids(visibleWidgets(DEFAULT_DASHBOARD, all.filter((k) => !keys.includes(k))))
    expect(on(["photos"])).toContain("moment")
    expect(on(["quotes"])).toContain("moment")
    expect(on(["photos", "quotes"])).not.toContain("moment")
  })

  it("leave out hidden widgets and widgets whose feature is off", () => {
    const got = ids(visibleWidgets(layout({ hidden: ["stats"] }), all.filter((k) => k !== "habits")))
    expect(got).not.toContain("stats")
    expect(got).not.toContain("habits")
    const slots = arrangeWidgets(layout({ hidden: ["stats"] }), all.filter((k) => k !== "habits"))
    expect(slots.find((s) => s.widget.id === "habits")).toMatchObject({ available: false, hidden: false })
    expect(slots.find((s) => s.widget.id === "stats")).toMatchObject({ available: true, hidden: true })
  })

  it("put now, the Top 3 and habits first on a phone that has not been arranged yet", () => {
    expect(ids(visibleWidgets(DEFAULT_DASHBOARD, all, "phone")).slice(0, 3)).toEqual(["now", "top3", "habits"])
    expect(ids(visibleWidgets(DEFAULT_DASHBOARD, all, "desktop"))[0]).toBe("moment")
  })

  it("keep desktop-only widgets off the phone", () => {
    expect(ids(visibleWidgets(DEFAULT_DASHBOARD, all, "desktop"))).toContain("ribbon")
    expect(ids(visibleWidgets(DEFAULT_DASHBOARD, all, "phone"))).not.toContain("ribbon")
  })

  it("let you resize a widget on desktop and stack everything full width on the phone", () => {
    const sizes = { tasks: "full", week: "half" } as const
    const desktop = visibleWidgets(layout({ sizes }), all, "desktop")
    expect(desktop.find((w) => w.id === "tasks")?.size).toBe("full")
    expect(desktop.find((w) => w.id === "week")?.size).toBe("half")
    expect(desktop.find((w) => w.id === "habits")?.size).toBe("half")
    expect(visibleWidgets(layout({ sizes }), all, "phone").every((w) => w.size === "full")).toBe(true)
  })

  it("widen a half widget left alone in its row", () => {
    const f = { size: "full" } as const
    const h = { size: "half" } as const
    expect(widgetSpans([f, h, h, h, f])).toEqual([true, false, false, true, true])
    expect(widgetSpans([h, h, h, h])).toEqual([false, false, false, false])
    expect(widgetSpans([h, h, h])).toEqual([false, false, true])
  })
})

describe("dashboard preferences", () => {
  it("turn an old single layout into the same layout on both devices", () => {
    const { dashboard } = parsePrefs({ dashboard: { order: ["week"], hidden: ["stats"] } })
    expect(dashboard.desktop).toEqual({ order: ["week"], hidden: ["stats"], sizes: {} })
    expect(dashboard.phone).toEqual(dashboard.desktop)
  })

  it("keep phone and desktop separate, and drop invalid widths only", () => {
    const { dashboard } = parsePrefs({ dashboard: { desktop: { order: ["a"], sizes: { a: "full", b: "huge" } }, phone: { hidden: ["week"] } } })
    expect(dashboard.desktop).toEqual({ order: ["a"], hidden: [], sizes: { a: "full" } })
    expect(dashboard.phone).toEqual({ order: [], hidden: ["week"], sizes: {} })
  })

  it("keep a saved theme when the dashboard group is missing or broken", () => {
    expect(parsePrefs({ appearance: { theme: "paper" } }).appearance.theme).toBe("paper")
    expect(parsePrefs({ appearance: { theme: "paper" }, dashboard: 7 }).appearance.theme).toBe("paper")
    expect(parsePrefs({ appearance: 7, dashboard: { order: ["week"] } }).dashboard.desktop.order).toEqual(["week"])
  })

  it("read quote collections forgivingly, keeping the canonical order", () => {
    expect(parsePrefs({}).quotes.collections).toEqual(["science", "philosophy", "indian", "mine"])
    expect(parsePrefs({ quotes: { collections: ["mine", "nope", "indian"] } }).quotes.collections).toEqual(["indian", "mine"])
    expect(parsePrefs({ quotes: { collections: "bad" } }).quotes.collections).toHaveLength(4)
  })

  it("read the hourly rate forgivingly: no rate until you set one", () => {
    expect(parsePrefs({}).money).toEqual({ hourlyRate: null, currency: "INR" })
    expect(parsePrefs({ money: { hourlyRate: 900, currency: "USD" } }).money).toEqual({ hourlyRate: 900, currency: "USD" })
    expect(parsePrefs({ money: { hourlyRate: -5, currency: "XYZ" } }).money).toEqual({ hourlyRate: null, currency: "INR" })
  })
})

describe("today follows your day", () => {
  it("gives every widget a part of the day, and keeps the Guide and Top 3 all day", () => {
    for (const id of WIDGET_IDS) expect(WIDGET_PARTS[id].length, id).toBeGreaterThan(0)
    expect(restingWidgets(["guide", "top3", "evening", "now"], "morning")).toEqual(["evening"])
    expect(restingWidgets(["guide", "top3", "evening", "now"], "evening")).toEqual(["now"])
  })
})

describe("layout", () => {
  const desktopChrome = { mobileHint: "?0", deviceType: undefined }
  const androidPhone = { mobileHint: "?1", deviceType: "mobile" }
  const iPhone = { mobileHint: null, deviceType: "mobile" }
  const iPad = { mobileHint: null, deviceType: "tablet" }

  it("gives phones the phone design and everything else desktop", () => {
    expect(resolveLayout("auto", desktopChrome)).toBe("desktop")
    expect(resolveLayout("auto", androidPhone)).toBe("phone")
    expect(resolveLayout("auto", iPhone)).toBe("phone")
    expect(resolveLayout("auto", iPad)).toBe("desktop")
  })

  it("lets you force either design", () => {
    expect(resolveLayout("phone", desktopChrome)).toBe("phone")
    expect(resolveLayout("desktop", androidPhone)).toBe("desktop")
  })

  it("defaults to auto, with shortcuts and haptics on", () => {
    expect(parsePrefs({}).appearance).toMatchObject({ layout: "auto", shortcuts: true, haptics: true })
    expect(parsePrefs({ appearance: { layout: "tablet" } }).appearance.layout).toBe("auto")
  })
})
