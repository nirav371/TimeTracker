import "server-only"
import { z } from "zod"
import { UserError } from "@/lib/action"
import { splitCapture } from "@/lib/captures"
import { getSql } from "@/lib/db"
import { defineCommand } from "@/lib/commands"
import { id, instant, optionalDate, optionalId } from "@/lib/schemas"

const text = z.string().trim().min(1, { message: "Write something first." }).max(4000, { message: "That's too long for one capture." })
const optionalInstant = instant.nullable().optional().transform((v) => v ?? null)

// ── Capture and sort ────────────────────────────────────────────────────────

export const createCapture = defineCommand({
  name: "captures.create",
  title: "Capture something",
  description:
    "Writes something down: into the inbox to sort later (default), as a note to keep, or as a reminder (needs remindAt, an ISO time). A reminder can point at a task with taskId.",
  feature: "capture",
  kind: "write",
  input: z
    .object({ text, kind: z.enum(["inbox", "note", "reminder"]).default("inbox"), remindAt: optionalInstant, taskId: optionalId })
    .refine((c) => c.kind !== "reminder" || c.remindAt, { message: "Pick when to be reminded.", path: ["remindAt"] }),
  run: async (c) => {
    const [row] = await getSql()<{ id: string }[]>`
      insert into captures (text, kind, remind_at, task_id) values (${c.text}, ${c.kind}, ${c.remindAt}, ${c.taskId}) returning id`
    return row.id
  },
})

export const updateCapture = defineCommand({
  name: "captures.update",
  title: "Edit a capture or note",
  description: "Replaces the text of an inbox item, note or reminder.",
  feature: "capture",
  kind: "write",
  input: z.object({ id, text }),
  run: async ({ id: captureId, text: body }) => {
    await getSql()`update captures set text = ${body}, updated_at = now() where id = ${captureId}`
    return null
  },
})

export const keepAsNote = defineCommand({
  name: "captures.keepAsNote",
  title: "Keep a capture as a note",
  description: "Moves an inbox item into Notes (or a note back to the inbox with toInbox).",
  feature: "capture",
  kind: "write",
  input: z.object({ id, toInbox: z.boolean().default(false) }),
  run: async ({ id: captureId, toInbox }) => {
    await getSql()`update captures set kind = ${toInbox ? "inbox" : "note"}, updated_at = now() where id = ${captureId} and kind <> 'reminder'`
    return null
  },
})

export const captureToTask = defineCommand({
  name: "captures.toTask",
  title: "Turn a capture into a task",
  description:
    "Makes a task from an inbox item or note (first line becomes the title, the rest the notes), optionally due on dueDate (yyyy-MM-dd). The capture is removed, unless it has a pending reminder, which then points at the new task.",
  feature: "capture",
  kind: "write",
  input: z.object({ id, dueDate: optionalDate }),
  run: async ({ id: captureId, dueDate }) => {
    return getSql().begin(async (tx) => {
      const [c] = await tx<{ text: string; remindAt: Date | null; doneAt: Date | null }[]>`
        select text, remind_at, done_at from captures where id = ${captureId} for update`
      if (!c) throw new UserError("That capture no longer exists.")
      const { title, notes } = splitCapture(c.text)
      const [task] = await tx<{ id: string }[]>`
        insert into tasks (title, notes, due_date) values (${title}, ${notes}, ${dueDate}) returning id`
      if (c.remindAt && !c.doneAt) {
        await tx`update captures set kind = 'reminder', task_id = ${task.id}, text = ${title}, updated_at = now() where id = ${captureId}`
      } else {
        await tx`delete from captures where id = ${captureId}`
      }
      return task.id
    })
  },
})

export const setCapturePinned = defineCommand({
  name: "captures.setPinned",
  title: "Pin or unpin a note",
  description: "Pinned notes stay at the top of Notes.",
  feature: "capture",
  kind: "write",
  input: z.object({ id, pinned: z.boolean() }),
  run: async ({ id: captureId, pinned }) => {
    await getSql()`update captures set pinned = ${pinned} where id = ${captureId}`
    return null
  },
})

export const deleteCapture = defineCommand({
  name: "captures.delete",
  title: "Delete a capture, note or reminder",
  description: "Deletes an inbox item, note or reminder for good. Tasks it was turned into are kept.",
  feature: "capture",
  kind: "destructive",
  input: z.object({ id }),
  run: async ({ id: captureId }) => {
    await getSql()`delete from captures where id = ${captureId}`
    return null
  },
})

// ── Reminders ───────────────────────────────────────────────────────────────

export const setReminder = defineCommand({
  name: "reminders.set",
  title: "Set or clear a reminder",
  description: "Sets when to be reminded about an inbox item, note or reminder (remindAt, an ISO time), or clears it with null.",
  feature: "reminders",
  kind: "write",
  input: z.object({ id, remindAt: optionalInstant }),
  run: async ({ id: captureId, remindAt }) => {
    // A stand-alone reminder without a time goes back to the inbox rather than vanishing.
    await getSql()`
      update captures set remind_at = ${remindAt}, reminded_at = null, done_at = null, updated_at = now(),
        kind = case when ${remindAt}::timestamptz is null and kind = 'reminder' then 'inbox' else kind end
      where id = ${captureId}`
    return null
  },
})

export const remindAboutTask = defineCommand({
  name: "reminders.forTask",
  title: "Remind me about a task",
  description: "Creates a reminder for a task at remindAt (an ISO time). It shows the task's title.",
  feature: "reminders",
  kind: "write",
  input: z.object({ taskId: id, remindAt: instant }),
  run: async ({ taskId, remindAt }) => {
    const [row] = await getSql()<{ id: string }[]>`
      insert into captures (text, kind, remind_at, task_id)
      select title, 'reminder', ${remindAt}, id from tasks where id = ${taskId}
      returning id`
    if (!row) throw new UserError("That task no longer exists.")
    return row.id
  },
})

export const completeReminder = defineCommand({
  name: "reminders.done",
  title: "Mark a reminder done",
  description: "Finishes a reminder so it stops showing. Inbox items and notes keep their text.",
  feature: "reminders",
  kind: "write",
  input: z.object({ id }),
  run: async ({ id: captureId }) => {
    await getSql()`update captures set done_at = now(), updated_at = now() where id = ${captureId}`
    return null
  },
})

export const snoozeReminder = defineCommand({
  name: "reminders.snooze",
  title: "Snooze a reminder",
  description: "Moves a reminder later by a number of minutes (5 to 10080) from now.",
  feature: "reminders",
  kind: "write",
  input: z.object({ id, minutes: z.number().int().min(5).max(7 * 24 * 60) }),
  run: async ({ id: captureId, minutes }) => {
    await getSql()`
      update captures set remind_at = now() + make_interval(mins => ${minutes}), done_at = null, updated_at = now()
      where id = ${captureId}`
    return null
  },
})

export const markReminderShown = defineCommand({
  name: "reminders.shown",
  title: "Note that a reminder was shown",
  description: "Records that a reminder popped up, so it doesn't pop up again until it is snoozed or rescheduled.",
  feature: "reminders",
  kind: "write",
  input: z.object({ id }),
  run: async ({ id: captureId }) => {
    await getSql()`update captures set reminded_at = now() where id = ${captureId}`
    return null
  },
})

export const CAPTURE_COMMANDS = [
  createCapture,
  updateCapture,
  keepAsNote,
  captureToTask,
  setCapturePinned,
  deleteCapture,
  setReminder,
  remindAboutTask,
  completeReminder,
  snoozeReminder,
  markReminderShown,
]
