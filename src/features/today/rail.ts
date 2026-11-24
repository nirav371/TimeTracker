import "server-only"
import { listHabitLogs, listHabits } from "@/features/habits/queries"
import { listBlocks } from "@/features/planner/queries"
import { getEnabledFeatures, getSettings, listCategories } from "@/features/settings/queries"
import { isScheduled } from "@/lib/streaks"
import { rangeBounds, today as todayIn } from "@/lib/time"
import type { Category, Habit, TimeBlock } from "@/lib/types"

/** What the desktop Now rail shows beside every page. */
export type RailData = {
  tz: string
  today: string
  renderedAt: Date
  enabled: string[]
  categories: Category[]
  blocks: TimeBlock[]
  habits: Habit[]
  counts: Record<string, number>
  focusMinutes: { focus: number; short: number; long: number }
}

export async function loadRail(): Promise<RailData> {
  const settings = await getSettings()
  const tz = settings.timezone
  const renderedAt = new Date()
  const today = todayIn(tz, renderedAt)
  const { start, end } = rangeBounds(today, today, tz)
  const enabled = await getEnabledFeatures()
  const habitsOn = enabled.includes("habits")
  const [categories, blocks, habits, logs] = await Promise.all([
    listCategories(),
    listBlocks(start, end),
    habitsOn ? listHabits() : Promise.resolve([]),
    habitsOn ? listHabitLogs(today, today) : Promise.resolve([]),
  ])
  return {
    tz,
    today,
    renderedAt,
    enabled,
    categories,
    blocks,
    // Rest days: not expected today.
    habits: habits.filter((h) => isScheduled(h.daysOfWeek, today) && !logs.some((l) => l.habitId === h.id && l.excused)),
    counts: Object.fromEntries(logs.map((l) => [l.habitId, l.count])),
    focusMinutes: { focus: settings.focusMinutes, short: settings.shortBreak, long: settings.longBreak },
  }
}
