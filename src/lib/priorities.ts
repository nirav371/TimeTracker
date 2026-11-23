import { addDays } from "./time"
import type { Task } from "./types"

// Priorities, pure and tested.
//
// Important: P1 or P2. Urgent: due by tomorrow, or overdue. Urgency comes only
// from real due dates; the app never invents it (Zhu et al. 2018 found people
// pick urgent-looking trivia over important work).

export const QUADRANTS = [
  { id: "do", label: "Do first", hint: "Important and due soon. Start here.", important: true, urgent: true },
  { id: "schedule", label: "Schedule", hint: "Important, not due yet. Give these a time before they turn urgent.", important: true, urgent: false },
  { id: "limit", label: "Keep it short", hint: "Due soon but not important. Do them quickly, or let them go.", important: false, urgent: true },
  { id: "later", label: "Later, maybe", hint: "Neither. Fine to drop.", important: false, urgent: false },
] as const

export type QuadrantId = (typeof QUADRANTS)[number]["id"]

type TaskLike = Pick<Task, "priority" | "dueDate">

export const isImportant = (t: Pick<Task, "priority">) => t.priority <= 2
export const isUrgent = (t: Pick<Task, "dueDate">, today: string) => t.dueDate !== null && t.dueDate <= addDays(today, 1)

export function quadrantOf(t: TaskLike, today: string): QuadrantId {
  const q = QUADRANTS.find((x) => x.important === isImportant(t) && x.urgent === isUrgent(t, today))
  return q!.id
}

/**
 * What changes when you move a task into another quadrant: importance sets
 * the priority (P2 when it becomes important, P3 when it stops being), and
 * urgency sets the due date (today when it becomes urgent, none when it
 * stops being). Unchanged sides keep their values.
 */
export function moveToQuadrant(t: TaskLike, to: QuadrantId, today: string): Partial<TaskLike> {
  const target = QUADRANTS.find((q) => q.id === to)!
  const patch: Partial<TaskLike> = {}
  if (target.important !== isImportant(t)) patch.priority = target.important ? 2 : 3
  if (target.urgent !== isUrgent(t, today)) patch.dueDate = target.urgent ? today : null
  return patch
}

/**
 * Where an arrow key takes a task being moved by keyboard, or null to stay.
 * On the 2×2 grid, left/right is urgent/not and up/down is important/not;
 * stacked (phone), every arrow steps through the list order.
 */
export function quadrantStep(from: QuadrantId, key: string, stacked: boolean): QuadrantId | null {
  const back = key === "ArrowUp" || key === "ArrowLeft"
  const forward = key === "ArrowDown" || key === "ArrowRight"
  if (!back && !forward) return null
  if (stacked) {
    const i = QUADRANTS.findIndex((q) => q.id === from) + (back ? -1 : 1)
    return QUADRANTS[i]?.id ?? null
  }
  const here = QUADRANTS.find((q) => q.id === from)!
  const important = key === "ArrowUp" ? true : key === "ArrowDown" ? false : here.important
  const urgent = key === "ArrowLeft" ? true : key === "ArrowRight" ? false : here.urgent
  const to = QUADRANTS.find((q) => q.important === important && q.urgent === urgent)!.id
  return to === from ? null : to
}

// ── Estimates ───────────────────────────────────────────────────────────────

export type EstimateSample = { categoryId: string | null; estimate: number; actual: number }
export type Calibration = { ratio: number; samples: number; scope: "category" | "all" }

/** Fewer than this many finished tasks is too little history to suggest anything. */
export const MIN_SAMPLES = 4

/**
 * How long your tasks really take compared with your estimates: for this
 * category when there is enough history, otherwise across all tasks (the
 * outside view, Kahneman & Tversky).
 */
export function calibrate(samples: EstimateSample[], categoryId: string | null): Calibration | null {
  const ratio = (list: EstimateSample[]) => list.reduce((s, x) => s + x.actual, 0) / list.reduce((s, x) => s + x.estimate, 0)
  const own = categoryId ? samples.filter((s) => s.categoryId === categoryId) : []
  if (own.length >= MIN_SAMPLES) return { ratio: ratio(own), samples: own.length, scope: "category" }
  if (samples.length >= MIN_SAMPLES) return { ratio: ratio(samples), samples: samples.length, scope: "all" }
  return null
}

/**
 * A gentle suggestion when your history says an estimate is off by more than
 * about 15–20%. Rounded to 5 minutes; never below 5.
 */
export function estimateNudge(estimate: number, cal: Calibration | null): { suggested: number; text: string } | null {
  if (!cal || estimate <= 0 || (cal.ratio >= 0.85 && cal.ratio <= 1.2)) return null
  const suggested = Math.max(5, Math.round((estimate * cal.ratio) / 5) * 5)
  if (suggested === estimate) return null
  const which = cal.scope === "category" ? "Tasks like this" : "Your tasks"
  const how = cal.ratio > 1 ? `have taken about ${cal.ratio.toFixed(1)}× your estimates` : `have taken about ${Math.round(cal.ratio * 100)}% of your estimates`
  return { suggested, text: `${which} ${how} (${cal.samples} finished).` }
}
