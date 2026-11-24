import "server-only"
import { z } from "zod"
import { getSql } from "@/lib/db"
import { defineCommand } from "@/lib/commands"
import { id, instant, optionalId } from "@/lib/schemas"

export const sessionInput = z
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

export const saveFocusSession = defineCommand({
  name: "focus.saveSession",
  title: "Record a focus session",
  description: "Saves a finished (or stopped-early) focus session with its start and end instants, optionally linked to a task or category.",
  feature: "focus",
  kind: "write",
  input: sessionInput,
  run: async (s) => {
    // A task's own category wins when none was picked for the session.
    const [row] = await getSql()<{ id: string }[]>`
      insert into focus_sessions (task_id, category_id, started_at, ended_at, planned_minutes, kind, completed)
      values (${s.taskId},
              coalesce(${s.categoryId}::uuid, (select category_id from tasks where id = ${s.taskId}::uuid)),
              ${s.startedAt}, ${s.endedAt}, ${s.plannedMinutes}, ${s.kind}, ${s.completed})
      returning id`
    return row.id
  },
})

export const rateFocusSession = defineCommand({
  name: "focus.rateSession",
  title: "Rate a focus session",
  description: "Records how focused a session felt: 1 scattered, 2 okay, 3 deep. It feeds \"your best hours\".",
  feature: "focus",
  kind: "write",
  input: z.object({ id, quality: z.number().int().min(1).max(3) }),
  run: async ({ id: sessionId, quality }) => {
    await getSql()`update focus_sessions set quality = ${quality} where id = ${sessionId}`
    return null
  },
})

export const FOCUS_COMMANDS = [saveFocusSession, rateFocusSession]
