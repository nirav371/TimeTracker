import "server-only"
import { z } from "zod"
import { getSql } from "@/lib/db"
import { defineCommand } from "@/lib/commands"
import { id, isoDate } from "@/lib/schemas"

// Reflection rituals, one row per ritual and date (see the migration).

async function upsert(kind: string, date: string, data: unknown) {
  const sql = getSql()
  await sql`
    insert into reflections (kind, date, data) values (${kind}, ${date}::date, ${sql.json(data as never)})
    on conflict (kind, date) do update set data = excluded.data, updated_at = now()`
}

export const closeDay = defineCommand({
  name: "evening.closeDay",
  title: "Close the day",
  description:
    "Marks a day (yyyy-MM-dd) as closed by the evening shutdown, with how many open tasks moved to tomorrow, moved to later, and were let go. Plan tomorrow's Top 3 with top3.set.",
  feature: "shutdown",
  kind: "write",
  input: z.object({
    date: isoDate,
    tomorrow: z.number().int().min(0).max(500).default(0),
    later: z.number().int().min(0).max(500).default(0),
    letGo: z.number().int().min(0).max(500).default(0),
  }),
  run: async ({ date, ...counts }) => {
    await upsert("shutdown", date, { ...counts, closedAt: new Date().toISOString() })
    return null
  },
})

export const saveGoodThings = defineCommand({
  name: "gratitude.save",
  title: "Save three good things",
  description: "Saves up to three things that went well on a day (yyyy-MM-dd). Empty lines are dropped.",
  feature: "gratitude",
  kind: "write",
  input: z.object({
    date: isoDate,
    items: z
      .array(z.string().trim().max(200))
      .max(3)
      .transform((items) => items.filter(Boolean)),
  }),
  run: async ({ date, items }) => {
    if (items.length === 0) await getSql()`delete from reflections where kind = 'gratitude' and date = ${date}::date`
    else await upsert("gratitude", date, { items })
    return null
  },
})

const woopField = z.string().trim().max(500)

export const saveWoop = defineCommand({
  name: "woop.save",
  title: "Save the week's WOOP",
  description:
    "Saves the week's WOOP for the week starting on weekStart (yyyy-MM-dd): the Wish, the best Outcome, the main inner Obstacle, and the if–then Plan for it.",
  feature: "woop",
  kind: "write",
  input: z.object({ weekStart: isoDate, wish: woopField, outcome: woopField, obstacle: woopField, plan: woopField }),
  run: async ({ weekStart, ...woop }) => {
    await upsert("woop", weekStart, woop)
    return null
  },
})

export const keepInSweep = defineCommand({
  name: "sweep.keep",
  title: "Keep a task in the weekly sweep",
  description: "During the weekly let-it-go sweep, keeps a task as it is, so the sweep doesn't ask about it again that week (weekStart, yyyy-MM-dd).",
  feature: "let-go",
  kind: "write",
  input: z.object({ weekStart: isoDate, taskId: id }),
  run: async ({ weekStart, taskId }) => {
    const sql = getSql()
    await sql`
      insert into reflections (kind, date, data) values ('sweep', ${weekStart}::date, ${sql.json({ kept: [taskId] })})
      on conflict (kind, date) do update
        set data = jsonb_set(reflections.data, '{kept}', coalesce(reflections.data->'kept', '[]'::jsonb) || to_jsonb(${taskId}::text)),
            updated_at = now()`
    return null
  },
})

export const REFLECTION_COMMANDS = [closeDay, saveGoodThings, saveWoop, keepInSweep]
