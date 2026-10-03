"use server"

import { z } from "zod"
import { getSql } from "@/lib/db"
import { runAction } from "@/lib/action"
import { id, instant, optionalId, optionalText, title } from "@/lib/schemas"

const MAX_BLOCK_MS = 24 * 60 * 60_000

const span = z
  .object({ startsAt: instant, endsAt: instant })
  .refine((b) => b.endsAt > b.startsAt, { message: "End time must be after the start." })
  .refine((b) => b.endsAt.getTime() - b.startsAt.getTime() <= MAX_BLOCK_MS, { message: "A block can be at most 24 hours." })

const status = z.enum(["planned", "done", "partial", "skipped"])
const actualMinutes = z.number().int().min(0).max(24 * 60).nullable().optional().transform((v) => v ?? null)

const blockInput = z.intersection(
  span,
  z.object({
    title: title(),
    categoryId: optionalId,
    taskId: optionalId,
    notes: optionalText,
    status: status.default("planned"),
    actualMinutes,
  }),
)

export type BlockInput = z.input<typeof blockInput>

export async function createBlock(input: BlockInput) {
  return runAction(async () => {
    const b = blockInput.parse(input)
    await getSql()`
      insert into time_blocks (starts_at, ends_at, title, category_id, task_id, notes, status, actual_minutes)
      values (${b.startsAt}, ${b.endsAt}, ${b.title}, ${b.categoryId}, ${b.taskId}, ${b.notes}, ${b.status}, ${b.actualMinutes})`
    return null
  })
}

export async function updateBlock(blockId: string, input: BlockInput) {
  return runAction(async () => {
    const b = blockInput.parse(input)
    await getSql()`
      update time_blocks set
        starts_at = ${b.startsAt}, ends_at = ${b.endsAt}, title = ${b.title},
        category_id = ${b.categoryId}, task_id = ${b.taskId}, notes = ${b.notes},
        status = ${b.status}, actual_minutes = ${b.actualMinutes}
      where id = ${id.parse(blockId)}`
    return null
  })
}

export async function moveBlock(blockId: string, startsAt: string, endsAt: string) {
  return runAction(async () => {
    const s = span.parse({ startsAt, endsAt })
    await getSql()`update time_blocks set starts_at = ${s.startsAt}, ends_at = ${s.endsAt} where id = ${id.parse(blockId)}`
    return null
  })
}

export async function setBlockStatus(blockId: string, next: z.input<typeof status>, minutes?: number | null) {
  return runAction(async () => {
    const st = status.parse(next)
    const actual = st === "done" || st === "partial" ? actualMinutes.parse(minutes) : null
    await getSql()`update time_blocks set status = ${st}, actual_minutes = ${actual} where id = ${id.parse(blockId)}`
    return null
  })
}

/** Creates a block for a task, using its title, category and estimate. */
export async function scheduleTask(taskId: string, startsAt: string) {
  return runAction(async () => {
    const sql = getSql()
    const start = instant.parse(startsAt)
    const [task] = await sql<{ title: string; categoryId: string | null; estimateMinutes: number | null }[]>`
      select title, category_id, estimate_minutes from tasks where id = ${id.parse(taskId)}`
    if (!task) throw new Error("Task not found")
    const end = new Date(start.getTime() + (task.estimateMinutes ?? 30) * 60_000)
    await sql`
      insert into time_blocks (starts_at, ends_at, title, category_id, task_id)
      values (${start}, ${end}, ${task.title}, ${task.categoryId}, ${taskId})`
    return null
  })
}

export async function deleteBlock(blockId: string) {
  return runAction(async () => {
    await getSql()`delete from time_blocks where id = ${id.parse(blockId)}`
    return null
  })
}
