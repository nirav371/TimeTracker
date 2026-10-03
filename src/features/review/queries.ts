import "server-only"
import { readSql } from "@/lib/db"
import type { Review, ReviewPeriod } from "@/lib/types"

const columns = "id, period, period_start, rating, wins, improve, notes"

export async function getReview(period: ReviewPeriod, periodStart: string): Promise<Review | null> {
  const sql = await readSql()
  const [row] = await sql<Review[]>`
    select ${sql.unsafe(columns)} from reviews where period = ${period} and period_start = ${periodStart}::date`
  return row ?? null
}

export async function listReviews(limit = 30): Promise<Review[]> {
  const sql = await readSql()
  return sql<Review[]>`select ${sql.unsafe(columns)} from reviews order by period_start desc, period limit ${limit}`
}
