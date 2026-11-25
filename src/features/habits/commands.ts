import "server-only"
import { z } from "zod"
import { getSql } from "@/lib/db"
import { UserError } from "@/lib/action"
import { defineCommand } from "@/lib/commands"
import { clock, daysOfWeek, hexColor, id, isoDate, optionalId, orderedIds, title } from "@/lib/schemas"
import { addDays, today } from "@/lib/time"

export const habitFields = z.object({
  name: title("Name"),
  categoryId: optionalId,
  color: hexColor,
  daysOfWeek,
  targetPerDay: z.number().int().min(1).max(1000),
  unit: z.string().trim().max(30).nullable().optional().transform((v) => v || null),
  // When-then cue and tiny version. Left out (undefined), they stay as they are.
  cue: z.string().trim().max(200).nullable().optional().transform((v) => (v === undefined ? undefined : v || null)),
  cueTime: clock.nullable().optional(),
  anchorHabitId: z.uuid().nullable().optional(),
  tinyVersion: z.string().trim().max(120).nullable().optional().transform((v) => (v === undefined ? undefined : v || null)),
})

/** A habit can follow another, but never in a loop (A after B after A). */
async function assertNoLoop(habitId: string | null, anchorId: string | null | undefined) {
  if (!anchorId) return
  if (anchorId === habitId) throw new UserError("A habit can't follow itself.")
  const sql = getSql()
  let current: string | null = anchorId
  for (let i = 0; current && i < 50; i++) {
    const rows: { anchorHabitId: string | null }[] = await sql`select anchor_habit_id from habits where id = ${current}`
    current = rows[0]?.anchorHabitId ?? null
    // A new habit (no id yet) can never be part of a loop; the chain just ends (current becomes null).
    if (habitId && current === habitId) throw new UserError("That would make a loop: these habits would each wait for the other.")
  }
}

export type HabitInput = z.input<typeof habitFields>

export const createHabit = defineCommand({
  name: "habits.create",
  title: "Create a habit",
  description:
    "Adds a habit. daysOfWeek uses 0 for Sunday to 6 for Saturday; targetPerDay 1 means a simple yes/no habit. Optional when-then cue: anchorHabitId (do it right after another habit) or cue (an everyday moment, e.g. 'I pour my morning coffee'), and cueTime (HH:MM). Optional tinyVersion: the smallest version, e.g. '2 minutes'.",
  feature: "habits",
  kind: "write",
  input: habitFields,
  run: async (h) => {
    await assertNoLoop(null, h.anchorHabitId)
    const [row] = await getSql()<{ id: string }[]>`
      insert into habits (name, category_id, color, days_of_week, target_per_day, unit, cue, cue_time, anchor_habit_id, tiny_version, sort_order)
      values (${h.name}, ${h.categoryId}, ${h.color}, ${h.daysOfWeek}::smallint[], ${h.targetPerDay}, ${h.unit},
              ${h.cue ?? null}, ${h.cueTime ?? null}, ${h.anchorHabitId ?? null}, ${h.tinyVersion ?? null},
              (select coalesce(max(sort_order), 0) + 1 from habits))
      returning id`
    return row.id
  },
})

export const updateHabit = defineCommand({
  name: "habits.update",
  title: "Edit a habit",
  description:
    "Replaces a habit's name, category, colour, schedule, daily target and unit. The cue (anchorHabitId, cue, cueTime) and tinyVersion change only when given; pass null to clear one.",
  feature: "habits",
  kind: "write",
  input: habitFields.extend({ id }),
  run: async (h) => {
    await assertNoLoop(h.id, h.anchorHabitId)
    const given = (v: unknown) => v !== undefined
    await getSql()`
      update habits set name = ${h.name}, category_id = ${h.categoryId}, color = ${h.color},
        days_of_week = ${h.daysOfWeek}::smallint[], target_per_day = ${h.targetPerDay}, unit = ${h.unit},
        cue = case when ${given(h.cue)} then ${h.cue ?? null} else cue end,
        cue_time = case when ${given(h.cueTime)} then ${h.cueTime ?? null}::time else cue_time end,
        anchor_habit_id = case when ${given(h.anchorHabitId)} then ${h.anchorHabitId ?? null}::uuid else anchor_habit_id end,
        tiny_version = case when ${given(h.tinyVersion)} then ${h.tinyVersion ?? null} else tiny_version end
      where id = ${h.id}`
    return null
  },
})

export const setHabitArchived = defineCommand({
  name: "habits.setArchived",
  title: "Archive or restore a habit",
  description: "Archived habits are hidden but keep their history.",
  feature: "habits",
  kind: "write",
  input: z.object({ id, archived: z.boolean() }),
  run: async ({ id: habitId, archived }) => {
    await getSql()`update habits set archived = ${archived} where id = ${habitId}`
    return null
  },
})

export const deleteHabit = defineCommand({
  name: "habits.delete",
  title: "Delete a habit",
  description: "Permanently deletes a habit and its whole history.",
  feature: "habits",
  kind: "destructive",
  input: z.object({ id }),
  run: async ({ id: habitId }) => {
    await getSql()`delete from habits where id = ${habitId}`
    return null
  },
})

export const logHabit = defineCommand({
  name: "habits.log",
  title: "Log a habit",
  description: "Sets how many times a habit was done on a date (yyyy-MM-dd). Zero clears the day. Future dates are refused.",
  feature: "habits",
  kind: "write",
  input: z.object({ habitId: id, date: isoDate, count: z.number().int().min(0).max(10_000) }),
  run: async ({ habitId, date, count }) => {
    const sql = getSql()
    const [{ timezone }] = await sql<{ timezone: string }[]>`select timezone from settings where id = 1`
    if (date > today(timezone)) throw new UserError("You can't log a day that hasn't happened yet.")
    if (count === 0) {
      await sql`delete from habit_logs where habit_id = ${habitId} and date = ${date}`
    } else {
      // Doing it on a rest day makes it a normal day again.
      await sql`
        insert into habit_logs (habit_id, date, count) values (${habitId}, ${date}, ${count})
        on conflict (habit_id, date) do update set count = excluded.count, excused = false`
    }
    return null
  },
})

export const setRestDay = defineCommand({
  name: "habits.setRestDay",
  title: "Mark a rest day",
  description:
    "Marks a scheduled day (yyyy-MM-dd) as a rest day for a habit, or clears it: ill, travelling, a planned break. Rest days never count against a habit's streak or strength. Up to 60 days ahead.",
  feature: "habits",
  kind: "write",
  input: z.object({ habitId: id, date: isoDate, rest: z.boolean() }),
  run: async ({ habitId, date, rest }) => {
    const sql = getSql()
    const [{ timezone }] = await sql<{ timezone: string }[]>`select timezone from settings where id = 1`
    if (date > addDays(today(timezone), 60)) throw new UserError("Rest days can be planned up to 60 days ahead.")
    if (rest) {
      await sql`
        insert into habit_logs (habit_id, date, count, excused) values (${habitId}, ${date}, 0, true)
        on conflict (habit_id, date) do update set count = 0, excused = true`
    } else {
      await sql`delete from habit_logs where habit_id = ${habitId} and date = ${date} and count = 0`
      await sql`update habit_logs set excused = false where habit_id = ${habitId} and date = ${date}`
    }
    return null
  },
})

export const reorderHabits = defineCommand({
  name: "habits.reorder",
  title: "Reorder habits",
  description: "Puts habits in the given order (habit ids, first to last). Habits not listed keep their place.",
  feature: "habits",
  kind: "write",
  input: z.object({ ids: orderedIds }),
  run: async ({ ids }) => {
    await getSql()`
      update habits h set sort_order = o.pos
      from unnest(${ids}::uuid[]) with ordinality as o(id, pos)
      where h.id = o.id`
    return null
  },
})

export const HABIT_COMMANDS = [createHabit, updateHabit, setHabitArchived, deleteHabit, logHabit, setRestDay, reorderHabits]
