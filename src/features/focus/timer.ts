// Pomodoro timer as plain state transitions so it can be persisted to
// localStorage, survive reloads and be unit-tested without a browser.

export type Mode = "focus" | "short" | "long"
export type Durations = { focus: number; short: number; long: number } // minutes

export type TimerState = {
  mode: Mode
  status: "idle" | "running" | "paused"
  /** When the current run will end (running only). */
  endsAt: number | null
  /** Time left (paused only). */
  remainingMs: number
  /** Time actually spent running in this session before the current run. */
  elapsedMs: number
  /** When the current run began (running only). */
  runStart: number | null
  /** Focus sessions finished since the last long break. */
  cycle: number
  taskId: string | null
  categoryId: string | null
}

export const LONG_BREAK_EVERY = 4

export const initialTimer: TimerState = {
  mode: "focus",
  status: "idle",
  endsAt: null,
  remainingMs: 0,
  elapsedMs: 0,
  runStart: null,
  cycle: 0,
  taskId: null,
  categoryId: null,
}

export function durationMs(mode: Mode, d: Durations): number {
  return d[mode] * 60_000
}

export function remaining(s: TimerState, d: Durations, now: number): number {
  if (s.status === "running" && s.endsAt) return Math.max(0, s.endsAt - now)
  if (s.status === "paused") return s.remainingMs
  return durationMs(s.mode, d)
}

export function start(s: TimerState, d: Durations, now: number): TimerState {
  if (s.status === "running") return s
  const left = s.status === "paused" ? s.remainingMs : durationMs(s.mode, d)
  return { ...s, status: "running", runStart: now, endsAt: now + left, elapsedMs: s.status === "paused" ? s.elapsedMs : 0 }
}

export function pause(s: TimerState, now: number): TimerState {
  if (s.status !== "running" || !s.endsAt || s.runStart === null) return s
  return {
    ...s,
    status: "paused",
    remainingMs: Math.max(0, s.endsAt - now),
    elapsedMs: s.elapsedMs + (now - s.runStart),
    endsAt: null,
    runStart: null,
  }
}

/** Total time spent running, up to `now` (or the scheduled end, whichever is first). */
export function elapsed(s: TimerState, now: number): number {
  if (s.status === "running" && s.runStart !== null && s.endsAt) return s.elapsedMs + (Math.min(now, s.endsAt) - s.runStart)
  return s.elapsedMs
}

export function nextMode(s: TimerState, finishedFocus: boolean): { mode: Mode; cycle: number } {
  if (s.mode !== "focus") return { mode: "focus", cycle: s.mode === "long" ? 0 : s.cycle }
  const cycle = finishedFocus ? s.cycle + 1 : s.cycle
  return { mode: cycle > 0 && cycle % LONG_BREAK_EVERY === 0 ? "long" : "short", cycle }
}

/** Back to idle on another mode, keeping the task/category selection. */
export function switchMode(s: TimerState, mode: Mode, cycle = s.cycle): TimerState {
  return { ...initialTimer, mode, cycle, taskId: s.taskId, categoryId: s.categoryId }
}

export type FinishedSession = { startedAt: Date; endedAt: Date; plannedMinutes: number; completed: boolean }

/**
 * Ends the current session. Returns the next state plus the session to save
 * (focus only). `startedAt` is backdated by the time actually focused, so
 * pauses never count as focus time.
 */
export function finish(s: TimerState, d: Durations, now: number, completed: boolean): { next: TimerState; session: FinishedSession | null } {
  const end = completed && s.endsAt ? Math.min(now, s.endsAt) : now
  const focused = elapsed(s, end)
  const session =
    s.mode === "focus" && focused >= 60_000
      ? { startedAt: new Date(end - focused), endedAt: new Date(end), plannedMinutes: d.focus, completed }
      : null
  const { mode, cycle } = nextMode(s, completed && s.mode === "focus")
  return { next: switchMode(s, mode, cycle), session }
}

export function formatCountdown(ms: number): string {
  const total = Math.ceil(ms / 1000)
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`
}
