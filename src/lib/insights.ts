import type { Category, FocusSession, Habit, HabitLog, Task, TimeBlock, TimeEntry } from "./types"
import { dateKey, datesInRange, minutesBetween, splitByDay } from "./time"
import { habitSince, isScheduled } from "./streaks"
import { mergeIntervals, overlapMs, subtractIntervals, toInterval, type Interval } from "./intervals"

// Pure aggregation for the Insights and Review pages. Everything here takes
// already-loaded rows so it can be unit-tested without a database.

export const UNCATEGORIZED = "none"

/** Minutes a block actually happened for. Unmarked or skipped blocks count as 0. */
export function blockActualMinutes(block: Pick<TimeBlock, "startsAt" | "endsAt" | "status" | "actualMinutes">): number {
  const planned = minutesBetween(block.startsAt, block.endsAt)
  switch (block.status) {
    case "done":
      return block.actualMinutes ?? planned
    case "partial":
      return block.actualMinutes ?? Math.round(planned / 2)
    default:
      return 0
  }
}

/** The planned span of every done or partly-done block, merged. */
function doneBlockIntervals(blocks: TimeBlock[]): Interval[] {
  return mergeIntervals(blocks.filter((b) => b.status === "done" || b.status === "partial").map((b) => toInterval(b.startsAt, b.endsAt)))
}

/**
 * Focus minutes that are not already covered by a done/partial block, so a
 * Pomodoro run inside a planned block is not counted twice.
 */
export function focusMinutesOutsideBlocks(session: Pick<FocusSession, "startedAt" | "endedAt">, doneBlocks: Interval[]): number {
  const iv = { start: session.startedAt.getTime(), end: session.endedAt.getTime() }
  return Math.max(0, Math.round((iv.end - iv.start - overlapMs(iv, doneBlocks)) / 60_000))
}

/** A stretch of a time entry that counts: covered by nothing counted before it. */
export type LoggedPiece = { entry: TimeEntry; start: Date; end: Date }

/**
 * The parts of time-log entries that count toward tracked time. Done blocks
 * and focus sessions (`taken`) come first; an entry adds only what they don't
 * cover, and overlapping entries count once (the earlier one wins). A running
 * entry runs until `now`.
 */
export function loggedPieces(entries: TimeEntry[], taken: Interval[], now: Date): LoggedPiece[] {
  let covered = mergeIntervals(taken)
  const out: LoggedPiece[] = []
  for (const entry of [...entries].sort((a, b) => a.startedAt.getTime() - b.startedAt.getTime())) {
    const end = entry.endedAt ?? now
    if (end <= entry.startedAt) continue
    const iv = toInterval(entry.startedAt, end)
    for (const piece of subtractIntervals(iv, covered)) out.push({ entry, start: new Date(piece.start), end: new Date(piece.end) })
    covered = mergeIntervals([...covered, iv])
  }
  return out
}

/**
 * Minutes actually spent on each task: its done and partly-done blocks, plus
 * focus sessions and time-log entries on it that fall outside those blocks
 * (never counted twice).
 */
export function taskActualMinutes(taskBlocks: TimeBlock[], taskFocus: FocusSession[], taskEntries: TimeEntry[] = [], now: Date = new Date()): Map<string, number> {
  const actual = new Map<string, number>()
  const add = (id: string, n: number) => actual.set(id, (actual.get(id) ?? 0) + n)
  for (const b of taskBlocks) if (b.taskId) add(b.taskId, blockActualMinutes(b))
  const done = doneBlockIntervals(taskBlocks)
  const focus = taskFocus.filter((f) => f.taskId && f.kind === "focus")
  for (const f of focus) add(f.taskId!, focusMinutesOutsideBlocks(f, done))
  const taken = [...done, ...focus.map((f) => toInterval(f.startedAt, f.endedAt))]
  for (const p of loggedPieces(taskEntries.filter((e) => e.taskId), taken, now)) add(p.entry.taskId!, minutesBetween(p.start, p.end))
  return actual
}

export type InsightsInput = {
  from: string
  to: string
  today: string
  tz: string
  now: Date
  categories: Category[]
  blocks: TimeBlock[]
  focus: FocusSession[]
  tasksDone: Pick<Task, "id" | "title" | "completedAt" | "estimateMinutes">[]
  /** All blocks and focus sessions linked to the tasks in `tasksDone`, any date. */
  taskBlocks: TimeBlock[]
  taskFocus: FocusSession[]
  habits: Habit[]
  habitLogs: HabitLog[]
  /** Time-log entries overlapping the range (a running one counts up to `now`). */
  entries?: TimeEntry[]
  /** Time-log entries linked to the tasks in `tasksDone`, any date. */
  taskEntries?: TimeEntry[]
}

export type DayStats = {
  date: string
  planned: number
  tracked: number
  focus: number
  tasksDone: number
  byCategory: Record<string, number>
}

export type CategoryStats = {
  id: string
  name: string
  color: string
  planned: number
  tracked: number
  goal: { target: number; type: Category["goalType"]; pct: number; onTrack: boolean } | null
}

export type HabitStats = { id: string; name: string; color: string; scheduled: number; met: number; rate: number | null }

export type Insights = {
  days: number
  totals: {
    planned: number
    tracked: number
    focus: number
    /** Minutes the time log added beyond blocks and focus. */
    logged: number
    completionPct: number | null
    unreviewedBlocks: number
    tasksDone: number
    habitRate: number | null
  }
  byCategory: CategoryStats[]
  byDay: DayStats[]
  habits: HabitStats[]
  estimates: {
    compared: number
    estimate: number
    actual: number
    ratio: number | null
    overruns: { title: string; estimate: number; actual: number }[]
  }
}

export function computeInsights(input: InsightsInput): Insights {
  const { from, to, tz, now, today } = input
  const dates = datesInRange(from, to)
  const inRange = (d: string) => d >= from && d <= to
  const catKey = (id: string | null) => id ?? UNCATEGORIZED

  const byDay = new Map<string, DayStats>(
    dates.map((date) => [date, { date, planned: 0, tracked: 0, focus: 0, tasksDone: 0, byCategory: {} }]),
  )
  const catPlanned = new Map<string, number>()
  const catTracked = new Map<string, number>()
  const add = (map: Map<string, number>, key: string, n: number) => map.set(key, (map.get(key) ?? 0) + n)
  const addDayCat = (day: DayStats, key: string, n: number) => {
    day.byCategory[key] = (day.byCategory[key] ?? 0) + n
  }

  // Blocks: planned minutes per day, actual minutes spread in the same proportion.
  let pastPlanned = 0
  let pastActual = 0
  let unreviewedBlocks = 0
  for (const block of input.blocks) {
    const planned = minutesBetween(block.startsAt, block.endsAt)
    const actual = blockActualMinutes(block)
    const key = catKey(block.categoryId)
    for (const slice of splitByDay(block.startsAt, block.endsAt, tz)) {
      const day = byDay.get(slice.date)
      if (!day) continue
      const share = planned ? slice.minutes / planned : 0
      const sliceActual = Math.round(actual * share)
      day.planned += slice.minutes
      day.tracked += sliceActual
      addDayCat(day, key, sliceActual)
      add(catPlanned, key, slice.minutes)
      add(catTracked, key, sliceActual)
      if (block.endsAt <= now) {
        pastPlanned += slice.minutes
        pastActual += sliceActual
      }
    }
    if (block.endsAt <= now && block.status === "planned" && inRange(dateKey(block.startsAt, tz))) unreviewedBlocks += 1
  }

  // Focus sessions: credited to the day they started, minus any time inside done blocks.
  const doneIntervals = doneBlockIntervals(input.blocks)
  let focusTotal = 0
  for (const session of input.focus) {
    if (session.kind !== "focus") continue
    const day = byDay.get(dateKey(session.startedAt, tz))
    if (!day) continue
    const minutes = minutesBetween(session.startedAt, session.endedAt)
    const extra = focusMinutesOutsideBlocks(session, doneIntervals)
    day.focus += minutes
    focusTotal += minutes
    day.tracked += extra
    addDayCat(day, catKey(session.categoryId), extra)
    add(catTracked, catKey(session.categoryId), extra)
  }

  // Time-log entries: only the minutes no done block, focus session or earlier
  // entry already covers, split across the days they fall on.
  const focusIntervals = input.focus.filter((f) => f.kind === "focus").map((f) => toInterval(f.startedAt, f.endedAt))
  let loggedTotal = 0
  for (const piece of loggedPieces(input.entries ?? [], [...doneIntervals, ...focusIntervals], now)) {
    const key = catKey(piece.entry.categoryId)
    for (const slice of splitByDay(piece.start, piece.end, tz)) {
      const day = byDay.get(slice.date)
      if (!day) continue
      day.tracked += slice.minutes
      addDayCat(day, key, slice.minutes)
      add(catTracked, key, slice.minutes)
      loggedTotal += slice.minutes
    }
  }

  for (const task of input.tasksDone) {
    if (!task.completedAt) continue
    const day = byDay.get(dateKey(task.completedAt, tz))
    if (day) day.tasksDone += 1
  }

  const days = dates.length
  const known = new Map(input.categories.map((c) => [c.id, c]))
  const catIds = new Set<string>([
    ...input.categories.filter((c) => !c.archived).map((c) => c.id),
    ...catPlanned.keys(),
    ...catTracked.keys(),
  ])
  const byCategory: CategoryStats[] = [...catIds]
    .map((id) => {
      const cat = known.get(id)
      const planned = catPlanned.get(id) ?? 0
      const tracked = catTracked.get(id) ?? 0
      let goal: CategoryStats["goal"] = null
      if (cat?.goalMinutesPerWeek) {
        const target = Math.round((cat.goalMinutesPerWeek * days) / 7)
        goal = {
          target,
          type: cat.goalType,
          pct: target ? Math.round((tracked / target) * 100) : 0,
          onTrack: cat.goalType === "at_least" ? tracked >= target : tracked <= target,
        }
      }
      return {
        id,
        name: cat?.name ?? "Uncategorized",
        color: cat?.color ?? "#94a3b8",
        planned,
        tracked,
        goal,
      }
    })
    .filter((c) => c.planned > 0 || c.tracked > 0 || c.goal)
    .sort((a, b) => (known.get(a.id)?.sortOrder ?? Infinity) - (known.get(b.id)?.sortOrder ?? Infinity))

  // Habits: scheduled days from the habit's first day (or first log) up to today.
  const logsByHabit = new Map<string, Map<string, number>>()
  // Rest days (excused) never count against a habit.
  const restDays = new Set<string>()
  for (const log of input.habitLogs) {
    if (log.excused) restDays.add(`${log.habitId}|${log.date}`)
    if (!logsByHabit.has(log.habitId)) logsByHabit.set(log.habitId, new Map())
    logsByHabit.get(log.habitId)!.set(log.date, log.count)
  }
  const lastCounted = to < today ? to : today
  const habits: HabitStats[] = input.habits
    .filter((h) => !h.archived)
    .map((h) => {
      const counts = logsByHabit.get(h.id) ?? new Map<string, number>()
      const since = habitSince(h.createdAt, counts, tz)
      const start = since > from ? since : from
      let scheduled = 0
      let met = 0
      if (start <= lastCounted) {
        for (const d of datesInRange(start, lastCounted)) {
          if (!isScheduled(h.daysOfWeek, d) || restDays.has(`${h.id}|${d}`)) continue
          const done = (counts.get(d) ?? 0) >= h.targetPerDay
          if (d === today && !done) continue // the day is not over yet
          scheduled += 1
          if (done) met += 1
        }
      }
      return { id: h.id, name: h.name, color: h.color, scheduled, met, rate: scheduled ? met / scheduled : null }
    })
  const habitScheduled = habits.reduce((s, h) => s + h.scheduled, 0)
  const habitMet = habits.reduce((s, h) => s + h.met, 0)

  // Estimate accuracy for tasks finished in range that had an estimate.
  const taskActual = taskActualMinutes(input.taskBlocks, input.taskFocus, input.taskEntries ?? [], now)
  const compared = input.tasksDone.filter((t) => t.estimateMinutes && (taskActual.get(t.id) ?? 0) > 0)
  const estimate = compared.reduce((s, t) => s + (t.estimateMinutes ?? 0), 0)
  const actual = compared.reduce((s, t) => s + (taskActual.get(t.id) ?? 0), 0)
  const overruns = compared
    .map((t) => ({ title: t.title, estimate: t.estimateMinutes ?? 0, actual: taskActual.get(t.id) ?? 0 }))
    .filter((r) => r.actual > r.estimate)
    .sort((a, b) => b.actual - b.estimate - (a.actual - a.estimate))
    .slice(0, 5)

  const dayList = [...byDay.values()]
  return {
    days,
    totals: {
      planned: dayList.reduce((s, d) => s + d.planned, 0),
      tracked: dayList.reduce((s, d) => s + d.tracked, 0),
      focus: focusTotal,
      logged: loggedTotal,
      completionPct: pastPlanned ? Math.round((pastActual / pastPlanned) * 100) : null,
      unreviewedBlocks,
      tasksDone: dayList.reduce((s, d) => s + d.tasksDone, 0),
      habitRate: habitScheduled ? habitMet / habitScheduled : null,
    },
    byCategory,
    byDay: dayList,
    habits,
    estimates: { compared: compared.length, estimate, actual, ratio: estimate ? actual / estimate : null, overruns },
  }
}

