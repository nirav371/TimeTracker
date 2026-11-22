import "server-only"
import { z } from "zod"
import { getSql } from "@/lib/db"
import { UserError } from "@/lib/action"
import { defineCommand } from "@/lib/commands"
import { daysOfWeek, hexColor, id, isoDate, optionalId, orderedIds, title } from "@/lib/schemas"
import { today } from "@/lib/time"

export const habitFields = z.object({
  name: title("Name"),
  categoryId: optionalId,
  color: hexColor,
  daysOfWeek,
  targetPerDay: z.number().int().min(1).max(1000),
  unit: z.string().trim().max(30).nullable().optional().transform((v) => v || null),
})

export type HabitInput = z.input<typeof habitFields>

export const createHabit = defineCommand({
  name: "habits.create",
  title: "Create a habit",
  description: "Adds a habit. daysOfWeek uses 0 for Sunday to 6 for Saturday; targetPerDay 1 means a simple yes/no habit.",
  feature: "habits",
  kind: "write",
  input: habitFields,
  run: async (h) => {
    const [row] = await getSql()<{ id: string }[]>`
      insert into habits (name, category_id, color, days_of_week, target_per_day, unit, sort_order)
      values (${h.name}, ${h.categoryId}, ${h.color}, ${h.daysOfWeek}::smallint[], ${h.targetPerDay}, ${h.unit},
              (select coalesce(max(sort_order), 0) + 1 from habits))
      returning id`
    return row.id
  },
})

export const updateHabit = defineCommand({
  name: "habits.update",
  title: "Edit a habit",
  description: "Replaces a habit's name, category, colour, schedule, daily target and unit.",
  feature: "habits",
  kind: "write",
  input: habitFields.extend({ id }),
  run: async (h) => {
    await getSql()`
      update habits set name = ${h.name}, category_id = ${h.categoryId}, color = ${h.color},
        days_of_week = ${h.daysOfWeek}::smallint[], target_per_day = ${h.targetPerDay}, unit = ${h.unit}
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
      await sql`
        insert into habit_logs (habit_id, date, count) values (${habitId}, ${date}, ${count})
        on conflict (habit_id, date) do update set count = excluded.count`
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

export const HABIT_COMMANDS = [createHabit, updateHabit, setHabitArchived, deleteHabit, logHabit, reorderHabits]
