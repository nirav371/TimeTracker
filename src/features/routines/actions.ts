"use server"

import { z } from "zod"
import { getSql } from "@/lib/db"
import { runAction, UserError } from "@/lib/action"
import { clock, daysOfWeek, id, isoDate, optionalId, title } from "@/lib/schemas"
import { parseClock, rangeBounds } from "@/lib/time"
import { routineSchedule } from "./schedule"

const routineInput = z.object({ name: title("Name"), daysOfWeek, defaultStart: clock })
const itemInput = z.object({
  title: title(),
  durationMin: z.number().int().min(1).max(24 * 60),
  gapBeforeMin: z.number().int().min(0).max(24 * 60).default(0),
  categoryId: optionalId,
})

export type RoutineInput = z.input<typeof routineInput>
export type RoutineItemInput = z.input<typeof itemInput>

export async function createRoutine(input: RoutineInput) {
  return runAction(async () => {
    const r = routineInput.parse(input)
    const [row] = await getSql()<{ id: string }[]>`
      insert into routines (name, days_of_week, default_start)
      values (${r.name}, ${r.daysOfWeek}::smallint[], ${r.defaultStart}::time)
      returning id`
    return row.id
  })
}

export async function updateRoutine(routineId: string, input: RoutineInput) {
  return runAction(async () => {
    const r = routineInput.parse(input)
    await getSql()`
      update routines set name = ${r.name}, days_of_week = ${r.daysOfWeek}::smallint[], default_start = ${r.defaultStart}::time
      where id = ${id.parse(routineId)}`
    return null
  })
}

export async function deleteRoutine(routineId: string) {
  return runAction(async () => {
    // Blocks already created from it stay; they just lose the link.
    await getSql()`delete from routines where id = ${id.parse(routineId)}`
    return null
  })
}

export async function addRoutineItem(routineId: string, input: RoutineItemInput) {
  return runAction(async () => {
    const i = itemInput.parse(input)
    const rid = id.parse(routineId)
    await getSql()`
      insert into routine_items (routine_id, title, duration_min, gap_before_min, category_id, sort_order)
      values (${rid}, ${i.title}, ${i.durationMin}, ${i.gapBeforeMin}, ${i.categoryId},
              (select coalesce(max(sort_order), 0) + 1 from routine_items where routine_id = ${rid}))`
    return null
  })
}

export async function updateRoutineItem(itemId: string, input: RoutineItemInput) {
  return runAction(async () => {
    const i = itemInput.parse(input)
    await getSql()`
      update routine_items set title = ${i.title}, duration_min = ${i.durationMin},
        gap_before_min = ${i.gapBeforeMin}, category_id = ${i.categoryId}
      where id = ${id.parse(itemId)}`
    return null
  })
}

export async function deleteRoutineItem(itemId: string) {
  return runAction(async () => {
    await getSql()`delete from routine_items where id = ${id.parse(itemId)}`
    return null
  })
}

export async function moveRoutineItem(itemId: string, direction: -1 | 1) {
  return runAction(async () => {
    const iid = id.parse(itemId)
    await getSql().begin(async (tx) => {
      const items = await tx<{ id: string }[]>`
        select id from routine_items
        where routine_id = (select routine_id from routine_items where id = ${iid})
        order by sort_order, title`
      const i = items.findIndex((r) => r.id === iid)
      const j = i + direction
      if (i < 0 || j < 0 || j >= items.length) return
      const order = items.map((r) => r.id)
      ;[order[i], order[j]] = [order[j], order[i]]
      for (const [n, rowId] of order.entries()) await tx`update routine_items set sort_order = ${n + 1} where id = ${rowId}`
    })
    return null
  })
}

/** Turns a routine into time blocks on `date`, back to back from `start`. Returns how many were created. */
export async function applyRoutine(routineId: string, date: string, start: string) {
  return runAction(async () => {
    const rid = id.parse(routineId)
    const day = isoDate.parse(date)
    const startMin = parseClock(clock.parse(start))
    const sql = getSql()
    return sql.begin(async (tx) => {
      const [{ timezone }] = await tx<{ timezone: string }[]>`select timezone from settings where id = 1`
      const items = await tx<{ title: string; durationMin: number; gapBeforeMin: number; categoryId: string | null }[]>`
        select title, duration_min, gap_before_min, category_id from routine_items
        where routine_id = ${rid} order by sort_order, title`
      if (items.length === 0) throw new UserError("Add some steps to this routine first.")

      const { start: dayStart, end: dayEnd } = rangeBounds(day, day, timezone)
      const [existing] = await tx<{ n: number }[]>`
        select count(*)::int as n from time_blocks
        where routine_id = ${rid} and starts_at >= ${dayStart} and starts_at < ${dayEnd}`
      if (existing.n > 0) throw new UserError("This routine is already on that day. Delete those blocks first to re-apply it.")

      for (const b of routineSchedule(items, day, startMin, timezone)) {
        await tx`
          insert into time_blocks (starts_at, ends_at, title, category_id, routine_id)
          values (${b.startsAt}, ${b.endsAt}, ${b.title}, ${b.categoryId}, ${rid})`
      }
      return items.length
    })
  })
}
