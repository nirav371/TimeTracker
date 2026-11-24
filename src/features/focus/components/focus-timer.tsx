"use client"

import Link from "next/link"
import { useWakeLock } from "@/hooks/use-wake-lock"
import { useEffect, useState } from "react"
import { Pause, Play, RotateCcw, SkipForward, Square, Wind } from "lucide-react"
import { useHaptics } from "@/components/layout/layout-context"
import { CategorySelect, Field } from "@/components/shared"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { useAction } from "@/hooks/use-action"
import { cn } from "@/lib/utils"
import type { Category, Task } from "@/lib/types"
import { rateFocusSession, saveFocusSession } from "../actions"
import {
  durationMs,
  finish,
  formatCountdown,
  initialTimer,
  LONG_BREAK_EVERY,
  pause,
  remaining,
  start,
  switchMode,
  type Durations,
  type Mode,
  type TimerState,
} from "../timer"

const STORAGE_KEY = "tt.focus.v1"
const MODES: { value: Mode; label: string }[] = [
  { value: "focus", label: "Focus" },
  { value: "short", label: "Short break" },
  { value: "long", label: "Long break" },
]

function load(): TimerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? { ...initialTimer, ...(JSON.parse(raw) as Partial<TimerState>) } : initialTimer
  } catch {
    return initialTimer
  }
}

function persist(s: TimerState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s))
  } catch {
    // Private mode or storage full: the timer still works, it just won't survive a reload.
  }
}

function chime() {
  try {
    const ctx = new AudioContext()
    ;[0, 0.25, 0.5].forEach((offset, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.frequency.value = [660, 880, 990][i]
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + offset)
      gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + offset + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + offset + 0.35)
      osc.connect(gain).connect(ctx.destination)
      osc.start(ctx.currentTime + offset)
      osc.stop(ctx.currentTime + offset + 0.4)
    })
    setTimeout(() => ctx.close(), 1500)
  } catch {
    // Audio is a nicety; ignore browsers that block it.
  }
}

function notify(title: string, body: string) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return
  try {
    new Notification(title, { body, tag: "tt-focus" })
  } catch {
    // Some mobile browsers only allow notifications from a service worker.
  }
}


type Props = {
  durations: Durations
  tasks: Task[]
  categories: Category[]
  /** Restful breaks on: offer a breathing break between sessions. */
  breaksOn?: boolean
}

const QUALITY = [
  { value: 1, label: "Scattered" },
  { value: 2, label: "Okay" },
  { value: 3, label: "Deep" },
] as const

export default function FocusTimer({ durations, tasks, categories, breaksOn = false }: Props) {
  const [timer, setTimer] = useState<TimerState>(load)
  // The session just saved, waiting for "how focused was it?" (feeds your best hours).
  const [toRate, setToRate] = useState<{ id: string; rated: boolean } | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const { run } = useAction()
  const buzz = useHaptics()
  useWakeLock(timer.status === "running")

  useEffect(() => persist(timer), [timer])

  // Tick while running; finishing happens here so it also fires after a reload.
  useEffect(() => {
    if (timer.status !== "running" || !timer.endsAt) return
    const endsAt = timer.endsAt
    const tick = () => {
      const t = Date.now()
      setNow(t)
      if (t >= endsAt) {
        clearInterval(id)
        complete(timer, t, true)
      }
    }
    const id = setInterval(tick, 250)
    return () => clearInterval(id)
    // `complete` only reads its arguments and stable setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timer])

  const left = remaining(timer, durations, now)
  const total = timer.status === "idle" ? durationMs(timer.mode, durations) : Math.max(left, durationMs(timer.mode, durations))
  const progress = total ? 1 - left / total : 0

  useEffect(() => {
    const label = MODES.find((m) => m.value === timer.mode)?.label ?? "Focus"
    document.title = timer.status === "idle" ? "Focus · TimeTracker" : `${formatCountdown(left)} · ${label}`
  }, [left, timer.mode, timer.status])
  useEffect(() => () => void (document.title = "TimeTracker"), [])

  function complete(state: TimerState, at: number, completed: boolean) {
    const { next, session } = finish(state, durations, at, completed)
    setTimer(next)
    if (session) {
      let saved: string | null = null
      run(async () => {
        const result = await saveFocusSession({
          ...session,
          startedAt: session.startedAt.toISOString(),
          endedAt: session.endedAt.toISOString(),
          taskId: state.taskId,
          categoryId: state.categoryId,
          kind: "focus",
        })
        if (result.ok) saved = result.data as string
        return result
      }, completed ? "Focus session saved" : "Partial session saved").then((ok) => {
        if (ok && saved) setToRate({ id: saved, rated: false })
      })
    }
    if (completed) {
      chime()
      buzz([30, 80, 30, 80, 60])
      notify(state.mode === "focus" ? "Focus session done" : "Break over", state.mode === "focus" ? "Time for a break." : "Ready for the next focus session?")
    }
  }

  function rate(quality: 1 | 2 | 3) {
    if (!toRate) return
    setToRate({ ...toRate, rated: true })
    run(() => rateFocusSession(toRate.id, quality))
  }

  function onStart() {
    setToRate(null)
    if (typeof Notification !== "undefined" && Notification.permission === "default") void Notification.requestPermission()
    const t = Date.now()
    setNow(t)
    setTimer((s) => start(s, durations, t))
  }

  const running = timer.status === "running"
  const R = 88
  const C = 2 * Math.PI * R
  const linkedTask = tasks.find((t) => t.id === timer.taskId)

  return (
    <div className="grid gap-6">
      {toRate && (
        <div className="mx-auto grid w-full max-w-sm gap-2 rounded-xl bg-primary/8 p-3 text-center ring-1 ring-primary/20" aria-live="polite">
          {toRate.rated ? (
            <p className="text-sm">Thanks. That goes into your best hours.</p>
          ) : (
            <>
              <p className="text-sm font-medium">How focused was it?</p>
              <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="How focused was it?">
                {QUALITY.map((q) => (
                  <Button key={q.value} variant="outline" className="h-11" onClick={() => rate(q.value)}>
                    {q.label}
                  </Button>
                ))}
              </div>
            </>
          )}
          {breaksOn && (
            <Button variant="ghost" size="sm" className="justify-self-center" nativeButton={false} render={<Link href="/break?from=/focus" />}>
              <Wind />
              Take a breathing break
            </Button>
          )}
        </div>
      )}
      <div className="mx-auto grid w-full max-w-sm grid-cols-3 gap-1 rounded-lg bg-muted p-1" role="radiogroup" aria-label="Timer mode">
        {MODES.map((m) => (
          <button
            key={m.value}
            type="button"
            role="radio"
            aria-checked={timer.mode === m.value}
            disabled={timer.status !== "idle"}
            onClick={() => setTimer((s) => switchMode(s, m.value))}
            className={cn(
              "rounded-md px-2 py-1.5 text-xs font-medium text-muted-foreground transition-colors disabled:cursor-not-allowed",
              timer.mode === m.value && "bg-background text-foreground shadow-sm",
            )}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="relative mx-auto size-64">
        <svg viewBox="0 0 200 200" className="size-full -rotate-90" aria-hidden>
          <circle cx="100" cy="100" r={R} fill="none" strokeWidth="8" className="stroke-muted" />
          <circle
            cx="100"
            cy="100"
            r={R}
            fill="none"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - progress)}
            className={cn("transition-[stroke-dashoffset] duration-300", timer.mode === "focus" ? "stroke-primary" : "stroke-emerald-500")}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-heading text-5xl font-semibold tabular-nums" role="timer" aria-live="off">
            {formatCountdown(left)}
          </span>
          <span className="mt-1 text-xs text-muted-foreground">
            {timer.mode === "focus"
              ? `Session ${(timer.cycle % LONG_BREAK_EVERY) + 1} of ${LONG_BREAK_EVERY}`
              : timer.status === "paused"
                ? "Paused"
                : "Break"}
          </span>
          {linkedTask && <span className="mt-1 max-w-48 truncate text-xs font-medium">{linkedTask.title}</span>}
        </div>
      </div>

      <div className="flex items-center justify-center gap-2">
        {running ? (
          <Button size="lg" className="h-11 w-32" onClick={() => setTimer((s) => pause(s, Date.now()))}>
            <Pause />
            Pause
          </Button>
        ) : (
          <Button size="lg" className="h-11 w-32" onClick={onStart}>
            <Play />
            {timer.status === "paused" ? "Resume" : "Start"}
          </Button>
        )}
        {timer.status !== "idle" && timer.mode === "focus" && (
          <Button variant="outline" size="lg" className="h-11" onClick={() => complete(timer, Date.now(), false)} title="Save the time so far and take a break">
            <Square />
            Finish early
          </Button>
        )}
        {timer.mode !== "focus" && (
          <Button variant="outline" size="lg" className="h-11" onClick={() => setTimer((s) => switchMode(s, "focus", s.mode === "long" ? 0 : s.cycle))}>
            <SkipForward />
            Skip break
          </Button>
        )}
        {timer.status !== "idle" && (
          <Button variant="ghost" size="icon-lg" className="size-11" aria-label="Reset without saving" onClick={() => setTimer((s) => switchMode(s, s.mode))}>
            <RotateCcw />
          </Button>
        )}
      </div>

      <div className="mx-auto grid w-full max-w-md grid-cols-2 gap-3">
        <Field label="Working on" htmlFor="focus-task">
          <NativeSelect
            id="focus-task"
            className="w-full"
            value={timer.taskId ?? ""}
            onChange={(e) => {
              const task = tasks.find((t) => t.id === e.target.value)
              setTimer((s) => ({ ...s, taskId: task?.id ?? null, categoryId: task?.categoryId ?? s.categoryId }))
            }}
          >
            <NativeSelectOption value="">No task</NativeSelectOption>
            {tasks.map((t) => (
              <NativeSelectOption key={t.id} value={t.id}>
                {t.title}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Category" htmlFor="focus-cat">
          <CategorySelect id="focus-cat" categories={categories} value={timer.categoryId} onChange={(categoryId) => setTimer((s) => ({ ...s, categoryId }))} />
        </Field>
      </div>
    </div>
  )
}
