import "server-only"
import { readSql } from "@/lib/db"
import type { Routine, RoutineItem } from "@/lib/types"

export async function listRoutines(): Promise<Routine[]> {
  const sql = await readSql()
  const [routines, items] = await Promise.all([
    sql<Omit<Routine, "items">[]>`select id, name, days_of_week, default_start::text, remind from routines order by default_start, name`,
    sql<RoutineItem[]>`
      select id, routine_id, title, gap_before_min, duration_min, category_id, sort_order, habit_id
      from routine_items order by sort_order, title`,
  ])
  return routines.map((r) => ({ ...r, items: items.filter((i) => i.routineId === r.id) }))
}

/** Ids of routines that already have blocks inside [start, end). */
export async function appliedRoutineIds(start: Date, end: Date): Promise<Set<string>> {
  const sql = await readSql()
  const rows = await sql<{ routineId: string }[]>`
    select distinct routine_id from time_blocks
    where routine_id is not null and starts_at >= ${start} and starts_at < ${end}`
  return new Set(rows.map((r) => r.routineId))
}

/** Ids of routines played (and finished) inside [start, end). */
export async function playedRoutineIds(start: Date, end: Date): Promise<Set<string>> {
  const sql = await readSql()
  const rows = await sql<{ routineId: string }[]>`
    select distinct routine_id from routine_runs
    where routine_id is not null and completed and started_at >= ${start} and started_at < ${end}`
  return new Set(rows.map((r) => r.routineId))
}
