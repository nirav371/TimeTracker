import "server-only"
import { PATHS } from "@/content/paths"
import { readSql } from "@/lib/db"
import { pathView, stepDays, type PathProgress, type PathView } from "@/lib/paths"
import { addDays } from "@/lib/time"

export async function listPathProgress(): Promise<PathProgress[]> {
  const sql = await readSql()
  return [...(await sql<PathProgress[]>`select path_id, step, status, habit_id, step_started_on, started_at from path_progress order by started_at`)]
}

/** Every path, with where you are on it and this week's days toward the current step. */
export async function loadPathViews(today: string): Promise<PathView[]> {
  const sql = await readSql()
  const progress = await listPathProgress()
  const habitIds = progress.filter((p) => p.status !== "done" && p.habitId).map((p) => p.habitId!)
  const [logs, habits] = habitIds.length
    ? await Promise.all([
        sql<{ habitId: string; date: string; count: number }[]>`
          select habit_id, date, count from habit_logs
          where habit_id = any(${habitIds}::uuid[]) and date >= ${addDays(today, -6)}::date and date <= ${today}::date`,
        sql<{ id: string; targetPerDay: number }[]>`select id, target_per_day from habits where id = any(${habitIds}::uuid[])`,
      ])
    : [[], []]
  const target = new Map(habits.map((h) => [h.id, h.targetPerDay]))
  return PATHS.map((path) => {
    const p = progress.find((x) => x.pathId === path.id) ?? null
    const days = p?.habitId ? stepDays(logs.filter((l) => l.habitId === p.habitId), target.get(p.habitId) ?? 1, p.stepStartedOn, today) : 0
    return pathView(path, p, days)
  })
}
