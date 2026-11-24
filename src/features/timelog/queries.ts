import "server-only"
import { cache } from "react"
import { readSql } from "@/lib/db"
import type { TimeEntry } from "@/lib/types"

const columns = "id, title, category_id, task_id, started_at, ended_at, note, source"

/** Entries that overlap [start, end). A running entry overlaps everything after it started. */
export async function listEntries(start: Date, end: Date): Promise<TimeEntry[]> {
  const sql = await readSql()
  return sql<TimeEntry[]>`
    select ${sql.unsafe(columns)} from time_entries
    where started_at < ${end} and (ended_at is null or ended_at > ${start})
    order by started_at`
}

/** The running timer, if one is running. */
export const getRunningEntry = cache(async (): Promise<TimeEntry | null> => {
  const sql = await readSql()
  const [row] = await sql<TimeEntry[]>`select ${sql.unsafe(columns)} from time_entries where ended_at is null limit 1`
  return row ?? null
})

export type Activity = Pick<TimeEntry, "title" | "categoryId" | "taskId">

/** What you logged most recently, one of each, so you can start it again in a tap. */
export async function recentActivities(limit = 6): Promise<Activity[]> {
  const sql = await readSql()
  return sql<Activity[]>`
    select title, category_id, task_id from (
      select distinct on (lower(title), category_id) title, category_id, task_id, started_at
      from time_entries
      order by lower(title), category_id, started_at desc
    ) latest
    order by started_at desc
    limit ${limit}`
}
