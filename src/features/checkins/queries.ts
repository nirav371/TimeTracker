import "server-only"
import { readSql } from "@/lib/db"
import type { CheckIn } from "@/lib/wellbeing"

/** Check-ins inside [start, end), oldest first. */
export async function listCheckins(start: Date, end: Date): Promise<CheckIn[]> {
  const sql = await readSql()
  return sql<CheckIn[]>`select id, at, feeling, energy from checkins where at >= ${start} and at < ${end} order by at`
}
