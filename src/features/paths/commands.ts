import "server-only"
import { z } from "zod"
import type { FeatureKey } from "@/content/features"
import { findPath, PATH_IDS, type Path } from "@/content/paths"
import { createCapture } from "@/features/captures/commands"
import { createHabit } from "@/features/habits/commands"
import { getSettingsForAction } from "@/features/settings/queries"
import { UserError } from "@/lib/action"
import { defineCommand } from "@/lib/commands"
import { getSql } from "@/lib/db"
import { resolveFeatures } from "@/lib/features"
import { stepDays, type PathProgress } from "@/lib/paths"
import { addDays, today as todayIn } from "@/lib/time"

const pathId = z.enum(PATH_IDS)
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6]

/** Today, and what's switched on. Paths build habits, so Habits must be on. */
async function context(): Promise<{ today: string; enabled: FeatureKey[] }> {
  const settings = await getSettingsForAction()
  const enabled = resolveFeatures(settings.features)
  if (!enabled.includes("habits")) throw new UserError("Paths build habits: turn on Habits in Settings › Features first.")
  return { today: todayIn(settings.timezone), enabled }
}

async function getProgress(id: string): Promise<PathProgress | null> {
  const [row] = await getSql()<PathProgress[]>`select path_id, step, status, habit_id, step_started_on, started_at from path_progress where path_id = ${id}`
  return row ?? null
}

/**
 * Sets up a step: its habit (reusing an active one with the same name, or
 * stacked after the previous step's habit) and its setup action in the inbox.
 */
async function beginStep(path: Path, index: number, previousHabitId: string | null, enabled: FeatureKey[]): Promise<string> {
  const step = path.steps[index]
  const sql = getSql()
  const [same] = await sql<{ id: string }[]>`select id from habits where not archived and lower(name) = lower(${step.habit.name}) limit 1`
  let habitId = same?.id
  if (!habitId) {
    const [anchor] =
      step.habit.stack && previousHabitId ? await sql<{ id: string }[]>`select id from habits where id = ${previousHabitId} and not archived` : []
    habitId = await createHabit.run(
      createHabit.input.parse({
        name: step.habit.name,
        categoryId: null,
        color: path.color,
        daysOfWeek: EVERY_DAY,
        targetPerDay: 1,
        unit: null,
        cue: anchor ? null : step.habit.cue,
        anchorHabitId: anchor?.id ?? null,
        tinyVersion: step.habit.tiny,
      }),
    )
  }
  if (enabled.includes("capture")) {
    await createCapture.run(createCapture.input.parse({ text: `${step.setup} (${path.title}, step ${index + 1})`, kind: "inbox" }))
  }
  return habitId
}

export const startPath = defineCommand({
  name: "paths.start",
  title: "Start a path",
  description:
    "Starts a guided path at its first step: adds the step's small habit (or reuses one with the same name) and puts its one setup action in the inbox. A finished path starts over.",
  feature: "paths",
  kind: "write",
  input: z.object({ pathId }),
  run: async ({ pathId: id }) => {
    const path = findPath(id)!
    const { today, enabled } = await context()
    const existing = await getProgress(id)
    if (existing && existing.status !== "done") throw new UserError("You're already on this path.")
    const habitId = await beginStep(path, 0, null, enabled)
    await getSql()`
      insert into path_progress (path_id, step, status, habit_id, step_started_on) values (${id}, 0, 'active', ${habitId}, ${today})
      on conflict (path_id) do update set step = 0, status = 'active', habit_id = excluded.habit_id,
        step_started_on = excluded.step_started_on, started_at = now(), updated_at = now()`
    return null
  },
})

export const nextStep = defineCommand({
  name: "paths.nextStep",
  title: "Go to the next step of a path",
  description:
    "Opens a path's next step once this week's goal for the current step is met (or right away with skip), adding its habit and setup action. After the last step the path is finished.",
  feature: "paths",
  kind: "write",
  input: z.object({ pathId, skip: z.boolean().default(false) }),
  run: async ({ pathId: id, skip }) => {
    const path = findPath(id)!
    const { today, enabled } = await context()
    const progress = await getProgress(id)
    if (!progress || progress.status === "done") throw new UserError("This path isn't in progress.")
    if (progress.status === "paused") throw new UserError("Resume the path first.")
    const step = path.steps[progress.step]
    if (!skip && step) {
      const sql = getSql()
      const [logs, [habit]] = progress.habitId
        ? await Promise.all([
            sql<{ date: string; count: number }[]>`
              select date, count from habit_logs where habit_id = ${progress.habitId} and date >= ${addDays(today, -6)}::date and date <= ${today}::date`,
            sql<{ targetPerDay: number }[]>`select target_per_day from habits where id = ${progress.habitId}`,
          ])
        : [[], []]
      if (stepDays(logs, habit?.targetPerDay ?? 1, progress.stepStartedOn, today) < step.goal) {
        throw new UserError(`Do “${step.habit.name}” on ${step.goal} days this week to open the next step, or skip ahead.`)
      }
    }
    const next = progress.step + 1
    if (next >= path.steps.length) {
      await getSql()`update path_progress set status = 'done', updated_at = now() where path_id = ${id}`
      return { finished: true }
    }
    const habitId = await beginStep(path, next, progress.habitId, enabled)
    await getSql()`
      update path_progress set step = ${next}, habit_id = ${habitId}, step_started_on = ${today}, updated_at = now()
      where path_id = ${id}`
    return { finished: false }
  },
})

export const pausePath = defineCommand({
  name: "paths.pause",
  title: "Pause or resume a path",
  description: "Pauses a path without losing your place (paused: true), or picks it up again (paused: false). The habits keep going either way.",
  feature: "paths",
  kind: "write",
  input: z.object({ pathId, paused: z.boolean() }),
  run: async ({ pathId: id, paused }) => {
    const progress = await getProgress(id)
    if (!progress || progress.status === "done") throw new UserError("This path isn't in progress.")
    await getSql()`update path_progress set status = ${paused ? "paused" : "active"}, updated_at = now() where path_id = ${id}`
    return null
  },
})

export const leavePath = defineCommand({
  name: "paths.leave",
  title: "Leave a path",
  description: "Forgets your place on a path. The habits it added stay; you can start the path again later.",
  feature: "paths",
  kind: "destructive",
  input: z.object({ pathId }),
  run: async ({ pathId: id }) => {
    await getSql()`delete from path_progress where path_id = ${id}`
    return null
  },
})

export const PATH_COMMANDS = [startPath, nextStep, pausePath, leavePath]
