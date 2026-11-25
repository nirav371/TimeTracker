"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAction } from "@/hooks/use-action"
import { createCapture } from "@/features/captures/actions"
import type { FeaturePreset } from "@/content/features"
import { applyFeaturePreset, completeWelcome } from "../actions"

// A short first-visit welcome. Every step can be skipped, and nothing here is
// required: the presets and the capture are just a head start.

const PRESETS: { key: FeaturePreset; label: string; description: string }[] = [
  {
    key: "balanced",
    label: "Recommended",
    description: "What most people find helpful. Anything you don't use can be switched off later.",
  },
  {
    key: "minimal",
    label: "Minimal",
    description: "Only the essentials: Today, tasks, the planner, Top 3, capture, time log, focus, habits and review.",
  },
  {
    key: "everything",
    label: "Everything",
    description: "Every feature we have built, switched on.",
  },
]

const STEPS = ["welcome", "presets", "capture", "done"] as const
type Step = (typeof STEPS)[number]

export function WelcomeFlow({ captureOn }: { captureOn: boolean }) {
  const router = useRouter()
  const { pending, run } = useAction()
  const [step, setStep] = useState<Step>("welcome")
  const [preset, setPreset] = useState<FeaturePreset>("balanced")
  const [text, setText] = useState("")

  // The capture step only appears when the capture inbox is on.
  const visible = STEPS.filter((s) => s !== "capture" || captureOn)
  const index = visible.indexOf(step)
  const next = () => setStep(visible[Math.min(index + 1, visible.length - 1)])

  async function finish() {
    const ok = await run(() => completeWelcome())
    if (!ok) return
    router.push("/today")
    router.refresh()
  }

  async function choosePreset() {
    const ok = await run(() => applyFeaturePreset(preset), "Features set")
    if (ok) next()
  }

  async function saveCapture() {
    const trimmed = text.trim()
    if (!trimmed) return next()
    const ok = await run(() => createCapture(trimmed, "inbox"), "Saved to your inbox")
    if (ok) next()
  }

  return (
    <section aria-labelledby="welcome-title" className="mx-auto grid max-w-lg gap-6 py-6 md:py-12">
      <p className="text-sm font-medium text-muted-foreground" aria-live="polite">
        Step {index + 1} of {visible.length}
      </p>

      {step === "welcome" && (
        <div className="grid gap-5">
          <h1 id="welcome-title" className="font-heading text-3xl font-semibold tracking-tight">
            Welcome to TimeTracker
          </h1>
          <p className="text-muted-foreground">
            A calm place for your day: what you plan, what you do, and how your time really went. The Guide on Today suggests what to do next, based on
            your own data and the research behind it.
          </p>
          <p className="text-muted-foreground">Nothing here is required. You can change anything later in Settings.</p>
          <div className="flex flex-wrap gap-3">
            <Button onClick={next}>Start</Button>
          </div>
        </div>
      )}

      {step === "presets" && (
        <div className="grid gap-5">
          <h1 id="welcome-title" className="font-heading text-2xl font-semibold tracking-tight">
            How much should be switched on?
          </h1>
          <p className="text-sm text-muted-foreground">Every feature has its own switch in Settings › Features, so this is only a starting point.</p>
          <fieldset className="grid gap-3">
            <legend className="sr-only">Feature preset</legend>
            {PRESETS.map((p) => (
              <label
                key={p.key}
                className={`glass-surface grid cursor-pointer gap-1 rounded-xl border p-4 ${preset === p.key ? "border-primary" : "border-border"}`}
              >
                <span className="flex items-center gap-3">
                  <input type="radio" name="preset" value={p.key} checked={preset === p.key} onChange={() => setPreset(p.key)} className="size-4 accent-primary" />
                  <span className="font-medium">{p.label}</span>
                </span>
                <span className="pl-7 text-sm text-muted-foreground">{p.description}</span>
              </label>
            ))}
          </fieldset>
          <div className="flex flex-wrap gap-3">
            <Button onClick={choosePreset} disabled={pending}>
              {pending ? "Saving…" : "Continue"}
            </Button>
            <Button variant="ghost" onClick={next} disabled={pending}>
              Keep what I have
            </Button>
          </div>
        </div>
      )}

      {step === "capture" && (
        <form
          className="grid gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            saveCapture()
          }}
        >
          <h1 id="welcome-title" className="font-heading text-2xl font-semibold tracking-tight">
            Try capturing something
          </h1>
          <p className="text-muted-foreground">
            Anything on your mind goes into the inbox first, so it doesn&apos;t pull you away from what you&apos;re doing. Sort it later.
          </p>
          <label className="grid gap-2 text-sm font-medium" htmlFor="welcome-capture">
            Something to remember
            <Input id="welcome-capture" value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. call the dentist" autoComplete="off" />
          </label>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={pending}>
              {text.trim() ? "Save and continue" : "Continue"}
            </Button>
            <Button variant="ghost" onClick={next} disabled={pending}>
              Skip
            </Button>
          </div>
        </form>
      )}

      {step === "done" && (
        <div className="grid gap-5">
          <h1 id="welcome-title" className="font-heading text-2xl font-semibold tracking-tight">
            You&apos;re set
          </h1>
          <ul className="grid list-disc gap-2 pl-5 text-muted-foreground">
            <li>
              <span className="text-foreground">Today</span> brings your schedule, tasks, habits and the Guide together. Customize rearranges it.
            </li>
            <li>
              <span className="text-foreground">Settings</span> changes features, themes and your day&apos;s hours.
            </li>
            <li>
              <span className="text-foreground">Notifications</span> are off until you turn them on in Settings › Notifications.
            </li>
          </ul>
          <div className="flex flex-wrap gap-3">
            <Button onClick={finish} disabled={pending}>
              {pending ? "Opening…" : "Open Today"}
            </Button>
          </div>
        </div>
      )}

      {step !== "done" && (
        <button
          type="button"
          className="justify-self-start text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
          onClick={finish}
          disabled={pending}
        >
          Skip the welcome
        </button>
      )}
    </section>
  )
}
