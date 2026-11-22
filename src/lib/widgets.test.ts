import { describe, expect, it } from "vitest"
import { FEATURES } from "@/content/features"
import { DEFAULT_DASHBOARD, parsePrefs } from "./prefs"
import { arrangeWidgets, visibleWidgets, WIDGET_IDS, WIDGETS, widgetSpans } from "./widgets"

const all = FEATURES.map((f) => f.key)
const ids = (list: { id: string }[]) => list.map((w) => w.id)

describe("widgets", () => {
  it("have unique ids tied to real features", () => {
    expect(new Set(WIDGET_IDS).size).toBe(WIDGETS.length)
    for (const w of WIDGETS) expect(all).toContain(w.feature)
  })

  it("show every widget in registry order by default", () => {
    expect(ids(visibleWidgets(DEFAULT_DASHBOARD, all))).toEqual([...WIDGET_IDS])
  })

  it("keep the saved order, drop unknown ids and append new widgets", () => {
    const order = ["week", "nope", "tasks", "week"]
    const got = ids(visibleWidgets({ order, hidden: [] }, all))
    expect(got.slice(0, 2)).toEqual(["week", "tasks"])
    expect(got).toHaveLength(WIDGETS.length)
    expect(got).not.toContain("nope")
  })

  it("leave out hidden widgets and widgets whose feature is off", () => {
    const got = ids(visibleWidgets({ order: [], hidden: ["stats"] }, all.filter((k) => k !== "habits")))
    expect(got).not.toContain("stats")
    expect(got).not.toContain("habits")
    const slots = arrangeWidgets({ order: [], hidden: ["stats"] }, all.filter((k) => k !== "habits"))
    expect(slots.find((s) => s.widget.id === "habits")).toMatchObject({ available: false, hidden: false })
    expect(slots.find((s) => s.widget.id === "stats")).toMatchObject({ available: true, hidden: true })
  })

  it("widen a half widget left alone in its row", () => {
    const f = { size: "full" } as const
    const h = { size: "half" } as const
    expect(widgetSpans([f, h, h, h, f])).toEqual([true, false, false, true, true])
    expect(widgetSpans([h, h, h, h])).toEqual([false, false, false, false])
    expect(widgetSpans([h, h, h])).toEqual([false, false, true])
  })

  it("read a saved layout forgivingly", () => {
    expect(parsePrefs({ dashboard: { order: ["tasks"], hidden: "bad" } }).dashboard).toEqual({ order: ["tasks"], hidden: [] })
    expect(parsePrefs(null).dashboard).toEqual(DEFAULT_DASHBOARD)
  })

  it("keep a saved theme when the dashboard group is missing, and the reverse", () => {
    expect(parsePrefs({ appearance: { theme: "paper" } }).appearance.theme).toBe("paper")
    expect(parsePrefs({ dashboard: { order: ["week"], hidden: [] } }).dashboard.order).toEqual(["week"])
    expect(parsePrefs({ appearance: 7, dashboard: { order: ["week"] } }).dashboard.order).toEqual(["week"])
  })
})
