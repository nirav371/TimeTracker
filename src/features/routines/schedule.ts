import { zonedInstant } from "@/lib/time"

type Step = { title: string; durationMin: number; gapBeforeMin: number; categoryId: string | null }

/** Lays routine steps out back to back from `startMin` on `date`, honouring each step's gap. */
export function routineSchedule<T extends Step>(steps: T[], date: string, startMin: number, tz: string) {
  let cursor = startMin
  return steps.map((step) => {
    const begin = cursor + step.gapBeforeMin
    cursor = begin + step.durationMin
    return {
      title: step.title,
      categoryId: step.categoryId,
      startMin: begin,
      endMin: cursor,
      startsAt: zonedInstant(date, begin, tz),
      endsAt: zonedInstant(date, cursor, tz),
    }
  })
}
