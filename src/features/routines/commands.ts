import "server-only"
import { z } from "zod"
import { getSql } from "@/lib/db"
import { UserError } from "@/lib/action"
import { defineCommand } from "@/lib/commands"
import { clock, daysOfWeek, id, instant, isoDate, optionalId, orderedIds, title } from "@/lib/schemas"
import { resolveFeatures } from "@/lib/features"
import { parseClock, rangeBounds } from "@/lib/time"
import { routineSchedule } from "./schedule"

export const routineFields = z.object({
  name: title("Name"),
  daysOfWeek,
  defaultStart: clock,
  /** A nudge at the start time. Left out: on for a new routine, unchanged for an edit. */
  remind: z.boolean().optional(),
})
export const stepFields = z.object({
  title: title(),
  durationMin: z.number().int().min(1).max(24 * 60),
  gapBeforeMin: z.number().int().min(0).max(24 * 60).default(0),
  categoryId: optionalId,
  /** A habit to tick off when this step is done in the player. */
  habitId: optionalId,
})

export type RoutineInput = z.input<typeof routineFields>
export type RoutineItemInput = z.input<typeof stepFields>

export const createRoutine = defineCommand({
  name: "routines.create",
  title: "Create a routine",
  description: "Adds a routine: a named sequence of steps usually done on certain weekdays from a default start time (HH:MM), with a reminder at that time unless remind is false.",
  feature: "routines",
  kind: "write",
  input: routineFields,
  run: async (r) => {
    const [row] = await getSql()<{ id: string }[]>`
      insert into routines (name, days_of_week, default_start, remind)
      values (${r.name}, ${r.daysOfWeek}::smallint[], ${r.defaultStart}::time, ${r.remind ?? true})
      returning id`
    return row.id
  },
})

export const updateRoutine = defineCommand({
  name: "routines.update",
  title: "Edit a routine",
  description: "Replaces a routine's name, weekdays and default start time, and optionally whether it reminds you at that time.",
  feature: "routines",
  kind: "write",
  input: routineFields.extend({ id }),
  run: async (r) => {
    await getSql()`
      update routines set name = ${r.name}, days_of_week = ${r.daysOfWeek}::smallint[], default_start = ${r.defaultStart}::time,
        remind = coalesce(${r.remind ?? null}::boolean, remind)
      where id = ${r.id}`
    return null
  },
})

export const deleteRoutine = defineCommand({
  name: "routines.delete",
  title: "Delete a routine",
  description: "Deletes a routine and its steps. Blocks already planned from it are kept.",
  feature: "routines",
  kind: "destructive",
  input: z.object({ id }),
  run: async ({ id: routineId }) => {
    await getSql()`delete from routines where id = ${routineId}`
    return null
  },
})

export const addRoutineStep = defineCommand({
  name: "routines.addStep",
  title: "Add a step to a routine",
  description: "Appends a step with a duration and an optional gap before it, in minutes.",
  feature: "routines",
  kind: "write",
  input: stepFields.extend({ routineId: id }),
  run: async (i) => {
    await getSql()`
      insert into routine_items (routine_id, title, duration_min, gap_before_min, category_id, habit_id, sort_order)
      values (${i.routineId}, ${i.title}, ${i.durationMin}, ${i.gapBeforeMin}, ${i.categoryId}, ${i.habitId},
              (select coalesce(max(sort_order), 0) + 1 from routine_items where routine_id = ${i.routineId}))`
    return null
  },
})

export const updateRoutineStep = defineCommand({
  name: "routines.updateStep",
  title: "Edit a routine step",
  description: "Replaces a step's title, duration, gap, category and the habit it ticks off (or null).",
  feature: "routines",
  kind: "write",
  input: stepFields.extend({ id }),
  run: async (i) => {
    await getSql()`
      update routine_items set title = ${i.title}, duration_min = ${i.durationMin},
        gap_before_min = ${i.gapBeforeMin}, category_id = ${i.categoryId}, habit_id = ${i.habitId}
      where id = ${i.id}`
    return null
  },
})

export const deleteRoutineStep = defineCommand({
  name: "routines.deleteStep",
  title: "Remove a routine step",
  description: "Removes one step from a routine.",
  feature: "routines",
  kind: "destructive",
  input: z.object({ id }),
  run: async ({ id: stepId }) => {
    await getSql()`delete from routine_items where id = ${stepId}`
    return null
  },
})

export const moveRoutineStep = defineCommand({
  name: "routines.moveStep",
  title: "Reorder a routine step",
  description: "Moves a step one place up (-1) or down (1).",
  feature: "routines",
  kind: "write",
  input: z.object({ id, direction: z.union([z.literal(-1), z.literal(1)]) }),
  run: async ({ id: stepId, direction }) => {
    await getSql().begin(async (tx) => {
      const items = await tx<{ id: string }[]>`
        select id from routine_items
        where routine_id = (select routine_id from routine_items where id = ${stepId})
        order by sort_order, title`
      const i = items.findIndex((r) => r.id === stepId)
      const j = i + direction
      if (i < 0 || j < 0 || j >= items.length) return
      const order = items.map((r) => r.id)
      ;[order[i], order[j]] = [order[j], order[i]]
      for (const [n, rowId] of order.entries()) await tx`update routine_items set sort_order = ${n + 1} where id = ${rowId}`
    })
    return null
  },
})

export const reorderRoutineSteps = defineCommand({
  name: "routines.reorderSteps",
  title: "Reorder a routine's steps",
  description: "Puts a routine's steps in the given order (step ids, first to last). Steps run back to back in this order.",
  feature: "routines",
  kind: "write",
  input: z.object({ routineId: id, ids: orderedIds }),
  run: async ({ routineId, ids }) => {
    await getSql()`
      update routine_items i set sort_order = o.pos
      from unnest(${ids}::uuid[]) with ordinality as o(id, pos)
      where i.id = o.id and i.routine_id = ${routineId}`
    return null
  },
})

export const applyRoutine = defineCommand({
  name: "routines.apply",
  title: "Apply a routine to a day",
  description: "Turns a routine into time blocks on a date (yyyy-MM-dd), back to back from a start time (HH:MM). Refused if it is already on that day.",
  feature: "routines",
  kind: "write",
  input: z.object({ routineId: id, date: isoDate, start: clock }),
  run: async ({ routineId, date, start }) => {
    const startMin = parseClock(start)
    return getSql().begin(async (tx) => {
      const [{ timezone }] = await tx<{ timezone: string }[]>`select timezone from settings where id = 1`
      const items = await tx<{ title: string; durationMin: number; gapBeforeMin: number; categoryId: string | null }[]>`
        select title, duration_min, gap_before_min, category_id from routine_items
        where routine_id = ${routineId} order by sort_order, title`
      if (items.length === 0) throw new UserError("Add some steps to this routine first.")

      const { start: dayStart, end: dayEnd } = rangeBounds(date, date, timezone)
      const [existing] = await tx<{ n: number }[]>`
        select count(*)::int as n from time_blocks
        where routine_id = ${routineId} and starts_at >= ${dayStart} and starts_at < ${dayEnd}`
      if (existing.n > 0) throw new UserError("This routine is already on that day. Delete those blocks first to re-apply it.")

      for (const b of routineSchedule(items, date, startMin, timezone)) {
        await tx`
          insert into time_blocks (starts_at, ends_at, title, category_id, routine_id)
          values (${b.startsAt}, ${b.endsAt}, ${b.title}, ${b.categoryId}, ${routineId})`
      }
      return items.length
    })
  },
})

export const logRoutineRun = defineCommand({
  name: "routines.logRun",
  title: "Log a routine run",
  description:
    "Records playing a routine: when it started and ended (instants), how many steps were done and skipped, and whether it was finished. With the time log on, the run also counts as tracked time.",
  feature: "routine-player",
  kind: "write",
  input: z
    .object({
      routineId: id,
      startedAt: instant,
      endedAt: instant,
      stepsDone: z.number().int().min(0).max(500),
      stepsSkipped: z.number().int().min(0).max(500),
      completed: z.boolean(),
    })
    .refine((r) => r.endedAt >= r.startedAt, { message: "A run ends after it starts." })
    .refine((r) => r.endedAt.getTime() - r.startedAt.getTime() <= 12 * 60 * 60_000, { message: "A run can be at most 12 hours." }),
  run: async (r) => {
    const sql = getSql()
    const [routine] = await sql<{ name: string; categoryId: string | null }[]>`
      select r.name,
             (select category_id from routine_items where routine_id = r.id and category_id is not null order by sort_order limit 1) as category_id
      from routines r where r.id = ${r.routineId}`
    if (!routine) throw new UserError("That routine no longer exists.")
    const [{ features }] = await sql<{ features: Record<string, boolean> }[]>`select features from settings where id = 1`
    await sql.begin(async (tx) => {
      await tx`
        insert into routine_runs (routine_id, routine_name, started_at, ended_at, steps_done, steps_skipped, completed)
        values (${r.routineId}, ${routine.name}, ${r.startedAt}, ${r.endedAt}, ${r.stepsDone}, ${r.stepsSkipped}, ${r.completed})`
      // The run is real time spent: log it (a minute or more, while the time log is on).
      const logging = resolveFeatures(features).includes("timelog")
      if (logging && r.endedAt.getTime() - r.startedAt.getTime() >= 60_000) {
        await tx`
          insert into time_entries (title, category_id, started_at, ended_at, source)
          values (${routine.name}, ${routine.categoryId}, ${r.startedAt}, ${r.endedAt}, 'routine')`
      }
    })
    return null
  },
})

export const ROUTINE_COMMANDS = [createRoutine, updateRoutine, deleteRoutine, addRoutineStep, updateRoutineStep, deleteRoutineStep, moveRoutineStep, reorderRoutineSteps, applyRoutine, logRoutineRun]
