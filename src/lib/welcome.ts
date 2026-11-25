import { FEATURE_GROUPS, FEATURE_PRESETS, FEATURES, type FeatureGroup, type FeaturePreset } from "@/content/features"
import { formatClock } from "./time"

// The first-visit welcome's steps, kept pure so they can be tested. The
// component lives in src/features/settings/components/welcome-flow.tsx.

export const WELCOME_STEPS = ["hello", "day", "look", "features", "capture", "done"] as const
export type WelcomeStep = (typeof WELCOME_STEPS)[number]

/** Short names for the step list and the progress bar. */
export const STEP_LABELS: Record<WelcomeStep, string> = {
  hello: "Welcome",
  day: "Your day",
  look: "Look",
  features: "Features",
  capture: "First note",
  done: "Ready",
}

/** The steps shown: the capture step only while the capture inbox is on. */
export function welcomeSteps(enabled: readonly string[]): WelcomeStep[] {
  return WELCOME_STEPS.filter((s) => s !== "capture" || enabled.includes("capture"))
}

/**
 * The step after (or before) `step` among the shown ones. Works even when
 * `step` itself is no longer shown, so a feature switched off mid-way can't
 * strand you.
 */
export function stepBeside(step: WelcomeStep, shown: readonly WelcomeStep[], direction: 1 | -1): WelcomeStep {
  const order = WELCOME_STEPS.indexOf(step)
  const candidates = shown.filter((s) => (direction === 1 ? WELCOME_STEPS.indexOf(s) > order : WELCOME_STEPS.indexOf(s) < order))
  if (candidates.length === 0) return step
  return direction === 1 ? candidates[0] : candidates[candidates.length - 1]
}

/** Position of `step` among the shown steps (0-based), falling back to the nearest one before it. */
export function stepIndex(step: WelcomeStep, shown: readonly WelcomeStep[]): number {
  const exact = shown.indexOf(step)
  if (exact >= 0) return exact
  return Math.max(0, shown.indexOf(stepBeside(step, shown, -1)))
}

/** "07:00"; the end of the day is "24:00", as in Settings. */
export const hourLabel = (hour: number) => (hour === 24 ? "24:00" : formatClock(hour * 60))

/** Where the day sits on a 24-hour track, for the little bar on the "Your day" step. Null when it ends before it starts. */
export function daySpan(start: number, end: number): { hours: number; left: number; width: number } | null {
  if (!(end > start) || start < 0 || end > 24) return null
  return { hours: end - start, left: (start / 24) * 100, width: ((end - start) / 24) * 100 }
}

/** A preset's features, grouped as in Settings › Features, for "What's included". */
export function presetContents(preset: FeaturePreset): { group: FeatureGroup; labels: string[] }[] {
  const on = new Set<string>(FEATURE_PRESETS[preset])
  return FEATURE_GROUPS.map((group) => ({
    group,
    labels: FEATURES.filter((f) => f.group === group && on.has(f.key)).map((f) => f.label),
  })).filter((g) => g.labels.length > 0)
}
