import "server-only"
import { z } from "zod"
import { getSql } from "@/lib/db"
import { defineCommand } from "@/lib/commands"
import { id, optionalDate, optionalId, optionalMinutes, optionalText, title } from "@/lib/schemas"

export const taskFields = z.object({
  title: title(),
  notes: optionalText,
  categoryId: optionalId,
  priority: z.number().int().min(1).max(4).default(3),
  dueDate: optionalDate,
  estimateMinutes: optionalMinutes,
})

export type TaskInput = z.input<typeof taskFields>

export const createTask = defineCommand({
  name: "tasks.create",
  title: "Create a task",
  description: "Adds a task. Priority 1 and 2 mean important (P1 most), 3 normal, 4 someday; urgency comes from the due date (yyyy-MM-dd). Estimate is in minutes.",
  feature: "tasks",
  kind: "write",
  input: taskFields,
  run: async (t) => {
    const [row] = await getSql()<{ id: string }[]>`
      insert into tasks (title, notes, category_id, priority, due_date, estimate_minutes)
      values (${t.title}, ${t.notes}, ${t.categoryId}, ${t.priority}, ${t.dueDate}, ${t.estimateMinutes})
      returning id`
    return row.id
  },
})

export const updateTask = defineCommand({
  name: "tasks.update",
  title: "Edit a task",
  description: "Replaces a task's title, notes, category, priority, due date and estimate.",
  feature: "tasks",
  kind: "write",
  input: taskFields.extend({ id }),
  run: async (t) => {
    await getSql()`
      update tasks set title = ${t.title}, notes = ${t.notes}, category_id = ${t.categoryId},
        priority = ${t.priority}, due_date = ${t.dueDate}, estimate_minutes = ${t.estimateMinutes}
      where id = ${t.id}`
    return null
  },
})

export const setTaskStatus = defineCommand({
  name: "tasks.setStatus",
  title: "Start, pause or complete a task",
  description: "Sets a task to todo, doing (in progress) or done. Completing records the time.",
  feature: "tasks",
  kind: "write",
  input: z.object({ id, status: z.enum(["todo", "doing", "done"]) }),
  run: async ({ id: taskId, status }) => {
    await getSql()`
      update tasks set status = ${status},
        completed_at = case when ${status} = 'done' then coalesce(completed_at, now()) else null end
      where id = ${taskId}`
    return null
  },
})

export const letGoTask = defineCommand({
  name: "tasks.letGo",
  title: "Let a task go",
  description:
    "Lets a task go on purpose (letGo true): it leaves every open list but isn't deleted, and can be brought back (letGo false). Use for tasks you no longer mean to do.",
  feature: "tasks",
  kind: "write",
  input: z.object({ id, letGo: z.boolean() }),
  run: async ({ id: taskId, letGo }) => {
    await getSql()`update tasks set let_go_at = ${letGo ? new Date() : null} where id = ${taskId}`
    return null
  },
})

export const deleteTask = defineCommand({
  name: "tasks.delete",
  title: "Delete a task",
  description: "Permanently deletes a task. Time blocks linked to it are kept.",
  feature: "tasks",
  kind: "destructive",
  input: z.object({ id }),
  run: async ({ id: taskId }) => {
    await getSql()`delete from tasks where id = ${taskId}`
    return null
  },
})

export const TASK_COMMANDS = [createTask, updateTask, setTaskStatus, deleteTask, letGoTask]
