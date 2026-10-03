import "server-only"
import { cache } from "react"
import { readSql } from "@/lib/db"
import type { Category, Settings } from "@/lib/types"

export const getSettings = cache(async (): Promise<Settings> => {
  const sql = await readSql()
  const [row] = await sql<Settings[]>`
    select timezone, week_start, day_start_hour, day_end_hour, focus_minutes, short_break, long_break
    from settings where id = 1`
  if (!row) throw new Error("Settings row missing. Run the database migration.")
  return row
})

export const listCategories = cache(async (includeArchived = false): Promise<Category[]> => {
  const sql = await readSql()
  return sql<Category[]>`
    select id, name, color, goal_minutes_per_week, goal_type, sort_order, archived
    from categories
    where ${includeArchived} or not archived
    order by archived, sort_order, name`
})
