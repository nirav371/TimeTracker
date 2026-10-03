import {
  CalendarDays,
  ChartColumn,
  ListChecks,
  NotebookPen,
  Repeat,
  Settings,
  Sparkles,
  Sun,
  Timer,
  type LucideIcon,
} from "lucide-react"

export type NavItem = { href: string; label: string; icon: LucideIcon; mobile?: boolean }

export const NAV: NavItem[] = [
  { href: "/today", label: "Today", icon: Sun, mobile: true },
  { href: "/planner", label: "Planner", icon: CalendarDays, mobile: true },
  { href: "/tasks", label: "Tasks", icon: ListChecks, mobile: true },
  { href: "/habits", label: "Habits", icon: Sparkles, mobile: true },
  { href: "/routines", label: "Routines", icon: Repeat },
  { href: "/focus", label: "Focus", icon: Timer },
  { href: "/insights", label: "Insights", icon: ChartColumn },
  { href: "/review", label: "Review", icon: NotebookPen },
  { href: "/settings", label: "Settings", icon: Settings },
]
