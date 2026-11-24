// The routine player: one step at a time, each with its own countdown. Pure
// state transitions (given "now" in ms), so the timing rules are tested
// without a browser. The component adds sound, voice and saving.

export type PlayerStep = { id: string; title: string; seconds: number; habitId: string | null }
export type StepResult = "done" | "skipped" | null
export type PlayerStatus = "ready" | "running" | "paused" | "finished"

export type PlayerState = {
  status: PlayerStatus
  index: number
  /** When the current step's countdown ends (while running). */
  endsAt: number | null
  /** Time left on the current step (while paused). */
  remainingMs: number
  results: StepResult[]
  startedAt: number | null
  finishedAt: number | null
}

export function initialPlayer(steps: PlayerStep[]): PlayerState {
  return { status: "ready", index: 0, endsAt: null, remainingMs: (steps[0]?.seconds ?? 0) * 1000, results: steps.map(() => null), startedAt: null, finishedAt: null }
}

/** Moves to step `next`, or finishes after the last one. */
function goTo(state: PlayerState, steps: PlayerStep[], next: number, now: number): PlayerState {
  if (next >= steps.length) return { ...state, status: "finished", index: steps.length - 1, endsAt: null, remainingMs: 0, finishedAt: now }
  const ms = steps[next].seconds * 1000
  const running = state.status !== "paused"
  return { ...state, index: next, status: running ? "running" : "paused", endsAt: running ? now + ms : null, remainingMs: ms }
}

function mark(state: PlayerState, result: StepResult): StepResult[] {
  return state.results.map((r, i) => (i === state.index ? result : r))
}

export function begin(state: PlayerState, steps: PlayerStep[], now: number): PlayerState {
  if (state.status !== "ready" || steps.length === 0) return state
  return goTo({ ...state, status: "running", startedAt: now }, steps, 0, now)
}

/** Advances when the current step's time is up. `completed` is the step that just finished. */
export function tick(state: PlayerState, steps: PlayerStep[], now: number): { state: PlayerState; completed: number | null } {
  if (state.status !== "running" || state.endsAt === null || now < state.endsAt) return { state, completed: null }
  return { state: goTo({ ...state, results: mark(state, "done") }, steps, state.index + 1, now), completed: state.index }
}

export function pause(state: PlayerState, now: number): PlayerState {
  if (state.status !== "running" || state.endsAt === null) return state
  return { ...state, status: "paused", endsAt: null, remainingMs: Math.max(0, state.endsAt - now) }
}

export function resume(state: PlayerState, now: number): PlayerState {
  if (state.status !== "paused") return state
  return { ...state, status: "running", endsAt: now + state.remainingMs }
}

/** Done early: counts the step as done and moves on. */
export function finishStep(state: PlayerState, steps: PlayerStep[], now: number): PlayerState {
  if (state.status !== "running" && state.status !== "paused") return state
  return goTo({ ...state, results: mark(state, "done") }, steps, state.index + 1, now)
}

export function skip(state: PlayerState, steps: PlayerStep[], now: number): PlayerState {
  if (state.status !== "running" && state.status !== "paused") return state
  return goTo({ ...state, results: mark(state, "skipped") }, steps, state.index + 1, now)
}

/** Back to the previous step, from its start. */
export function back(state: PlayerState, steps: PlayerStep[], now: number): PlayerState {
  if ((state.status !== "running" && state.status !== "paused") || state.index === 0) return state
  const previous = state.index - 1
  return goTo({ ...state, results: state.results.map((r, i) => (i === previous ? null : r)) }, steps, previous, now)
}

export function remainingMs(state: PlayerState, now: number): number {
  return state.status === "running" && state.endsAt !== null ? Math.max(0, state.endsAt - now) : state.remainingMs
}

export function summary(state: PlayerState) {
  return {
    done: state.results.filter((r) => r === "done").length,
    skipped: state.results.filter((r) => r === "skipped").length,
  }
}

/** "4:05" for a countdown. */
export function formatCountdown(ms: number): string {
  const total = Math.ceil(ms / 1000)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`
}

/** Morning before noon, afternoon until five, evening after. */
export type DayPart = "morning" | "afternoon" | "evening"
export function dayPart(minutes: number): DayPart {
  return minutes < 12 * 60 ? "morning" : minutes < 17 * 60 ? "afternoon" : "evening"
}
