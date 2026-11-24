"use client"

import { useEffect, useEffectEvent, useRef, useState } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { Volume2, VolumeX, X } from "lucide-react"
import { CelebrateWhen } from "@/components/celebration"
import { Button } from "@/components/ui/button"
import { useWakeLock } from "@/hooks/use-wake-lock"
import { AmbientSound } from "@/lib/ambient-sound"
import { cn } from "@/lib/utils"

type Photo = { url: string; alt: string; color: string; credit: string; profile: string }

/** Breathe in for 4 seconds, out for 6: six breaths a minute (Laborde et al. 2022). */
const IN_MS = 4000
const OUT_MS = 6000
const CYCLE_MS = IN_MS + OUT_MS
const LENGTHS = [1, 3, 5] as const

const ease = (x: number) => 0.5 - Math.cos(Math.PI * x) / 2

function reducedMotion() {
  return document.documentElement.dataset.motion === "reduce" || matchMedia("(prefers-reduced-motion: reduce)").matches
}

/**
 * A restful break: a nature view and paced breathing. One minute is enough to
 * feel a difference; three or five if you have them.
 */
export function BreathingBreak({ photo, backHref, soundOn }: { photo: Photo | null; backHref: string; soundOn: boolean }) {
  const [minutes, setMinutes] = useState<(typeof LENGTHS)[number]>(1)
  const [status, setStatus] = useState<"ready" | "breathing" | "done">("ready")
  const [startedAt, setStartedAt] = useState(0)
  const [now, setNow] = useState(0)
  const [sound, setSound] = useState(true)
  const [still, setStill] = useState(false)
  const audio = useRef<AmbientSound | null>(null)
  const router = useRouter()
  useWakeLock(status === "breathing")

  const elapsed = Math.max(0, now - startedAt)
  const total = minutes * 60_000
  const t = elapsed % CYCLE_MS
  const inhaling = t < IN_MS
  const scale = still ? 1 : inhaling ? 0.62 + 0.38 * ease(t / IN_MS) : 1 - 0.38 * ease((t - IN_MS) / OUT_MS)
  const left = Math.max(0, total - elapsed)
  // Whole seconds first, so 59.5s left reads 1:00, not 0:00.
  const secondsLeft = Math.ceil(left / 1000)

  const onTick = useEffectEvent((at: number) => {
    setNow(at)
    if (at - startedAt >= total) {
      setStatus("done")
      audio.current?.stop()
      audio.current?.chime()
    }
  })
  useEffect(() => {
    if (status !== "breathing") return
    const timer = setInterval(() => onTick(Date.now()), 50)
    return () => clearInterval(timer)
  }, [status])

  useEffect(() => () => audio.current?.close(), [])

  function begin() {
    setStill(reducedMotion())
    if (soundOn) {
      audio.current ??= new AmbientSound()
      audio.current.unlock()
      if (sound) audio.current.play("wind")
    }
    const at = Date.now()
    setStartedAt(at)
    setNow(at)
    setStatus("breathing")
  }

  function toggleSound() {
    const next = !sound
    setSound(next)
    if (status !== "breathing" || !audio.current) return
    if (next) audio.current.play("wind")
    else audio.current.stop()
  }

  // Escape leaves the break.
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.key === "Escape") router.push(backHref)
  })
  useEffect(() => {
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const light = photo !== null
  return (
    <div role="dialog" aria-modal="true" aria-label="Restful break" className="fixed inset-0 z-[60] flex flex-col overflow-hidden bg-background">
      {photo && (
        <>
          <Image src={photo.url} alt={photo.alt} fill priority unoptimized sizes="100vw" className="-z-10 object-cover" style={{ backgroundColor: photo.color }} />
          <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-black/45 via-black/25 to-black/60" />
        </>
      )}
      <CelebrateWhen done={status === "done"} message="A minute well spent. Welcome back." />

      <div className={cn("flex items-center justify-end gap-1 px-4 pt-[max(1rem,env(safe-area-inset-top))]", light && "text-white")}>
        {soundOn && (
          <Button variant="ghost" size="icon" className="size-11 hover:bg-white/15" aria-pressed={sound} aria-label="Wind sound" onClick={toggleSound}>
            {sound ? <Volume2 /> : <VolumeX />}
          </Button>
        )}
        <Button variant="ghost" size="icon" className="size-11 hover:bg-white/15" aria-label="End the break" onClick={() => router.push(backHref)}>
          <X />
        </Button>
      </div>

      <div className={cn("flex flex-1 flex-col items-center justify-center gap-8 px-6 text-center", light && "text-white")}>
        {status === "ready" && (
          <>
            <div className="grid gap-2">
              <h1 className="font-heading text-3xl font-semibold drop-shadow">A restful break</h1>
              <p className={cn("max-w-sm text-sm", light ? "text-white/85" : "text-muted-foreground")}>Breathe slowly with the circle: in for four, out for six. Let your eyes rest on something far away.</p>
            </div>
            <div className="flex gap-2" role="group" aria-label="How long">
              {LENGTHS.map((m) => (
                <Button key={m} variant={minutes === m ? "default" : "outline"} aria-pressed={minutes === m} className={cn("h-11 min-w-16", light && minutes !== m && "border-white/40 bg-white/10 text-white hover:bg-white/20")} onClick={() => setMinutes(m)}>
                  {m} min
                </Button>
              ))}
            </div>
            <Button size="lg" className="h-14 rounded-2xl px-10 text-base" onClick={begin} autoFocus>
              Begin
            </Button>
          </>
        )}

        {status === "breathing" && (
          <>
            <div className="relative flex size-64 items-center justify-center">
              <div
                aria-hidden
                className={cn("absolute inset-0 rounded-full", light ? "bg-white/25 ring-1 ring-white/50 backdrop-blur-sm" : "bg-primary/20 ring-1 ring-primary/40")}
                style={{ transform: `scale(${scale})` }}
              />
              <p aria-live="polite" className="relative font-heading text-2xl font-semibold drop-shadow">
                {inhaling ? "Breathe in" : "Breathe out"}
              </p>
            </div>
            <p className={cn("text-sm tabular-nums", light ? "text-white/85" : "text-muted-foreground")}>
              {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")} left
            </p>
          </>
        )}

        {status === "done" && (
          <>
            <h1 className="font-heading text-3xl font-semibold drop-shadow">Welcome back</h1>
            <p className={cn("max-w-sm text-sm", light ? "text-white/85" : "text-muted-foreground")}>
              {minutes} {minutes === 1 ? "minute" : "minutes"} of slow breathing. Take that calm into the next thing.
            </p>
            <Button size="lg" className="h-12 rounded-2xl px-8" onClick={() => router.push(backHref)} autoFocus>
              Done
            </Button>
          </>
        )}
      </div>

      {photo && (
        <p className="px-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-center text-xs text-white/75">
          <a href={`${photo.profile}?utm_source=timetracker&utm_medium=referral`} target="_blank" rel="noreferrer" className="underline-offset-2 hover:underline">
            Photo: {photo.credit} / Unsplash
          </a>
        </p>
      )}
    </div>
  )
}
