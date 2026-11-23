import "server-only"
import { readSql } from "@/lib/db"
import { computeInsights, type Insights } from "@/lib/insights"
import { rangeBounds, today as todayIn } from "@/lib/time"
import type { Category, FocusSession, Task, TimeBlock } from "@/lib/types"
import { listBlocks } from "@/features/planner/queries"
import { listFocusSessions } from "@/features/focus/queries"
import { listHabitLogs, listHabits } from "@/features/habits/queries"
import { getSettings, listCategories } from "@/features/settings/queries"

type DoneTask = Pick<Task, "id" | "title" | "completedAt" | "estimateMinutes">

async function listTasksCompleted(start: Date, end: Date): Promise<DoneTask[]> {
  const sql = await readSql()
  return sql<DoneTask[]>`
    select id, title, completed_at, estimate_minutes from tasks
    where status = 'done' and completed_at >= ${start} and completed_at < ${end}`
}

export async function listTaskTime(taskIds: string[]): Promise<{ blocks: TimeBlock[]; focus: FocusSession[] }> {
  if (taskIds.length === 0) return { blocks: [], focus: [] }
  const sql = await readSql()
  const [blocks, focus] = await Promise.all([
    sql<TimeBlock[]>`
      select id, starts_at, ends_at, title, category_id, task_id, routine_id, status, actual_minutes, notes
      from time_blocks where task_id = any(${taskIds}::uuid[])`,
    sql<FocusSession[]>`
      select id, task_id, category_id, started_at, ended_at, planned_minutes, kind, completed
      from focus_sessions where task_id = any(${taskIds}::uuid[])`,
  ])
  return { blocks, focus }
}

export type InsightsReport = Insights & { categories: Category[]; from: string; to: string; today: string }

export async function loadInsights(from: string, to: string): Promise<InsightsReport> {
  const settings = await getSettings()
  const tz = settings.timezone
  const { start, end } = rangeBounds(from, to, tz)
  const [categories, blocks, focus, tasksDone, habits, habitLogs] = await Promise.all([
    listCategories(true),
    listBlocks(start, end),
    listFocusSessions(start, end),
    listTasksCompleted(start, end),
    listHabits(),
    listHabitLogs(from, to),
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
  })
  return { ...insights, categories, from, to, today }
}
