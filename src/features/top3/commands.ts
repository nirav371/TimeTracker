import "server-only"
import { z } from "zod"
import { getSql } from "@/lib/db"
import { defineCommand } from "@/lib/commands"
import { id, isoDate } from "@/lib/schemas"

export const setTop3 = defineCommand({
  name: "top3.set",
  title: "Set the Top 3 for a day",
  description:
    "Sets the up-to-three most important tasks for a date (yyyy-MM-dd), in order, replacing that day's list. An empty list clears it. Use task ids; to add a new task, create it first.",
  feature: "top3",
  kind: "write",
  input: z.object({
    date: isoDate,
    taskIds: z
      .array(id)
      .max(3, { message: "Three is the limit. That's the point." })
      .refine((ids) => new Set(ids).size === ids.length, { message: "Each task can appear once." }),
  }),
  run: async ({ date, taskIds }) => {
    await getSql().begin(async (tx) => {
      await tx`delete from day_priorities where date = ${date}::date`
      for (const [i, taskId] of taskIds.entries()) {
        await tx`insert into day_priorities (date, task_id, position) values (${date}::date, ${taskId}, ${i + 1})`
      }
    })
    return null
  },
})

export const TOP3_COMMANDS = [setTop3]
