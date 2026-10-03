"use server"

import { z } from "zod"
import { getSql } from "@/lib/db"
import { runAction } from "@/lib/action"
import { isoDate, optionalText } from "@/lib/schemas"

const reviewInput = z.object({
  period: z.enum(["day", "week"]),
  periodStart: isoDate,
  rating: z.number().int().min(1).max(5).nullable(),
  wins: optionalText,
  improve: optionalText,
  notes: optionalText,
})

export async function saveReview(input: z.input<typeof reviewInput>) {
  return runAction(async () => {
    const r = reviewInput.parse(input)
    await getSql()`
      insert into reviews (period, period_start, rating, wins, improve, notes)
      values (${r.period}, ${r.periodStart}::date, ${r.rating}, ${r.wins}, ${r.improve}, ${r.notes})
      on conflict (period, period_start) do update set
        rating = excluded.rating, wins = excluded.wins, improve = excluded.improve,
        notes = excluded.notes, updated_at = now()`
    return null
  })
}
