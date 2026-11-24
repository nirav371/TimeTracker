import "server-only"
import type postgres from "postgres"
import { z } from "zod"
import { getSql } from "@/lib/db"
import { UserError } from "@/lib/action"
import { defineCommand } from "@/lib/commands"
import { id, instant, optionalId, optionalText, title } from "@/lib/schemas"

// The time log. One timer runs at a time; entries can also be added later or
// filled into a gap. A task's category is used when no category is picked.

const what = {
  title: title("What you did"),
  categoryId: optionalId,
  taskId: optionalId,
}

const DAY_MS = 24 * 60 * 60_000
/** A little slack for clocks that disagree by a minute or two. */
const FUTURE_SLACK_MS = 5 * 60_000


/** Stops the running timer. Under a minute is dropped as a mis-tap. Returns the minutes kept. */
async function stopRunning(sql: postgres.TransactionSql): Promise<number | null> {
  await sql`delete from time_entries where ended_at is null and started_at > now() - interval '1 minute'`
  const [row] = await sql<{ minutes: number }[]>`
    update time_entries set ended_at = now() where ended_at is null
    returning round(extract(epoch from (ended_at - started_at)) / 60)::int as minutes`
  return row?.minutes ?? null
}

export const startTimer = defineCommand({
  name: "timelog.start",
  title: "Start the timer",
  description:
    "Starts timing what you're doing right now: a short title, and optionally a category and a task. A timer that's already running stops first, so only one runs at a time.",
  feature: "timelog",
  kind: "write",
  input: z.object(what),
  run: async (e) =>
    getSql().begin(async (tx) => {
      await stopRunning(tx)
      const [row] = await tx<{ id: string }[]>`
        insert into time_entries (title, category_id, task_id, started_at, source)
        values (${e.title},
                coalesce(${e.categoryId}::uuid, (select category_id from tasks where id = ${e.taskId}::uuid)),
                ${e.taskId}, now(), 'timer')
        returning id`
      return row.id
    }),
})

export const stopTimer = defineCommand({
  name: "timelog.stop",
  title: "Stop the timer",
  description: "Stops the running timer and keeps the time. Less than a minute is discarded. Returns the minutes kept, or null.",
  feature: "timelog",
  kind: "write",
  input: z.object({}),
  run: async () => getSql().begin((tx) => stopRunning(tx)),
})

export const entryInput = z
  .object({ ...what, note: optionalText, source: z.enum(["manual", "gap"]).default("manual"), startedAt: instant, endedAt: instant })
  .refine((e) => e.endedAt > e.startedAt, { message: "End after it starts." })
  .refine((e) => e.endedAt.getTime() - e.startedAt.getTime() <= DAY_MS, { message: "An entry can be at most 24 hours. Split longer ones." })
  .refine((e) => e.endedAt.getTime() <= Date.now() + FUTURE_SLACK_MS, { message: "That hasn't happened yet. Plan it in the Planner instead." })

export const addEntry = defineCommand({
  name: "timelog.add",
  title: "Log time",
  description:
    "Adds time you already spent: what, when it started and ended (instants), optional category, task and note. Use source 'gap' when filling an untracked stretch of the day.",
  feature: "timelog",
  kind: "write",
  input: entryInput,
  run: async (e) => {
    const [row] = await getSql()<{ id: string }[]>`
      insert into time_entries (title, category_id, task_id, started_at, ended_at, note, source)
      values (${e.title},
              coalesce(${e.categoryId}::uuid, (select category_id from tasks where id = ${e.taskId}::uuid)),
              ${e.taskId}, ${e.startedAt}, ${e.endedAt}, ${e.note}, ${e.source})
      returning id`
    return row.id
  },
})

export const updateEntry = defineCommand({
  name: "timelog.update",
  title: "Edit logged time",
  description:
    "Changes a time-log entry: what, category, task, note, start and end. For the running timer, leave the end empty to keep it running, or give one to stop it there.",
  feature: "timelog",
  kind: "write",
  input: z
    .object({ id, ...what, note: optionalText, startedAt: instant, endedAt: instant.nullable() })
    .refine((e) => e.endedAt === null || e.endedAt > e.startedAt, { message: "End after it starts." })
    .refine((e) => e.endedAt === null || e.endedAt.getTime() - e.startedAt.getTime() <= DAY_MS, { message: "An entry can be at most 24 hours." })
    .refine((e) => (e.endedAt ?? e.startedAt).getTime() <= Date.now() + FUTURE_SLACK_MS, { message: "That hasn't happened yet." }),
  run: async (e) => {
    // Only the running entry may stay open.
    const rows = await getSql()`
      update time_entries set
        title = ${e.title},
        category_id = ${e.categoryId},
        task_id = ${e.taskId},
        note = ${e.note},
        started_at = ${e.startedAt},
        ended_at = ${e.endedAt}
      where id = ${e.id} and (${e.endedAt}::timestamptz is not null or ended_at is null)`
    if (rows.count === 0) throw new UserError("Give it an end time. Only the running timer can be left open.")
    return null
  },
})

export const deleteEntry = defineCommand({
  name: "timelog.delete",
  title: "Delete logged time",
  description: "Removes one time-log entry for good.",
  feature: "timelog",
  kind: "destructive",
  input: z.object({ id }),
  run: async ({ id: entryId }) => {
    await getSql()`delete from time_entries where id = ${entryId}`
    return null
  },
})

export const TIMELOG_COMMANDS = [startTimer, stopTimer, addEntry, updateEntry, deleteEntry]
