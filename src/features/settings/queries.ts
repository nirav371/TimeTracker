import "server-only"
import { cache } from "react"
import { notFound } from "next/navigation"
import type postgres from "postgres"
import { getSql, readSql } from "@/lib/db"
import { resolveFeatures, type FeatureOverrides } from "@/lib/features"
import { parsePrefs, type Prefs } from "@/lib/prefs"
import type { Category, Settings } from "@/lib/types"
import type { FeatureKey } from "@/content/features"

export type AppSettings = Settings & { features: FeatureOverrides; prefs: Prefs }

type Row = Settings & { features: FeatureOverrides | null; prefs: unknown }

async function loadSettings(sql: postgres.Sql): Promise<AppSettings> {
  const [row] = await sql<Row[]>`
    select timezone, week_start, day_start_hour, day_end_hour, focus_minutes, short_break, long_break, features, prefs
    from settings where id = 1`
  if (!row) throw new Error("Settings row missing. Run the database migrations.")
  return { ...row, features: row.features ?? {}, prefs: parsePrefs(row.prefs) }
}

/** For rendering. Cached per request. */
export const getSettings = cache(async (): Promise<AppSettings> => loadSettings(await readSql()))

/** For server actions, where render-only APIs are not available. */
export function getSettingsForAction(): Promise<AppSettings> {
  return loadSettings(getSql())
}

export const getEnabledFeatures = cache(async (): Promise<FeatureKey[]> => resolveFeatures((await getSettings()).features))

/** 404s a page whose feature is switched off. Its data is kept. */
export async function requireFeature(key: FeatureKey): Promise<void> {
  if (!(await getEnabledFeatures()).includes(key)) notFound()
}

export const listCategories = cache(async (includeArchived = false): Promise<Category[]> => {
  const sql = await readSql()
  return sql<Category[]>`
    select id, name, color, goal_minutes_per_week, goal_type, kind, sort_order, archived
    from categories
    where ${includeArchived} or not archived
    order by archived, sort_order, name`
})
