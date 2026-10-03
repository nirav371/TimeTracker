"use server"

import { z } from "zod"
import { getSql } from "@/lib/db"
import { runAction } from "@/lib/action"
import { instant, optionalId } from "@/lib/schemas"

const sessionInput = z
  .object({
    taskId: optionalId,
    categoryId: optionalId,
    startedAt: instant,
    endedAt: instant,
    plannedMinutes: z.number().int().min(1).max(180),
    kind: z.enum(["focus", "break"]),
    completed: z.boolean(),
  })
  .refine((s) => s.endedAt >= s.startedAt, { message: "Session ends before it starts." })
  .refine((s) => s.endedAt.getTime() - s.startedAt.getTime() <= 4 * 60 * 60_000, { message: "Session is too long." })

export async function saveFocusSession(input: z.input<typeof sessionInput>) {
  return runAction(async () => {
    const s = sessionInput.parse(input)
    const sql = getSql()
    // A task's own category wins when none was picked for the session.
    await sql`
      insert into focus_sessions (task_id, category_id, started_at, ended_at, planned_minutes, kind, completed)
      values (${s.taskId},
              coalesce(${s.categoryId}::uuid, (select category_id from tasks where id = ${s.taskId}::uuid)),
              ${s.startedAt}, ${s.endedAt}, ${s.plannedMinutes}, ${s.kind}, ${s.completed})`
    return null
  })
}
