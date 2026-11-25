import type { FeatureKey } from "@/content/features"
import type { Layout } from "./layout"
import type { DashboardLayout, WidgetSize } from "./prefs"
import type { DayPart } from "./routine-player"

// Dashboard widget registry. Today renders the widgets listed here, in your
// saved order. To add a widget: add an entry here and its renderer in
// src/features/today/widgets.tsx. A new widget shows up for everyone
// automatically, at its place in this list, unless they hide it.
// The default order pairs half-width widgets of similar height side by side.

export type WidgetDef = {
  id: string
  label: string
  description: string
  /** Hidden while this feature is off; with a list, shown while any of them is on. */
  feature: FeatureKey | readonly FeatureKey[]
  /** Default width on desktop: full rows span both columns. You can change it per widget. */
  size: WidgetSize
  /** Only on these designs; all when absent. */
  devices?: readonly Layout[]
}

export const WIDGETS = [
  { id: "moment", label: "Photo & quote", description: "A nature photo for the time of day, with a quote to match.", feature: ["photos", "quotes"], size: "full" },
  { id: "ribbon", label: "Day at a glance", description: "Your whole day as one bar: what's planned, what's done and the time now.", feature: "dashboard", size: "full", devices: ["desktop"] },
  { id: "guide", label: "Guide", description: "One suggestion for what to do next, with the research behind it.", feature: "guide", size: "full" },
  { id: "stats", label: "Today at a glance", description: "Planned, done, focused and habits, as numbers.", feature: "dashboard", size: "full" },
  { id: "ask", label: "Ask the assistant", description: "Ask about your day or tell it what to change, in your own words. Every change waits for your OK.", feature: "assistant", size: "full" },
  { id: "top3", label: "Top 3", description: "The three things that would make today a good day, checked off as you go.", feature: "top3", size: "half" },
  { id: "now", label: "Now & next", description: "What you planned for right now and what comes after.", feature: "dashboard", size: "half" },
  { id: "routine", label: "Routine now", description: "The routine for this part of the day, ready to play step by step.", feature: "routine-player", size: "half" },
  { id: "checkin", label: "Check-in", description: "How you feel right now, in one word, and your energy. Feeds your best hours.", feature: "checkin", size: "half" },
  { id: "focus", label: "Focus", description: "Start a focus session and see today's sessions.", feature: "focus", size: "half" },
  { id: "timelog", label: "Time log", description: "The running timer, or start one in a tap; and how much of today is logged.", feature: "timelog", size: "half" },
  { id: "schedule", label: "Schedule", description: "Today's time blocks, ready to tick off.", feature: "dashboard", size: "half" },
  { id: "tasks", label: "Focus on", description: "Tasks in progress, due today or overdue.", feature: "tasks", size: "half" },
  { id: "inbox", label: "Inbox & reminders", description: "Reminders due today and what's waiting in your inbox, sorted in a tap.", feature: ["capture", "reminders"], size: "half" },
  { id: "nudges", label: "Nudges today", description: "What will reach your devices today, and how much of your daily limit is used.", feature: "reminders", size: "half" },
  { id: "habits", label: "Habits", description: "Today's habits as check-offs.", feature: "habits", size: "half" },
  { id: "path", label: "Your path", description: "The step you're on in a guided path, and this week's progress toward the next.", feature: "paths", size: "half" },
  { id: "habit-strength", label: "Habit strength", description: "How automatic each habit is becoming, from your check-ins.", feature: "habit-strength", size: "half" },
  { id: "evening", label: "Close the day", description: "The evening shutdown: sort what's open, pick tomorrow's Top 3, three good things.", feature: "shutdown", size: "half" },
  { id: "wins", label: "Small wins", description: "Everything you finished today. Progress you can see keeps you going.", feature: "dashboard", size: "half" },
  { id: "week", label: "This week", description: "Tracked time per day and habit consistency for the week.", feature: "insights", size: "full" },
] as const satisfies readonly WidgetDef[]

/**
 * The phone's default order: what matters right now first, thumb-first.
 * Widgets you have arranged yourself keep your order.
 */
const PHONE_ORDER = ["now", "top3", "habits", "ask", "path", "routine", "checkin", "timelog", "inbox", "guide", "tasks", "moment", "schedule", "focus", "habit-strength", "nudges", "evening", "wins", "stats", "week"]

export type Widget = (typeof WIDGETS)[number]
export type WidgetId = Widget["id"]
export const WIDGET_IDS = WIDGETS.map((w) => w.id) as readonly WidgetId[]

/** A widget in one device's arrangement, with its effective width. */
export type WidgetSlot = { widget: Widget; size: WidgetSize; hidden: boolean; available: boolean }
/** What Today renders: the widget and its width on this device. */
export type PlacedWidget = { id: WidgetId; label: string; size: WidgetSize }

/** The feature keys a widget depends on (any one of them is enough). */
export function widgetFeatures(widget: Pick<WidgetDef, "feature">): readonly FeatureKey[] {
  return typeof widget.feature === "string" ? [widget.feature] : widget.feature
}

/**
 * Your saved order (unknown ids dropped), with widgets you have not ordered
 * yet slotted in at their registry place: just before the next registry
 * widget you already have. `available` is false while its feature is off.
 */
export function arrangeWidgets(layout: DashboardLayout, enabled: readonly string[], device: Layout = "desktop"): WidgetSlot[] {
  const rank = (id: string) => (device === "phone" ? PHONE_ORDER.indexOf(id) : 0)
  const forDevice = WIDGETS.filter((w: WidgetDef) => !w.devices || w.devices.includes(device)).sort((a, b) => rank(a.id) - rank(b.id))
  const known = new Map<string, Widget>(forDevice.map((w) => [w.id, w]))
  const ids = forDevice.map((w) => w.id)
  const order: string[] = [...new Set(layout.order)].filter((id) => known.has(id))
  ids.forEach((id, i) => {
    if (order.includes(id)) return
    const next = ids.slice(i + 1).find((later) => order.includes(later))
    if (next) order.splice(order.indexOf(next), 0, id)
    else order.push(id)
  })
  const hidden = new Set(layout.hidden)
  const on = new Set(enabled)
  return order.map((id) => {
    const widget = known.get(id)!
    // The phone stacks every widget full width.
    const size: WidgetSize = device === "phone" ? "full" : (layout.sizes[id] ?? widget.size)
    return { widget, size, hidden: hidden.has(id), available: widgetFeatures(widget).some((f) => on.has(f)) }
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
export function visibleWidgets(layout: DashboardLayout, enabled: readonly string[], device: Layout = "desktop"): PlacedWidget[] {
  return arrangeWidgets(layout, enabled, device)
    .filter((s) => s.available && !s.hidden)
    .map((s) => ({ id: s.widget.id, label: s.widget.label, size: s.size }))
}

const ALL_DAY: readonly DayPart[] = ["morning", "afternoon", "evening"]

/**
 * "Today follows your day": the parts of the day each widget is for. Morning
 * is for your routine and picking a Top 3, daytime for doing, evening for
 * closing the day. Everything else is one tap away.
 */
export const WIDGET_PARTS: Record<WidgetId, readonly DayPart[]> = {
  moment: ["morning", "evening"],
  ribbon: ["morning", "afternoon"],
  guide: ALL_DAY,
  stats: ["evening"],
  top3: ALL_DAY,
  now: ["morning", "afternoon"],
  routine: ALL_DAY,
  checkin: ALL_DAY,
  focus: ["morning", "afternoon"],
  timelog: ["afternoon", "evening"],
  schedule: ["morning", "afternoon"],
  tasks: ["afternoon"],
  inbox: ALL_DAY,
  habits: ["morning", "evening"],
  "habit-strength": ["evening"],
  // Evenings stay calm: by then there's little left to nudge.
  nudges: ["morning", "afternoon"],
  path: ALL_DAY,
  ask: ALL_DAY,
  evening: ["evening"],
  wins: ["evening"],
  week: ["evening"],
}

/** The widgets that rest at this part of the day (shown again with "Show everything"). */
export function restingWidgets(ids: readonly WidgetId[], part: DayPart): WidgetId[] {
  return ids.filter((id) => !WIDGET_PARTS[id].includes(part))
}
