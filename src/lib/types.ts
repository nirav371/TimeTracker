// Row shapes as returned by postgres.js with the camel-case transform.
// `date` columns are "yyyy-MM-dd" strings; `timestamptz` columns are Dates.

export type Settings = {
  timezone: string
  weekStart: number
  dayStartHour: number
  dayEndHour: number
  focusMinutes: number
  shortBreak: number
  longBreak: number
}

export type GoalType = "at_least" | "at_most"

/** Work counts toward the value of time; life never does. */
export type CategoryKind = "work" | "life"

export type Category = {
  id: string
  name: string
  color: string
  goalMinutesPerWeek: number | null
  goalType: GoalType
  kind: CategoryKind
  sortOrder: number
  archived: boolean
}

export type TimeEntrySource = "timer" | "manual" | "gap" | "routine"

/** Time that really happened. `endedAt` is null while the timer runs. */
export type TimeEntry = {
  id: string
  title: string
  categoryId: string | null
  taskId: string | null
  startedAt: Date
  endedAt: Date | null
  note: string | null
  source: TimeEntrySource
}

export type TaskStatus = "todo" | "doing" | "done"

export type Task = {
  id: string
  title: string
  notes: string | null
  categoryId: string | null
  priority: number
  status: TaskStatus
  dueDate: string | null
  estimateMinutes: number | null
  completedAt: Date | null
  createdAt: Date
}

export type BlockStatus = "planned" | "done" | "partial" | "skipped"

export type TimeBlock = {
  id: string
  startsAt: Date
  endsAt: Date
  title: string
  categoryId: string | null
  taskId: string | null
  routineId: string | null
  status: BlockStatus
  actualMinutes: number | null
  notes: string | null
}

export type Habit = {
  id: string
  name: string
  categoryId: string | null
  color: string
  daysOfWeek: number[]
  targetPerDay: number
  unit: string | null
  archived: boolean
  createdAt: Date
  /** When–then cue in your words: "I pour my morning coffee". */
  cue: string | null
  /** Optional time for the cue, "HH:MM:SS". */
  cueTime: string | null
  /** Habit stacking: done right after this habit. */
  anchorHabitId: string | null
  /** The smallest version you'd still do on a bad day. */
  tinyVersion: string | null
}

/** A day's count for a habit. `excused` marks a rest day that never counts against it. */
export type HabitLog = { habitId: string; date: string; count: number; excused: boolean }

export type RoutineItem = {
  id: string
  routineId: string
  title: string
  gapBeforeMin: number
  durationMin: number
  categoryId: string | null
  sortOrder: number
  /** A habit this step ticks off when it's done. */
  habitId: string | null
}

export type Routine = {
  id: string
  name: string
  daysOfWeek: number[]
  defaultStart: string // "HH:MM:SS"
  /** A nudge at its start time (with notifications on). */
  remind: boolean
  items: RoutineItem[]
}

export type FocusKind = "focus" | "break"

export type FocusSession = {
  id: string
  taskId: string | null
  categoryId: string | null
  startedAt: Date
  endedAt: Date
  plannedMinutes: number
  kind: FocusKind
  completed: boolean
  /** How focused it felt: 1 scattered, 2 okay, 3 deep. Null until rated. */
  quality?: number | null
}

export type ReviewPeriod = "day" | "week"

export type Review = {
  id: string
  period: ReviewPeriod
  periodStart: string
  rating: number | null
  wins: string | null
  improve: string | null
  notes: string | null
}
