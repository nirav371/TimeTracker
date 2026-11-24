"use server"

import { readSql } from "@/lib/db"
import { taskActualMinutes } from "@/lib/insights"
import type { EstimateSample } from "@/lib/priorities"
import { listTaskTime } from "@/features/insights/queries"
import { getEnabledFeatures } from "@/features/settings/queries"

/**
 * Your estimate history: for each task finished in the last 180 days that had
 * an estimate and logged time, what you estimated and what it really took.
 * The task dialog asks for it when it opens, to suggest realistic estimates.
 */
export async function estimateHistory(): Promise<EstimateSample[]> {
  const enabled = await getEnabledFeatures()
  if (!enabled.includes("estimates")) return []
  const sql = await readSql()
  const done = await sql<{ id: string; categoryId: string | null; estimateMinutes: number }[]>`
    select id, category_id, estimate_minutes from tasks
    where status = 'done' and estimate_minutes is not null and completed_at > now() - interval '180 days'`
  if (done.length === 0) return []
  const time = await listTaskTime(done.map((t) => t.id))
  const actual = taskActualMinutes(time.blocks, time.focus, enabled.includes("timelog") ? time.entries : [])
  return done
    .map((t) => ({ categoryId: t.categoryId, estimate: t.estimateMinutes, actual: actual.get(t.id) ?? 0 }))
    .filter((s) => s.actual > 0)
}
