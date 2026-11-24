import { dayOfWeek } from "./time"

// Fresh starts: new beginnings on the calendar (a new week, month or year)
// make people more likely to start on their goals (Dai, Milkman & Riis 2014).

export type FreshStart = "year" | "month" | "week"

/** The biggest fresh start that `date` begins, if any. */
export function freshStart(date: string, weekStart: number): FreshStart | null {
  if (date.endsWith("-01-01")) return "year"
  if (date.endsWith("-01")) return "month"
  if (dayOfWeek(date) === weekStart) return "week"
  return null
}

export const FRESH_START_LABEL: Record<FreshStart, string> = { year: "A new year", month: "A new month", week: "A new week" }
