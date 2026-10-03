"use server"

import { z } from "zod"
import { getSql } from "@/lib/db"
import { runAction } from "@/lib/action"
import { id, optionalDate, optionalId, optionalMinutes, optionalText, title } from "@/lib/schemas"

const taskInput = z.object({
  title: title(),
  notes: optionalText,
  categoryId: optionalId,
  priority: z.number().int().min(1).max(4).default(3),
  dueDate: optionalDate,
  estimateMinutes: optionalMinutes,
})

export type TaskInput = z.input<typeof taskInput>

export async function createTask(input: TaskInput) {
  return runAction(async () => {
    const t = taskInput.parse(input)
    await getSql()`
      insert into tasks (title, notes, category_id, priority, due_date, estimate_minutes)
      values (${t.title}, ${t.notes}, ${t.categoryId}, ${t.priority}, ${t.dueDate}, ${t.estimateMinutes})`
    return null
  })
}

export async function updateTask(taskId: string, input: TaskInput) {
  return runAction(async () => {
    const t = taskInput.parse(input)
    await getSql()`
      update tasks set title = ${t.title}, notes = ${t.notes}, category_id = ${t.categoryId},
        priority = ${t.priority}, due_date = ${t.dueDate}, estimate_minutes = ${t.estimateMinutes}
      where id = ${id.parse(taskId)}`
    return null
  })
}

export async function setTaskStatus(taskId: string, status: "todo" | "doing" | "done") {
  return runAction(async () => {
    const s = z.enum(["todo", "doing", "done"]).parse(status)
    await getSql()`
      update tasks set status = ${s},
        completed_at = case when ${s} = 'done' then coalesce(completed_at, now()) else null end
      where id = ${id.parse(taskId)}`
    return null
  })
}

export async function deleteTask(taskId: string) {
  return runAction(async () => {
    await getSql()`delete from tasks where id = ${id.parse(taskId)}`
    return null
  })
}
