"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { ArrowLeft, ArrowRight, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAction } from "@/hooks/use-action"
import { createCapture } from "@/features/captures/actions"
import type { FeaturePreset } from "@/content/features"
import { applyAppearance } from "@/lib/appearance-client"
import type { Layout } from "@/lib/layout"
import type { ThemeChoice } from "@/lib/themes"
import type { Settings } from "@/lib/types"
import { cn } from "@/lib/utils"
import { STEP_LABELS, stepBeside, stepIndex, welcomeSteps, type WelcomeStep } from "@/lib/welcome"
import { applyFeaturePreset, completeWelcome, updateAppearance, updateSettings } from "../actions"
import { CaptureStep, DayStep, DoneStep, FeaturesStep, HelloStep, LookStep, PRESET_INFO, type DayValue, type PresetChoice } from "./welcome-steps"

// The first-visit welcome: a few short steps that set up the basics, each
// one skippable. The phone gets a full-screen flow with the buttons in thumb
// reach; the desktop gets a panel with the steps listed beside it. Choices
// save as you go, so leaving half-way keeps what you set.

type Action = {
  label: string
  busy?: string
  disabled?: boolean
  onClick: () => void
}
type StepView = {
  title: string
  lead: ReactNode
  body: ReactNode
  primary: Action
}

export type WelcomeProps = {
  layout: Layout
  enabled: readonly string[]
  settings: Settings
  timezones: string[]
  theme: ThemeChoice
  /** The preset today's features match, if any. */
  preset: FeaturePreset | null
  shortcuts: boolean
  /** "Why this works" notes for the features and capture steps (server components). */
  presetWhy?: ReactNode
  captureWhy?: ReactNode
}

export function WelcomeFlow({
  layout,
  enabled,
  settings,
  timezones,
  theme: initialTheme,
  preset: initialPreset,
  shortcuts,
  presetWhy,
  captureWhy,
}: WelcomeProps) {
  const router = useRouter()
  const { pending, run } = useAction()
  const steps = welcomeSteps(enabled)

  const [step, setStep] = useState<WelcomeStep>("hello")
  const [day, setDay] = useState<DayValue>({
    timezone: settings.timezone,
    dayStartHour: settings.dayStartHour,
    dayEndHour: settings.dayEndHour,
  })
  const [savedDay, setSavedDay] = useState(day)
  const [theme, setTheme] = useState(initialTheme)
  // A set you've already adjusted is kept unless you pick a preset.
  const [preset, setPreset] = useState<PresetChoice>(initialPreset ?? "keep")
  const [appliedPreset, setAppliedPreset] = useState<PresetChoice>(initialPreset ?? "keep")
  const [note, setNote] = useState("")
  const [savedNote, setSavedNote] = useState<string | null>(null)

  // Moving to a step puts focus on its heading, so screen readers announce it.
  const heading = useRef<HTMLHeadingElement>(null)
  const moved = useRef(false)
  useEffect(() => {
    if (!moved.current) return
    moved.current = false
    window.scrollTo({ top: 0 })
    heading.current?.focus()
  }, [step])

  const go = (to: WelcomeStep) => {
    moved.current = true
    setStep(to)
  }
  const next = () => go(stepBeside(step, steps, 1))
  const back = () => go(stepBeside(step, steps, -1))
  const index = stepIndex(step, steps)

  async function finish(href: string) {
    if (await run(() => completeWelcome())) router.push(href)
  }

  async function saveDay() {
    const changed = day.timezone !== savedDay.timezone || day.dayStartHour !== savedDay.dayStartHour || day.dayEndHour !== savedDay.dayEndHour
    if (changed && !(await run(() => updateSettings({ ...settings, ...day })))) return
    setSavedDay(day)
    next()
  }

  function pickTheme(choice: ThemeChoice) {
    setTheme(choice)
    applyAppearance({ theme: choice })
    run(() => updateAppearance({ theme: choice }))
  }

  async function savePreset() {
    if (preset !== "keep" && preset !== appliedPreset && !(await run(() => applyFeaturePreset(preset)))) return
    setAppliedPreset(preset)
    next()
  }

  async function saveNote() {
    const text = note.trim()
    if (text && !(await run(() => createCapture(text, "inbox")))) return
    if (text) {
      setSavedNote(text)
      setNote("")
    }
    next()
  }

  const views: Record<WelcomeStep, StepView> = {
    hello: {
      title: "Welcome to TimeTracker",
      lead: "A calm place for your day: what you plan, what you do, and how your time really went. Every feature is backed by research, and any of it can be switched off.",
      body: <HelloStep layout={layout} />,
      primary: { label: "Let's begin", onClick: next },
    },
    day: {
      title: "Your day",
      lead: "So that “today” starts and ends when yours does.",
      body: <DayStep value={day} onChange={setDay} timezones={timezones} />,
      primary: {
        label: "Continue",
        busy: "Saving…",
        disabled: day.dayEndHour <= day.dayStartHour,
        onClick: saveDay,
      },
    },
    look: {
      title: "Pick a look",
      lead: "The page changes as you choose. Accent colour, text size and Reduce motion are in Settings › Appearance.",
      body: <LookStep value={theme} onPick={pickTheme} layout={layout} />,
      primary: { label: "Continue", onClick: next },
    },
    features: {
      title: "How much to switch on",
      lead: "A starting point only: every feature has its own switch in Settings › Features, and switching one off never deletes its data.",
      body: <FeaturesStep value={preset} onChange={setPreset} custom={initialPreset === null} why={presetWhy} />,
      primary: {
        label: preset === "keep" ? "Keep my set" : `Continue with ${PRESET_INFO[preset].label}`,
        busy: "Saving…",
        onClick: savePreset,
      },
    },
    capture: {
      title: "Get one thing off your mind",
      lead: "Whatever is nagging at you goes into the inbox first, so it stops pulling at your attention. You sort it later.",
      body: <CaptureStep value={note} onChange={setNote} saved={savedNote} layout={layout} shortcuts={shortcuts} why={captureWhy} />,
      primary: {
        label: note.trim() ? "Save to inbox" : "Continue",
        busy: "Saving…",
        onClick: saveNote,
      },
    },
    done: {
      title: "You're all set",
      lead: "Here's where things are. The Guide on Today suggests what to do next, one step at a time.",
      body: <DoneStep enabled={enabled} layout={layout} shortcuts={shortcuts} onPaths={() => finish("/paths")} pending={pending} />,
      primary: {
        label: "Open Today",
        busy: "Opening…",
        onClick: () => finish("/today"),
      },
    },
  }

  const frame = {
    step,
    steps,
    index,
    view: views[step],
    pending,
    heading,
    onBack: back,
    onJump: go,
    onSkip: () => finish("/today"),
  }
  return layout === "phone" ? <PhoneFrame {...frame} /> : <DesktopFrame {...frame} />
}

// ── Frames ─────────────────────────────────────────────────────────────────

type FrameProps = {
  step: WelcomeStep
  steps: WelcomeStep[]
  index: number
  view: StepView
  pending: boolean
  heading: React.RefObject<HTMLHeadingElement | null>
  onBack: () => void
  onJump: (step: WelcomeStep) => void
  onSkip: () => void
}

function submit(view: StepView) {
  return (e: React.FormEvent) => {
    e.preventDefault()
    if (!view.primary.disabled) view.primary.onClick()
  }
}

function Brand({ size = 40 }: { size?: number }) {
  return <Image src="/icon-192.png" alt="" width={size} height={size} className="shrink-0 rounded-[28%] shadow-sm" priority />
}

/** Title and lead, animated in on each step (Reduce motion stills it). */
function StepHeader({
  step,
  steps,
  index,
  view,
  heading,
  large,
}: Pick<FrameProps, "step" | "steps" | "index" | "view" | "heading"> & {
  large: boolean
}) {
  return (
    <header className="grid gap-3">
      <p className="text-sm font-medium text-primary">
        {step === "done" ? (
          <span className="inline-flex items-center gap-1.5">
            <Check className="size-4" aria-hidden /> Done
          </span>
        ) : (
          `Step ${index + 1} of ${steps.length}`
        )}
      </p>
      <h1
        ref={heading}
        tabIndex={-1}
        id="welcome-title"
        className={cn("font-heading font-semibold tracking-tight outline-none", large ? "text-3xl md:text-4xl" : "text-2xl md:text-3xl")}
      >
        {view.title}
      </h1>
      <p className="max-w-prose text-muted-foreground">{view.lead}</p>
    </header>
  )
}

function DesktopFrame({ step, steps, index, view, pending, heading, onBack, onJump, onSkip }: FrameProps) {
  return (
    <main className="grid min-h-dvh place-items-center p-6 lg:p-10">
      <form
        onSubmit={submit(view)}
        aria-labelledby="welcome-title"
        className="glass-surface grid w-full max-w-5xl overflow-hidden rounded-3xl border border-border bg-card md:grid-cols-[15rem_minmax(0,1fr)]"
        style={{ minHeight: "min(42rem, calc(100dvh - 5rem))" }}
      >
        <aside className="flex flex-col gap-8 border-b border-border bg-background/25 p-6 md:border-r md:border-b-0 lg:p-7">
          <div className="flex items-center gap-3">
            <Brand />
            <div className="grid">
              <span className="font-heading font-semibold">TimeTracker</span>
              <span className="text-xs text-muted-foreground">Getting started</span>
            </div>
          </div>

          <ol aria-label="Steps" className="grid gap-1">
            {steps.map((s, i) => {
              const current = s === step
              const done = i < index
              return (
                <li key={s}>
                  <button
                    type="button"
                    onClick={() => onJump(s)}
                    // Only steps you've passed can be revisited; forward is always through Continue, so nothing is skipped unsaved.
                    disabled={!done || pending}
                    aria-current={current ? "step" : undefined}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm transition-colors",
                      current ? "bg-primary/12 font-medium text-foreground" : done ? "text-foreground hover:bg-accent" : "text-muted-foreground",
                      "disabled:cursor-default",
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "flex size-6 shrink-0 items-center justify-center rounded-full border text-xs tabular-nums",
                        current && "border-primary bg-primary text-primary-foreground",
                        done && "border-primary/50 text-primary",
                        !current && !done && "border-border",
                      )}
                    >
                      {done ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
                    </span>
                    {STEP_LABELS[s]}
                    {done && <span className="sr-only">(done, go back)</span>}
                  </button>
                </li>
              )
            })}
          </ol>

          <div className="mt-auto grid gap-2 text-xs text-muted-foreground">
            <p>Choices save as you go. Nothing here is required.</p>
            {step !== "done" && (
              <button type="button" onClick={onSkip} disabled={pending} className="w-fit underline underline-offset-4 hover:text-foreground">
                Skip setup
              </button>
            )}
          </div>
        </aside>

        <section className="flex min-w-0 flex-col p-7 lg:p-10">
          <div key={step} className="flex flex-1 flex-col gap-7 duration-300 animate-in fade-in slide-in-from-bottom-2">
            <StepHeader step={step} steps={steps} index={index} view={view} heading={heading} large={step === "hello"} />
            {view.body}
          </div>
          <footer className="mt-8 flex items-center gap-3 border-t border-border pt-6">
            {index > 0 && step !== "done" && (
              <Button type="button" variant="ghost" onClick={onBack} disabled={pending} className="h-10 px-3">
                <ArrowLeft aria-hidden /> Back
              </Button>
            )}
            <Button type="submit" disabled={pending || view.primary.disabled} className="ml-auto h-11 min-w-36 px-5 text-base">
              {pending && view.primary.busy ? view.primary.busy : view.primary.label}
              {!pending && <ArrowRight aria-hidden />}
            </Button>
          </footer>
        </section>
      </form>
    </main>
  )
}

function PhoneFrame({ step, steps, index, view, pending, heading, onBack, onSkip }: FrameProps) {
  return (
    <form onSubmit={submit(view)} aria-labelledby="welcome-title" className="glass-surface flex min-h-dvh flex-col bg-card">
      <div className="flex items-center gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2">
        {index > 0 && step !== "done" ? (
          <button
            type="button"
            onClick={onBack}
            disabled={pending}
            aria-label="Back"
            className="flex size-11 items-center justify-center rounded-full hover:bg-accent"
          >
            <ArrowLeft className="size-5" aria-hidden />
          </button>
        ) : (
          <span className="flex size-11 items-center justify-center">
            <Brand size={30} />
          </span>
        )}
        <div
          role="progressbar"
          aria-label="Welcome progress"
          aria-valuemin={1}
          aria-valuemax={steps.length}
          aria-valuenow={index + 1}
          aria-valuetext={`Step ${index + 1} of ${steps.length}: ${STEP_LABELS[step]}`}
          className="flex flex-1 gap-1.5 px-1"
        >
          {steps.map((s, i) => (
            <span key={s} className={cn("h-1.5 flex-1 rounded-full transition-colors duration-300", i <= index ? "bg-primary" : "bg-muted")} />
          ))}
        </div>
        {step !== "done" ? (
          <button
            type="button"
            onClick={onSkip}
            disabled={pending}
            className="h-11 rounded-full px-3 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            Skip
          </button>
        ) : (
          <span className="w-11" />
        )}
      </div>

      <main className="flex-1 px-5 pt-4 pb-8">
        <div key={step} className="grid gap-6 duration-300 animate-in fade-in slide-in-from-right-3">
          <StepHeader step={step} steps={steps} index={index} view={view} heading={heading} large={step === "hello"} />
          {view.body}
        </div>
      </main>

      <div className="sticky bottom-0 z-10 border-t border-border bg-popover px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <Button type="submit" disabled={pending || view.primary.disabled} className="h-12 w-full text-base">
          {pending && view.primary.busy ? view.primary.busy : view.primary.label}
        </Button>
      </div>
    </form>
  )
}
