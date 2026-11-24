import "server-only"
import { readSql } from "@/lib/db"
import type { FocusSession } from "@/lib/types"

/** Sessions that started inside [start, end). */
export async function listFocusSessions(start: Date, end: Date): Promise<FocusSession[]> {
  const sql = await readSql()
  return sql<FocusSession[]>`
    select id, task_id, category_id, started_at, ended_at, planned_minutes, kind, completed, quality
    from focus_sessions
    where started_at >= ${start} and started_at < ${end}
    order by started_at`
}

/** Focus sessions (not breaks) that started inside [start, end), for "your best hours". */
export async function listFocusSamples(start: Date, end: Date): Promise<{ startedAt: Date; endedAt: Date; quality: number | null }[]> {
  const sql = await readSql()
  return sql<{ startedAt: Date; endedAt: Date; quality: number | null }[]>`
    select started_at, ended_at, quality from focus_sessions
    where kind = 'focus' and started_at >= ${start} and started_at < ${end}`
}
