import "server-only"
import { readSql } from "@/lib/db"
import type { Task } from "@/lib/types"

const columns = "id, title, notes, category_id, priority, status, due_date, estimate_minutes, completed_at, created_at"

/** Every task that is not done (or let go), most urgent first. */
export async function listOpenTasks(): Promise<Task[]> {
  const sql = await readSql()
  return sql<Task[]>`
    select ${sql.unsafe(columns)} from tasks
    where status <> 'done' and let_go_at is null
    order by (status = 'doing') desc, due_date nulls last, priority, created_at`
}

export async function listDoneTasks(limit = 100): Promise<Task[]> {
  const sql = await readSql()
  return sql<Task[]>`
    select ${sql.unsafe(columns)} from tasks
    where status = 'done'
    order by completed_at desc nulls last
    limit ${limit}`
}

/** Open tasks with no block planned from `from` onwards. */
export async function listUnscheduledTaskIds(from: Date): Promise<Set<string>> {
  const sql = await readSql()
  const rows = await sql<{ id: string }[]>`
    select t.id from tasks t
    where t.status <> 'done' and t.let_go_at is null
      and not exists (select 1 from time_blocks b where b.task_id = t.id and b.ends_at > ${from})`
  return new Set(rows.map((r) => r.id))
}

/** Tasks you let go of, most recent first: they can come back. */
export async function listLetGoTasks(limit = 50): Promise<Task[]> {
  const sql = await readSql()
  return sql<Task[]>`
    select ${sql.unsafe(columns)} from tasks
    where status <> 'done' and let_go_at is not null
    order by let_go_at desc
    limit ${limit}`
}

/**
 * Open tasks with no due date that have waited at least `days` days: the
 * weekly "let it go" sweep asks about them one at a time. `kept` are the
 * ones you already chose to keep this week.
 */
export async function listStaleTasks(days: number, kept: string[] = []): Promise<Task[]> {
  const sql = await readSql()
  return sql<Task[]>`
    select ${sql.unsafe(columns)} from tasks
    where status = 'todo' and let_go_at is null and due_date is null
      and created_at < now() - make_interval(days => ${days})
      and not (id = any(${kept}::uuid[]))
    order by created_at
    limit 30`
}
