import "server-only"
import { z } from "zod"
import { getSql } from "@/lib/db"
import { defineCommand } from "@/lib/commands"
import { isoDate, optionalText } from "@/lib/schemas"

export const reviewInput = z.object({
  period: z.enum(["day", "week"]),
  periodStart: isoDate,
  rating: z.number().int().min(1).max(5).nullable(),
  wins: optionalText,
  improve: optionalText,
  notes: optionalText,
})

export const saveReview = defineCommand({
  name: "review.save",
  title: "Save a review",
  description: "Saves the daily or weekly reflection starting on periodStart (yyyy-MM-dd): a 1–5 rating, what went well, what to improve and notes. Saving again updates it.",
  feature: "review",
  kind: "write",
  input: reviewInput,
  run: async (r) => {
    await getSql()`
      insert into reviews (period, period_start, rating, wins, improve, notes)
      values (${r.period}, ${r.periodStart}::date, ${r.rating}, ${r.wins}, ${r.improve}, ${r.notes})
      on conflict (period, period_start) do update set
        rating = excluded.rating, wins = excluded.wins, improve = excluded.improve,
        notes = excluded.notes, updated_at = now()`
    return null
  },
})

export const REVIEW_COMMANDS = [saveReview]
