"use client"

import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react"
import { useRouter } from "next/navigation"
import { Check, ChevronLeft, Pause, Play, SkipForward, Sparkles, Volume2, VolumeX, X } from "lucide-react"
import { CelebrateWhen } from "@/components/celebration"
import { useHaptics, useLayout } from "@/components/layout/layout-context"
import { Button } from "@/components/ui/button"
import { useAction } from "@/hooks/use-action"
import { useWakeLock } from "@/hooks/use-wake-lock"
import { AMBIENT_ORDER, AmbientSound, speak, stopSpeaking } from "@/lib/ambient-sound"
import { back, begin, finishStep, formatCountdown, initialPlayer, pause, remainingMs, resume, skip, summary, tick, type PlayerState, type PlayerStep } from "@/lib/routine-player"
import { formatDuration } from "@/lib/time"
import { cn } from "@/lib/utils"
import { setHabitCount } from "@/features/habits/actions"
import { logRoutineRun } from "../actions"

type Props = {
  routine: { id: string; name: string }
  steps: (PlayerStep & { habitName: string | null; habitTarget: number })[]
  today: string
  /** Where Close goes back to. */
  backHref: string
  /** Sound and voice switched on in Settings › Features. */
  soundOn: boolean
}

// Sound and voice choices, remembered per device.
const PREFS_KEY = "tt.player.v1"
const PREFS_EVENT = "tt:player-prefs"
type PlayerPrefs = { sound: boolean; voice: boolean }

function readPrefsRaw(): string {
  try {
    return localStorage.getItem(PREFS_KEY) ?? ""
  } catch {
    return ""
  }
}

function subscribePrefs(onChange: () => void) {
  window.addEventListener(PREFS_EVENT, onChange)
  window.addEventListener("storage", onChange)
  return () => {
    window.removeEventListener(PREFS_EVENT, onChange)
    window.removeEventListener("storage", onChange)
  }
}

function parsePrefs(raw: string): PlayerPrefs {
  try {
    const p = raw ? JSON.parse(raw) : {}
    return { sound: p.sound !== false, voice: p.voice !== false }
  } catch {
    return { sound: true, voice: true }
  }
}

function writePrefs(prefs: PlayerPrefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
  } catch {
    // Private mode: the choice lasts until the page closes.
  }
  window.dispatchEvent(new Event(PREFS_EVENT))
}

/**
 * Plays a routine full screen, one step at a time: a countdown per step, a
 * soft chime and (optionally) a nature sound and the step read aloud. Steps
 * linked to a habit tick it off. Space pauses, Enter marks a step done, the
 * arrows skip or go back, Escape stops.
 */
export function RoutinePlayer({ routine, steps, today, backHref, soundOn }: Props) {
  const [state, setState] = useState<PlayerState>(() => initialPlayer(steps))
  const [now, setNow] = useState(0)
  const prefs = parsePrefs(useSyncExternalStore(subscribePrefs, readPrefsRaw, () => ""))
  const sound = useRef<AmbientSound | null>(null)
  const logged = useRef(false)
  const router = useRouter()
  const { run } = useAction()
  const buzz = useHaptics()
  const phone = useLayout() === "phone"


  const audible = soundOn && prefs.sound
  const voiced = soundOn && prefs.voice

  useWakeLock(state.status === "running")


  /** What happens when a step starts: its sound, and its name read aloud. */
  function announce(s: PlayerState) {
    if (s.status === "finished") {
      sound.current?.stop()
      return
    }
    const step = steps[s.index]
    if (audible) sound.current?.play(AMBIENT_ORDER[s.index % AMBIENT_ORDER.length])
    if (voiced) speak(`${step.title}. ${formatDuration(Math.round(step.seconds / 60))}.`)
  }

  /** Records the run once: finished, or stopped after doing something. */
  function save(s: PlayerState, completed: boolean) {
    if (logged.current || s.startedAt === null) return
    const sum = summary(s)
    if (!completed && sum.done === 0 && Date.now() - s.startedAt < 60_000) return
    logged.current = true
    const endedAt = s.finishedAt ?? Date.now()
    run(() =>
      logRoutineRun({
        routineId: routine.id,
        startedAt: new Date(s.startedAt!).toISOString(),
        endedAt: new Date(endedAt).toISOString(),
        stepsDone: sum.done,
        stepsSkipped: sum.skipped,
        completed,
      }),
    )
  }

  /** Applies a transition from the current state, then its side effects. */
  function go(next: PlayerState, completedIndex: number | null = null) {
    const before = state
    setState(next)
    // A finished step ticks its habit off.
    const done = completedIndex !== null ? steps[completedIndex] : null
    if (done?.habitId) run(() => setHabitCount(done.habitId!, today, done.habitTarget))
    const newStep = next.index !== before.index || before.status === "ready" || (next.status === "finished" && before.status !== "finished")
    if (newStep && next.status !== "paused") {
      if (before.status !== "ready") sound.current?.chime()
      announce(next)
    }
    if (next.status === "finished" && before.status !== "finished") {
      buzz([12, 50, 20])
      save(next, true)
    }
  }

  // Tick while running; when a step's time is up, move on.
  const onTick = useEffectEvent((t: number) => {
    setNow(t)
    const result = tick(state, steps, t)
    if (result.completed !== null) go(result.state, result.completed)
  })
  useEffect(() => {
    if (state.status !== "running") return
    const timer = setInterval(() => onTick(Date.now()), 250)
    return () => clearInterval(timer)
  }, [state.status])

  // Stop sound and speech when leaving.
  useEffect(
    () => () => {
      stopSpeaking()
      sound.current?.close()
    },
    [],
  )

  function start() {
    sound.current ??= new AmbientSound()
    sound.current.unlock()
    const t = Date.now()
    setNow(t)
    go(begin(state, steps, t))
  }

  function done() {
    const index = state.index
    go(finishStep(state, steps, Date.now()), index)
  }

  function toggle() {
    const t = Date.now()
    if (state.status === "running") {
      sound.current?.stop()
      stopSpeaking()
      setState(pause(state, t))
    } else if (state.status === "paused") {
      const next = resume(state, t)
      setState(next)
      if (audible) sound.current?.play(AMBIENT_ORDER[next.index % AMBIENT_ORDER.length])
    }
  }

  function close() {
    const s = state
    if ((s.status === "running" || s.status === "paused") && summary(s).done + s.index > 0 && !confirm("Stop the routine here? What you've done so far is kept.")) return
    if (s.status === "running" || s.status === "paused") save(s, false)
    router.push(backHref)
  }

  function setPref(patch: Partial<PlayerPrefs>) {
    writePrefs({ ...prefs, ...patch })
    if (patch.sound === false) sound.current?.stop()
    if (patch.sound === true && state.status === "running") sound.current?.play(AMBIENT_ORDER[state.index % AMBIENT_ORDER.length])
    if (patch.voice === false) stopSpeaking()
  }

  // Keyboard: a focused button keeps Space and Enter for itself.
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    const onButton = (e.target as HTMLElement | null)?.closest("button")
    if (e.key === "Escape") {
      e.preventDefault()
      close()
    } else if (e.key === " " && !onButton) {
      e.preventDefault()
      if (state.status === "ready") start()
      else toggle()
    } else if (e.key === "Enter" && !onButton) {
      e.preventDefault()
      if (state.status === "ready") start()
      else done()
    } else if (e.key === "ArrowRight") {
      e.preventDefault()
      go(skip(state, steps, Date.now()))
    } else if (e.key === "ArrowLeft") {
      e.preventDefault()
      go(back(state, steps, Date.now()))
    }
  })
  useEffect(() => {
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const step = steps[state.index]
  const next = steps[state.index + 1]
  const left = remainingMs(state, now)
  const fraction = step ? 1 - left / (step.seconds * 1000) : 1
  const totalMinutes = Math.round(steps.reduce((s, x) => s + x.seconds, 0) / 60)
  const result = summary(state)
  const R = 88
  const C = 2 * Math.PI * R

  return (
    <div role="dialog" aria-modal="true" aria-label={`Playing ${routine.name}`} className="fixed inset-0 z-[60] flex flex-col bg-background/92 backdrop-blur-xl">
      <CelebrateWhen done={state.status === "finished"} message={`${routine.name} done. Nicely kept.`} />
      {/* Top bar */}
      <div className="flex items-center gap-2 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-2">
        <div className="min-w-0 flex-1">
          <p className="truncate font-heading text-base font-semibold">{routine.name}</p>
          <p className="text-xs text-muted-foreground">{state.status === "ready" ? `${steps.length} steps · ${formatDuration(totalMinutes)}` : state.status === "finished" ? "Finished" : `Step ${state.index + 1} of ${steps.length}`}</p>
        </div>
        {soundOn && (
          <>
            <Button variant="ghost" size="icon" className={cn(phone && "size-11")} aria-pressed={prefs.sound} aria-label="Nature sound" title="Nature sound" onClick={() => setPref({ sound: !prefs.sound })}>
              {prefs.sound ? <Volume2 /> : <VolumeX />}
            </Button>
            <Button variant="ghost" size="icon" className={cn("text-xs font-semibold", phone && "size-11")} aria-pressed={prefs.voice} aria-label="Read steps aloud" title="Read steps aloud" onClick={() => setPref({ voice: !prefs.voice })}>
              <span aria-hidden className={cn(!prefs.voice && "line-through opacity-60")}>Aa</span>
            </Button>
          </>
        )}
        <Button variant="ghost" size="icon" className={cn(phone && "size-11")} aria-label="Stop and close" onClick={close}>
          <X />
        </Button>
      </div>

      {/* Steps as dots */}
      <ol aria-label="Steps" className="flex justify-center gap-1.5 px-4">
        {steps.map((s, i) => (
          <li
            key={s.id}
            aria-label={`${s.title}: ${state.results[i] ?? (i === state.index && state.status !== "ready" && state.status !== "finished" ? "now" : "to do")}`}
            className={cn(
              "h-1.5 rounded-full transition-all motion-reduce:transition-none",
              i === state.index && state.status !== "finished" ? "w-6 bg-primary" : "w-1.5",
              state.results[i] === "done" && "bg-primary/60",
              state.results[i] === "skipped" && "bg-muted-foreground/40",
              state.results[i] === null && i !== state.index && "bg-muted",
            )}
          />
        ))}
      </ol>

      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
        {state.status === "ready" && (
          <>
            <ol className="grid w-full max-w-sm gap-1.5 text-left">
              {steps.map((s, i) => (
                <li key={s.id} className="flex items-center gap-3 rounded-lg bg-card/70 px-3 py-2 text-sm ring-1 ring-foreground/8">
                  <span className="w-5 text-center text-muted-foreground tabular-nums">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate">{s.title}</span>
                  {s.habitName && <span className="text-xs text-primary">✓ {s.habitName}</span>}
                  <span className="text-muted-foreground tabular-nums">{formatDuration(Math.round(s.seconds / 60))}</span>
                </li>
              ))}
            </ol>
            <Button size="lg" className={cn("h-14 rounded-2xl px-10 text-base", phone && "w-full max-w-sm")} onClick={start} autoFocus>
              <Play className="fill-current" />
              Begin
            </Button>
            {!phone && <p className="text-xs text-muted-foreground">Space to pause · Enter when a step is done · → to skip · ← to go back · Esc to stop</p>}
          </>
        )}

        {(state.status === "running" || state.status === "paused") && step && (
          <>
            <div className="relative size-56">
              <svg viewBox="0 0 200 200" className="size-full -rotate-90" aria-hidden>
                <circle cx="100" cy="100" r={R} fill="none" stroke="currentColor" strokeWidth="6" className="text-muted" />
                <circle cx="100" cy="100" r={R} fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" className="text-primary" strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(1, Math.max(0, fraction)))} />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span role="timer" aria-label="Time left on this step" className="font-heading text-5xl font-semibold tabular-nums">
                  {formatCountdown(left)}
                </span>
                {state.status === "paused" && <span className="mt-1 text-xs font-medium tracking-wider text-muted-foreground uppercase">Paused</span>}
              </div>
            </div>
            <div className="grid gap-1.5" aria-live="polite">
              <h1 className="font-heading text-3xl font-semibold">{step.title}</h1>
              {step.habitName && <p className="text-sm text-primary">Ticks off {step.habitName}</p>}
              <p className="text-sm text-muted-foreground">{next ? `Next: ${next.title} · ${formatDuration(Math.round(next.seconds / 60))}` : "Last step"}</p>
            </div>
          </>
        )}

        {state.status === "finished" && (
          <div className="grid justify-items-center gap-3">
            <span className="flex size-16 items-center justify-center rounded-full bg-primary/15 text-primary">
              <Sparkles className="size-7" />
            </span>
            <h1 className="font-heading text-3xl font-semibold">{routine.name} done</h1>
            <p className="text-sm text-muted-foreground">
              {result.done} of {steps.length} steps{result.skipped ? `, ${result.skipped} skipped` : ""} · {formatDuration(Math.max(1, Math.round(((state.finishedAt ?? 0) - (state.startedAt ?? 0)) / 60_000)))}
            </p>
            <Button size="lg" className="mt-2 h-12 rounded-2xl px-8" onClick={() => router.push(backHref)} autoFocus>
              Done
            </Button>
          </div>
        )}
      </div>

      {/* Controls, in thumb reach */}
      {(state.status === "running" || state.status === "paused") && (
        <div className="flex items-center justify-center gap-3 px-6 pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <Button variant="ghost" size="icon" className="size-12 rounded-full" aria-label="Previous step" disabled={state.index === 0} onClick={() => go(back(state, steps, Date.now()))}>
            <ChevronLeft className="size-5" />
          </Button>
          <Button variant="outline" size="icon" className="size-14 rounded-full" aria-label={state.status === "running" ? "Pause" : "Resume"} onClick={toggle}>
            {state.status === "running" ? <Pause className="size-6" /> : <Play className="size-6 fill-current" />}
          </Button>
          <Button size="icon" className="size-16 rounded-full shadow-lg" aria-label="Step done" onClick={done}>
            <Check className="size-7" strokeWidth={3} />
          </Button>
          <Button variant="ghost" size="icon" className="size-12 rounded-full" aria-label="Skip step" onClick={() => go(skip(state, steps, Date.now()))}>
            <SkipForward className="size-5" />
          </Button>
        </div>
      )}
    </div>
  )
}
