"use server"

import { z } from "zod"
import { getSql } from "@/lib/db"
import { runAction, UserError } from "@/lib/action"
import { daysOfWeek, hexColor, id, isoDate, optionalId, title } from "@/lib/schemas"
import { today } from "@/lib/time"

const habitInput = z.object({
  name: title("Name"),
  categoryId: optionalId,
  color: hexColor,
  daysOfWeek,
  targetPerDay: z.number().int().min(1).max(1000),
  unit: z.string().trim().max(30).nullable().optional().transform((v) => v || null),
})

export type HabitInput = z.input<typeof habitInput>

export async function createHabit(input: HabitInput) {
  return runAction(async () => {
    const h = habitInput.parse(input)
    await getSql()`
      insert into habits (name, category_id, color, days_of_week, target_per_day, unit)
      values (${h.name}, ${h.categoryId}, ${h.color}, ${h.daysOfWeek}::smallint[], ${h.targetPerDay}, ${h.unit})`
    return null
  })
}

export async function updateHabit(habitId: string, input: HabitInput) {
  return runAction(async () => {
    const h = habitInput.parse(input)
    await getSql()`
      update habits set name = ${h.name}, category_id = ${h.categoryId}, color = ${h.color},
        days_of_week = ${h.daysOfWeek}::smallint[], target_per_day = ${h.targetPerDay}, unit = ${h.unit}
      where id = ${id.parse(habitId)}`
    return null
  })
}

export async function setHabitArchived(habitId: string, archived: boolean) {
  return runAction(async () => {
    await getSql()`update habits set archived = ${archived} where id = ${id.parse(habitId)}`
    return null
  })
}

export async function deleteHabit(habitId: string) {
  return runAction(async () => {
    await getSql()`delete from habits where id = ${id.parse(habitId)}`
    return null
  })
}

/** Sets the count logged for a day. Zero removes the log. Future days are refused. */
export async function setHabitCount(habitId: string, date: string, count: number) {
  return runAction(async () => {
    const hid = id.parse(habitId)
    const day = isoDate.parse(date)
    const n = z.number().int().min(0).max(10_000).parse(count)
    const sql = getSql()
    const [{ timezone }] = await sql<{ timezone: string }[]>`select timezone from settings where id = 1`
    if (day > today(timezone)) throw new UserError("You can't log a day that hasn't happened yet.")
    if (n === 0) {
      await sql`delete from habit_logs where habit_id = ${hid} and date = ${day}`
    } else {
      await sql`
        insert into habit_logs (habit_id, date, count) values (${hid}, ${day}, ${n})
        on conflict (habit_id, date) do update set count = excluded.count`
    }
    return null
  })
}
