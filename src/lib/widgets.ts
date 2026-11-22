import type { FeatureKey } from "@/content/features"
import type { DashboardLayout } from "./prefs"

// Dashboard widget registry. Today renders the widgets listed here, in your
// saved order. To add a widget: add an entry here and its renderer in
// src/features/today/widgets.tsx. New widgets show up for everyone
// automatically (after the ones already ordered) unless they hide them.
// The default order pairs half-width widgets of similar height side by side.

export type WidgetDef = {
  id: string
  label: string
  description: string
  /** Hidden while this feature is switched off. */
  feature: FeatureKey
  /** Full rows span both columns on wide screens. */
  size: "full" | "half"
}

export const WIDGETS = [
  { id: "guide", label: "Guide", description: "One suggestion for what to do next, with the research behind it.", feature: "guide", size: "full" },
  { id: "stats", label: "Today at a glance", description: "Planned, done, focused and habits, as numbers.", feature: "dashboard", size: "full" },
  { id: "now", label: "Now & next", description: "What you planned for right now and what comes after.", feature: "dashboard", size: "half" },
  { id: "focus", label: "Focus", description: "Start a focus session and see today's sessions.", feature: "focus", size: "half" },
  { id: "schedule", label: "Schedule", description: "Today's time blocks, ready to tick off.", feature: "dashboard", size: "half" },
  { id: "tasks", label: "Focus on", description: "Tasks in progress, due today or overdue.", feature: "tasks", size: "half" },
  { id: "habits", label: "Habits", description: "Today's habits as check-offs.", feature: "habits", size: "half" },
  { id: "wins", label: "Small wins", description: "Everything you finished today. Progress you can see keeps you going.", feature: "dashboard", size: "half" },
  { id: "week", label: "This week", description: "Tracked time per day and habit consistency for the week.", feature: "insights", size: "full" },
] as const satisfies readonly WidgetDef[]

export type Widget = (typeof WIDGETS)[number]
export type WidgetId = Widget["id"]
export const WIDGET_IDS = WIDGETS.map((w) => w.id) as readonly WidgetId[]

export type WidgetSlot = { widget: Widget; hidden: boolean; available: boolean }

/**
 * Your saved order first (unknown ids dropped), then any widgets you have not
 * ordered yet in registry order. `available` is false when its feature is off.
 */
export function arrangeWidgets(layout: DashboardLayout, enabled: readonly string[]): WidgetSlot[] {
  const known = new Map<string, Widget>(WIDGETS.map((w) => [w.id, w]))
  const ordered = [...new Set(layout.order)].filter((id) => known.has(id))
  const rest = WIDGET_IDS.filter((id) => !ordered.includes(id))
  const hidden = new Set(layout.hidden)
  const on = new Set(enabled)
  return [...ordered, ...rest].map((id) => {
    const widget = known.get(id)!
    return { widget, hidden: hidden.has(id), available: on.has(widget.feature) }
  })
}

/**
 * Which widgets span both columns on wide screens: full widgets, plus a half
 * widget that would otherwise sit alone in its row.
 */
export function widgetSpans(widgets: readonly Pick<WidgetDef, "size">[]): boolean[] {
  let col = 0
  return widgets.map((w, i) => {
    if (w.size === "full") {
      col = 0
      return true
    }
    const next = widgets[i + 1]
    const alone = col === 0 && (!next || next.size === "full")
    col = alone ? 0 : 1 - col
    return alone
  })
}

/** The widgets Today should render, in order. */
export function visibleWidgets(layout: DashboardLayout, enabled: readonly string[]): Widget[] {
  return arrangeWidgets(layout, enabled)
    .filter((s) => s.available && !s.hidden)
    .map((s) => s.widget)
}
