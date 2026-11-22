import "server-only"
import { z } from "zod"
import { getSql } from "@/lib/db"
import { UserError } from "@/lib/action"
import { defineCommand } from "@/lib/commands"
import { id, instant, optionalId, optionalText, title } from "@/lib/schemas"

const MAX_BLOCK_MS = 24 * 60 * 60_000

export const span = z
  .object({ startsAt: instant, endsAt: instant })
  .refine((b) => b.endsAt > b.startsAt, { message: "End time must be after the start." })
  .refine((b) => b.endsAt.getTime() - b.startsAt.getTime() <= MAX_BLOCK_MS, { message: "A block can be at most 24 hours." })

export const blockStatus = z.enum(["planned", "done", "partial", "skipped"])
const actualMinutes = z.number().int().min(0).max(24 * 60).nullable().optional().transform((v) => v ?? null)

const blockFields = z.object({
  title: title(),
  categoryId: optionalId,
  taskId: optionalId,
  notes: optionalText,
  status: blockStatus.default("planned"),
  actualMinutes,
})

export const blockInput = z.intersection(span, blockFields)
export type BlockInput = z.input<typeof blockInput>

export const createBlock = defineCommand({
  name: "planner.createBlock",
  title: "Plan a time block",
  description: "Adds a block of planned time. Times are ISO 8601 instants; a block is at most 24 hours.",
  kind: "write",
  input: blockInput,
  run: async (b) => {
    const [row] = await getSql()<{ id: string }[]>`
      insert into time_blocks (starts_at, ends_at, title, category_id, task_id, notes, status, actual_minutes)
      values (${b.startsAt}, ${b.endsAt}, ${b.title}, ${b.categoryId}, ${b.taskId}, ${b.notes}, ${b.status}, ${b.actualMinutes})
      returning id`
    return row.id
  },
})

export const updateBlock = defineCommand({
  name: "planner.updateBlock",
  title: "Edit a time block",
  description: "Replaces a block's times, title, category, task, notes and status.",
  kind: "write",
  input: z.intersection(blockInput, z.object({ id })),
  run: async (b) => {
    await getSql()`
      update time_blocks set
        starts_at = ${b.startsAt}, ends_at = ${b.endsAt}, title = ${b.title},
        category_id = ${b.categoryId}, task_id = ${b.taskId}, notes = ${b.notes},
        status = ${b.status}, actual_minutes = ${b.actualMinutes}
      where id = ${b.id}`
    return null
  },
})

export const moveBlock = defineCommand({
  name: "planner.moveBlock",
  title: "Move or resize a time block",
  description: "Changes only when a block starts and ends.",
  feature: "planner",
  kind: "write",
  input: z.intersection(span, z.object({ id })),
  run: async (b) => {
    await getSql()`update time_blocks set starts_at = ${b.startsAt}, ends_at = ${b.endsAt} where id = ${b.id}`
    return null
  },
})

export const setBlockStatus = defineCommand({
  name: "planner.setBlockStatus",
  title: "Mark how a block went",
  description: "Marks a block planned, done, partial or skipped. Actual minutes apply to done and partial only.",
  kind: "write",
  input: z.object({ id, status: blockStatus, actualMinutes }),
  run: async ({ id: blockId, status, actualMinutes: minutes }) => {
    const actual = status === "done" || status === "partial" ? minutes : null
    await getSql()`update time_blocks set status = ${status}, actual_minutes = ${actual} where id = ${blockId}`
    return null
  },
})

export const scheduleTask = defineCommand({
  name: "planner.scheduleTask",
  title: "Give a task a time",
  description: "Creates a block for a task starting at the given instant, using the task's title, category and estimate (30 minutes if none).",
  feature: "planner",
  kind: "write",
  input: z.object({ taskId: id, startsAt: instant }),
  run: async ({ taskId, startsAt }) => {
    const sql = getSql()
    const [task] = await sql<{ title: string; categoryId: string | null; estimateMinutes: number | null }[]>`
      select title, category_id, estimate_minutes from tasks where id = ${taskId}`
    if (!task) throw new UserError("That task no longer exists.")
    const end = new Date(startsAt.getTime() + (task.estimateMinutes ?? 30) * 60_000)
    const [row] = await sql<{ id: string }[]>`
      insert into time_blocks (starts_at, ends_at, title, category_id, task_id)
      values (${startsAt}, ${end}, ${task.title}, ${task.categoryId}, ${taskId})
      returning id`
    return row.id
  },
})

export const deleteBlock = defineCommand({
  name: "planner.deleteBlock",
  title: "Delete a time block",
  description: "Permanently deletes a planned block.",
  kind: "destructive",
  input: z.object({ id }),
  run: async ({ id: blockId }) => {
    await getSql()`delete from time_blocks where id = ${blockId}`
    return null
  },
})

export const PLANNER_COMMANDS = [createBlock, updateBlock, moveBlock, setBlockStatus, scheduleTask, deleteBlock]
