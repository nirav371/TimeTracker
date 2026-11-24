import "server-only"
import { readSql } from "@/lib/db"
import type { Habit, HabitLog } from "@/lib/types"

export async function listHabits(includeArchived = false): Promise<Habit[]> {
  const sql = await readSql()
  return sql<Habit[]>`
    select id, name, category_id, color, days_of_week, target_per_day, unit, archived, created_at,
      cue, cue_time, anchor_habit_id, tiny_version
    from habits
    where ${includeArchived} or not archived
    order by archived, sort_order, created_at`
}

/** Logs between two dates inclusive; omit both for every log. */
export async function listHabitLogs(from?: string, to?: string): Promise<HabitLog[]> {
  const sql = await readSql()
  return sql<HabitLog[]>`
    select habit_id, date, count, excused from habit_logs
    where (${from ?? null}::date is null or date >= ${from ?? null}::date)
      and (${to ?? null}::date is null or date <= ${to ?? null}::date)
    order by date`
}
