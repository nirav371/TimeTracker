import "server-only"
import { readSql } from "@/lib/db"
import type { TimeBlock } from "@/lib/types"

/** Blocks that overlap [start, end). */
export async function listBlocks(start: Date, end: Date): Promise<TimeBlock[]> {
  const sql = await readSql()
  return sql<TimeBlock[]>`
    select id, starts_at, ends_at, title, category_id, task_id, routine_id, status, actual_minutes, notes
    from time_blocks
    where starts_at < ${end} and ends_at > ${start}
    order by starts_at, ends_at`
}
