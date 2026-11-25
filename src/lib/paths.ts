import type { Path, PathStep } from "@/content/paths"
import { addDays } from "./time"

// Path progress as pure rules: how far the current step's habit has come
// this week, and where a path stands.

export type PathStatus = "active" | "paused" | "done"

export type PathProgress = {
  pathId: string
  /** Index of the current step. */
  step: number
  status: PathStatus
  /** The habit made (or reused) for the current step; null if it was deleted. */
  habitId: string | null
  /** "yyyy-MM-dd": the week's goal only counts days from here. */
  stepStartedOn: string
  startedAt: Date
}

/**
 * Days the habit was done in the last seven days (today included), counting
 * only from the day the step began. Logs are one row per habit and day.
 */
export function stepDays(logs: { date: string; count: number }[], targetPerDay: number, stepStartedOn: string, today: string): number {
  const weekStart = addDays(today, -6)
  const from = stepStartedOn > weekStart ? stepStartedOn : weekStart
  return new Set(logs.filter((l) => l.date >= from && l.date <= today && l.count >= targetPerDay).map((l) => l.date)).size
}

export type PathView = {
  path: Path
  progress: PathProgress | null
  /** The step you're on (null before starting and once done). */
  current: PathStep | null
  /** Days done toward the current step's goal this week. */
  days: number
  /** The goal is met: the next step is open. */
  met: boolean
  /** The current step's habit is gone. */
  habitMissing: boolean
}

export function pathView(path: Path, progress: PathProgress | null, days: number): PathView {
  const current = progress && progress.status !== "done" ? (path.steps[progress.step] ?? null) : null
  return {
    path,
    progress,
    current,
    days,
    met: current !== null && days >= current.goal,
    habitMissing: current !== null && progress!.habitId === null,
  }
}

/** "Step 2 of 4", "Paused at step 2 of 4", "Finished" or "Not started". */
export function pathStatusLabel(view: Pick<PathView, "path" | "progress">): string {
  const { path, progress } = view
  if (!progress) return "Not started"
  if (progress.status === "done") return "Finished"
  const at = `step ${progress.step + 1} of ${path.steps.length}`
  return progress.status === "paused" ? `Paused at ${at}` : at.charAt(0).toUpperCase() + at.slice(1)
}
