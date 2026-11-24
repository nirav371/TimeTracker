import "server-only"
import { readSql } from "@/lib/db"
import { computeInsights, type Insights } from "@/lib/insights"
import { rangeBounds, today as todayIn } from "@/lib/time"
import type { Category, FocusSession, Task, TimeBlock, TimeEntry } from "@/lib/types"
import { listBlocks } from "@/features/planner/queries"
import { listFocusSessions } from "@/features/focus/queries"
import { listHabitLogs, listHabits } from "@/features/habits/queries"
import { getEnabledFeatures, getSettings, listCategories } from "@/features/settings/queries"
import { listEntries } from "@/features/timelog/queries"

type DoneTask = Pick<Task, "id" | "title" | "completedAt" | "estimateMinutes">

async function listTasksCompleted(start: Date, end: Date): Promise<DoneTask[]> {
  const sql = await readSql()
  return sql<DoneTask[]>`
    select id, title, completed_at, estimate_minutes from tasks
    where status = 'done' and completed_at >= ${start} and completed_at < ${end}`
}

export async function listTaskTime(taskIds: string[]): Promise<{ blocks: TimeBlock[]; focus: FocusSession[]; entries: TimeEntry[] }> {
  if (taskIds.length === 0) return { blocks: [], focus: [], entries: [] }
  const sql = await readSql()
  const [blocks, focus, entries] = await Promise.all([
    sql<TimeBlock[]>`
      select id, starts_at, ends_at, title, category_id, task_id, routine_id, status, actual_minutes, notes
      from time_blocks where task_id = any(${taskIds}::uuid[])`,
    sql<FocusSession[]>`
      select id, task_id, category_id, started_at, ended_at, planned_minutes, kind, completed
      from focus_sessions where task_id = any(${taskIds}::uuid[])`,
    sql<TimeEntry[]>`
      select id, title, category_id, task_id, started_at, ended_at, note, source
      from time_entries where task_id = any(${taskIds}::uuid[])`,
  ])
  return { blocks, focus, entries }
}

export type InsightsReport = Insights & { categories: Category[]; from: string; to: string; today: string }

export async function loadInsights(from: string, to: string): Promise<InsightsReport> {
  const settings = await getSettings()
  const tz = settings.timezone
  const { start, end } = rangeBounds(from, to, tz)
  // With the time log switched off, its entries are kept but not counted.
  const logging = (await getEnabledFeatures()).includes("timelog")
  const [categories, blocks, focus, tasksDone, habits, habitLogs, entries] = await Promise.all([
    listCategories(true),
    listBlocks(start, end),
    listFocusSessions(start, end),
    listTasksCompleted(start, end),
    listHabits(),
    listHabitLogs(from, to),
    logging ? listEntries(start, end) : Promise.resolve([]),
  ])
  const taskTime = await listTaskTime(tasksDone.filter((t) => t.estimateMinutes).map((t) => t.id))
  const today = todayIn(tz)
  const insights = computeInsights({
    from,
    to,
    today,
    tz,
    now: new Date(),
    categories,
    blocks,
    focus,
    tasksDone,
    taskBlocks: taskTime.blocks,
    taskFocus: taskTime.focus,
    habits,
    habitLogs,
    entries,
    taskEntries: logging ? taskTime.entries : [],
  })
  return { ...insights, categories, from, to, today }
}
