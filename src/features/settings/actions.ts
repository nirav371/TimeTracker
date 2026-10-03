"use server"

import { z } from "zod"
import { getSql } from "@/lib/db"
import { runAction } from "@/lib/action"
import { hexColor, id, title } from "@/lib/schemas"

const settingsInput = z
  .object({
    timezone: z.string().refine((tz) => Intl.supportedValuesOf("timeZone").includes(tz) || tz === "UTC", {
      message: "Unknown timezone.",
    }),
    weekStart: z.number().int().min(0).max(6),
    dayStartHour: z.number().int().min(0).max(23),
    dayEndHour: z.number().int().min(1).max(24),
    focusMinutes: z.number().int().min(1).max(180),
    shortBreak: z.number().int().min(1).max(60),
    longBreak: z.number().int().min(1).max(120),
  })
  .refine((s) => s.dayEndHour > s.dayStartHour, { message: "Day must end after it starts." })

export async function updateSettings(input: z.input<typeof settingsInput>) {
  return runAction(async () => {
    const s = settingsInput.parse(input)
    await getSql()`
      update settings set
        timezone = ${s.timezone}, week_start = ${s.weekStart},
        day_start_hour = ${s.dayStartHour}, day_end_hour = ${s.dayEndHour},
        focus_minutes = ${s.focusMinutes}, short_break = ${s.shortBreak}, long_break = ${s.longBreak},
        updated_at = now()
      where id = 1`
    return null
  })
}

const categoryInput = z.object({
  name: title("Name"),
  color: hexColor,
  goalMinutesPerWeek: z.number().int().positive().max(7 * 24 * 60).nullable(),
  goalType: z.enum(["at_least", "at_most"]),
})

export async function createCategory(input: z.input<typeof categoryInput>) {
  return runAction(async () => {
    const c = categoryInput.parse(input)
    const sql = getSql()
    await sql`
      insert into categories (name, color, goal_minutes_per_week, goal_type, sort_order)
      values (${c.name}, ${c.color}, ${c.goalMinutesPerWeek}, ${c.goalType},
              (select coalesce(max(sort_order), 0) + 1 from categories))`
    return null
  })
}

export async function updateCategory(categoryId: string, input: z.input<typeof categoryInput>) {
  return runAction(async () => {
    const c = categoryInput.parse(input)
    await getSql()`
      update categories set name = ${c.name}, color = ${c.color},
        goal_minutes_per_week = ${c.goalMinutesPerWeek}, goal_type = ${c.goalType}
      where id = ${id.parse(categoryId)}`
    return null
  })
}

export async function setCategoryArchived(categoryId: string, archived: boolean) {
  return runAction(async () => {
    await getSql()`update categories set archived = ${archived} where id = ${id.parse(categoryId)}`
    return null
  })
}

/** Swaps sort order with the neighbour above (-1) or below (+1). */
export async function moveCategory(categoryId: string, direction: -1 | 1) {
  return runAction(async () => {
    const sql = getSql()
    await sql.begin(async (tx) => {
      const rows = await tx<{ id: string; sortOrder: number }[]>`
        select id, sort_order from categories where not archived order by sort_order, name`
      const i = rows.findIndex((r) => r.id === id.parse(categoryId))
      const j = i + direction
      if (i < 0 || j < 0 || j >= rows.length) return
      // Renumber everything so equal sort orders cannot make the swap a no-op.
      const order = rows.map((r) => r.id)
      ;[order[i], order[j]] = [order[j], order[i]]
      for (const [n, rowId] of order.entries()) {
        await tx`update categories set sort_order = ${n + 1} where id = ${rowId}`
      }
    })
    return null
  })
}

export async function deleteCategory(categoryId: string) {
  return runAction(async () => {
    // Linked tasks, blocks and habits keep existing and become uncategorized.
    await getSql()`delete from categories where id = ${id.parse(categoryId)}`
    return null
  })
}
