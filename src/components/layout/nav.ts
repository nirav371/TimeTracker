import { CalendarDays, ChartColumn, Clock, FlaskConical, Inbox, ListChecks, MessageCircle, NotebookPen, Repeat, Route, Sparkles, Sun, Timer, type LucideIcon } from "lucide-react"
import type { FeatureKey } from "@/content/features"

// Navigation registry. Items are grouped by the daily loop (plan → track →
// reflect) and tied to a feature, so switching a feature off in Settings
// removes it here. To add a page: create its route, then add one entry.

export const NAV_GROUPS = ["Plan", "Track", "Reflect"] as const
export type NavGroup = (typeof NAV_GROUPS)[number]

export type NavItem = {
  href: string
  label: string
  icon: LucideIcon
  /** Top-level items have no group; "footer" items sit beside Settings. */
  group: NavGroup | null | "footer"
  /** Hidden when this feature is off. */
  feature: FeatureKey
}

export const NAV: readonly NavItem[] = [
  { href: "/today", label: "Today", icon: Sun, group: null, feature: "dashboard" },
  { href: "/assistant", label: "Assistant", icon: MessageCircle, group: null, feature: "assistant" },
  { href: "/planner", label: "Planner", icon: CalendarDays, group: "Plan", feature: "planner" },
  { href: "/tasks", label: "Tasks", icon: ListChecks, group: "Plan", feature: "tasks" },
  { href: "/inbox", label: "Inbox", icon: Inbox, group: "Plan", feature: "capture" },
  { href: "/log", label: "Time log", icon: Clock, group: "Track", feature: "timelog" },
  { href: "/focus", label: "Focus", icon: Timer, group: "Track", feature: "focus" },
  { href: "/habits", label: "Habits", icon: Sparkles, group: "Track", feature: "habits" },
  { href: "/routines", label: "Routines", icon: Repeat, group: "Track", feature: "routines" },
  { href: "/paths", label: "Paths", icon: Route, group: "Track", feature: "paths" },
  { href: "/review", label: "Review", icon: NotebookPen, group: "Reflect", feature: "review" },
  { href: "/insights", label: "Insights", icon: ChartColumn, group: "Reflect", feature: "insights" },
  { href: "/science", label: "Science", icon: FlaskConical, group: "footer", feature: "science" },
]

export function visibleNav(enabled: readonly string[]): NavItem[] {
  const on = new Set(enabled)
  return NAV.filter((item) => on.has(item.feature))
}

export function navGroups(items: NavItem[]): { group: NavGroup; items: NavItem[] }[] {
  return NAV_GROUPS.map((group) => ({ group, items: items.filter((i) => i.group === group) })).filter((g) => g.items.length > 0)
}
