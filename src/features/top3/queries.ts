import "server-only"
import { readSql } from "@/lib/db"
import type { Task } from "@/lib/types"

const columns = "t.id, t.title, t.notes, t.category_id, t.priority, t.status, t.due_date, t.estimate_minutes, t.completed_at, t.created_at"

/** The tasks you picked for a date, in your order. */
export async function listTop3(date: string): Promise<Task[]> {
  const sql = await readSql()
  return sql<Task[]>`
    select ${sql.unsafe(columns)} from day_priorities p join tasks t on t.id = p.task_id
    where p.date = ${date}::date order by p.position`
}
