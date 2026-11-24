import type { FocusSession, TimeBlock, TimeEntry } from "./types"
import { mergeIntervals, subtractIntervals, toInterval, type Interval } from "./intervals"
import { blockActualMinutes } from "./insights"
import { zonedInstant } from "./time"

// The time log: what really happened, minute by minute. Pure helpers, so the
// rules are tested without a database.

/** Gaps shorter than this are noise (a coffee, a page load), not untracked time. */
export const MIN_GAP_MINUTES = 15
/** A timer still running after this long is probably forgotten. */
export const LONG_TIMER_MINUTES = 4 * 60

/**
 * The part of a day that can have gaps: from your day-start hour to your
 * day-end hour, and only up to now. Null for days still to come.
 */
export function dayWindow(date: string, tz: string, hours: { dayStartHour: number; dayEndHour: number }, now: Date): { start: Date; end: Date } | null {
  const start = zonedInstant(date, hours.dayStartHour * 60, tz)
  const dayEnd = zonedInstant(date, hours.dayEndHour * 60, tz)
  const end = dayEnd < now ? dayEnd : now
  return end > start ? { start, end } : null
}

/** What a done or partly-done block really covered, from its start. */
export function blockSpan(block: TimeBlock): Interval | null {
  const minutes = blockActualMinutes(block)
  if (minutes <= 0) return null
  const start = block.startsAt.getTime()
  return { start, end: start + minutes * 60_000 }
}

/** Every stretch of time already accounted for: done blocks, focus sessions, log entries. */
export function coveredIntervals(input: { blocks: TimeBlock[]; focus: FocusSession[]; entries: TimeEntry[]; now: Date }): Interval[] {
  return mergeIntervals([
    ...input.blocks.map(blockSpan).filter((iv): iv is Interval => iv !== null),
    ...input.focus.filter((f) => f.kind === "focus").map((f) => toInterval(f.startedAt, f.endedAt)),
    ...input.entries.map((e) => toInterval(e.startedAt, e.endedAt ?? input.now)),
  ])
}

export type Gap = {
  start: Date
  end: Date
  minutes: number
  /** Planned blocks (not yet marked) that fall in this gap: one tap logs them as planned. */
  planned: TimeBlock[]
}

/** Untracked stretches of at least MIN_GAP_MINUTES inside the window. */
export function findGaps(window: { start: Date; end: Date } | null, covered: Interval[], blocks: TimeBlock[] = []): Gap[] {
  if (!window) return []
  return subtractIntervals(toInterval(window.start, window.end), mergeIntervals(covered))
    .map((iv) => ({ start: new Date(iv.start), end: new Date(iv.end), minutes: Math.round((iv.end - iv.start) / 60_000) }))
    .filter((g) => g.minutes >= MIN_GAP_MINUTES)
    .map((g) => ({
      ...g,
      planned: blocks.filter((b) => b.status === "planned" && b.startsAt < g.end && b.endsAt > g.start),
    }))
}

export type LogItem =
  | { kind: "entry"; at: Date; entry: TimeEntry }
  | { kind: "block"; at: Date; block: TimeBlock }
  | { kind: "focus"; at: Date; session: FocusSession }
  | { kind: "gap"; at: Date; gap: Gap }

/**
 * One day's log, in time order: your entries, the planned blocks you marked
 * done, your focus sessions, and the gaps between them.
 */
export function dayLog(input: { entries: TimeEntry[]; blocks: TimeBlock[]; focus: FocusSession[]; gaps: Gap[] }): LogItem[] {
  const items: LogItem[] = [
    ...input.entries.map((entry) => ({ kind: "entry" as const, at: entry.startedAt, entry })),
    ...input.blocks.filter((b) => b.status === "done" || b.status === "partial").map((block) => ({ kind: "block" as const, at: block.startsAt, block })),
    ...input.focus.filter((f) => f.kind === "focus").map((session) => ({ kind: "focus" as const, at: session.startedAt, session })),
    ...input.gaps.map((gap) => ({ kind: "gap" as const, at: gap.start, gap })),
  ]
  return items.sort((a, b) => a.at.getTime() - b.at.getTime())
}

/** Total untracked minutes in the gaps. */
export const untrackedMinutes = (gaps: Gap[]) => gaps.reduce((sum, g) => sum + g.minutes, 0)

/** "1:05:09" (or "5:09" under an hour) for a running timer. */
export function formatElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const pad = (n: number) => String(n).padStart(2, "0")
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`
}
