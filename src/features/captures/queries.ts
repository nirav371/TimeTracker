import "server-only"
import { cache } from "react"
import { readSql } from "@/lib/db"
import type { Capture, CaptureKind } from "@/lib/captures"

const columns = "id, text, kind, task_id, remind_at, reminded_at, done_at, pinned, created_at"

/** Inbox items (newest first) or notes (pinned, then recently edited). */
export async function listCaptures(kind: Exclude<CaptureKind, "reminder">): Promise<Capture[]> {
  const sql = await readSql()
  return kind === "note"
    ? sql<Capture[]>`select ${sql.unsafe(columns)} from captures where kind = 'note' order by pinned desc, updated_at desc`
    : sql<Capture[]>`select ${sql.unsafe(columns)} from captures where kind = 'inbox' order by created_at desc`
}

/** Reminders not yet done, soonest first. With `withinHours`, only those due by then. */
export const listOpenReminders = cache(async (withinHours?: number): Promise<Capture[]> => {
  const sql = await readSql()
  const until = withinHours ? new Date(Date.now() + withinHours * 3_600_000) : null
  return sql<Capture[]>`
    select ${sql.unsafe(columns)} from captures
    where remind_at is not null and done_at is null and (${until}::timestamptz is null or remind_at <= ${until}::timestamptz)
    order by remind_at`
})

/** How much is waiting in the inbox, and since when. */
export const inboxSummary = cache(async (): Promise<{ count: number; oldest: Date | null }> => {
  const sql = await readSql()
  const [row] = await sql<{ count: number; oldest: Date | null }[]>`
    select count(*)::int as count, min(created_at) as oldest from captures where kind = 'inbox'`
  return row
})
