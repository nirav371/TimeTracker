"use client"

import { useEffect, useRef, useState } from "react"
import { Sparkles } from "lucide-react"

// A brief, quiet celebration when something worth marking is finished (your
// Top 3, the day's habits). Small on purpose: the reward is in the doing
// (Woolley & Fishbach 2017), not in confetti. Switch it off in Settings ›
// Features; it follows Reduce motion.

const EVENT = "tt:celebrate"

export function celebrate(message: string) {
  window.dispatchEvent(new CustomEvent<string>(EVENT, { detail: message }))
}

/** Celebrates once when `done` turns true while you're here, never when a page simply loads already done. */
export function CelebrateWhen({ done, message }: { done: boolean; message: string }) {
  const before = useRef(done)
  useEffect(() => {
    if (done && !before.current) celebrate(message)
    before.current = done
  }, [done, message])
  return null
}

function reducedMotion() {
  return document.documentElement.dataset.motion === "reduce" || matchMedia("(prefers-reduced-motion: reduce)").matches
}

/** Mounted once in the shell. Shows the moment and says it for screen readers. */
export function CelebrationLayer({ enabled }: { enabled: boolean }) {
  const [shown, setShown] = useState<{ id: number; message: string } | null>(null)

  useEffect(() => {
    if (!enabled) return
    let last = { message: "", at: 0 }
    function onCelebrate(e: Event) {
      const message = (e as CustomEvent<string>).detail
      // The same moment can be noticed in two places at once (a widget and the rail).
      if (message === last.message && Date.now() - last.at < 4000) return
      last = { message, at: Date.now() }
      setShown({ id: last.at, message })
    }
    window.addEventListener(EVENT, onCelebrate)
    return () => window.removeEventListener(EVENT, onCelebrate)
  }, [enabled])

  useEffect(() => {
    if (!shown) return
    const timer = setTimeout(() => setShown(null), 2800)
    return () => clearTimeout(timer)
  }, [shown])

  return (
    <>
      <p className="sr-only" aria-live="polite">
        {shown?.message ?? ""}
      </p>
      {shown && <Moment key={shown.id} message={shown.message} />}
    </>
  )
}

const DOTS = 12

function Moment({ message }: { message: string }) {
  const card = useRef<HTMLDivElement>(null)
  const dots = useRef<(HTMLSpanElement | null)[]>([])

  useEffect(() => {
    if (reducedMotion()) return
    card.current?.animate(
      [
        { opacity: 0, transform: "translateY(-6px) scale(0.96)" },
        { opacity: 1, transform: "none", offset: 0.12 },
        { opacity: 1, transform: "none", offset: 0.85 },
        { opacity: 0, transform: "translateY(-4px)" },
      ],
      { duration: 2800, easing: "ease-out", fill: "forwards" },
    )
    dots.current.forEach((dot, i) => {
      const angle = (i / DOTS) * Math.PI * 2
      const r = 46 + (i % 3) * 14
      dot?.animate(
        [
          { opacity: 0.9, transform: "translate(-50%, -50%) scale(1)" },
          { opacity: 0, transform: `translate(calc(-50% + ${Math.cos(angle) * r}px), calc(-50% + ${Math.sin(angle) * r}px)) scale(0.4)` },
        ],
        { duration: 900, delay: 60 + (i % 4) * 30, easing: "cubic-bezier(.2,.7,.3,1)", fill: "forwards" },
      )
    })
  }, [])

  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-20 z-50 flex justify-center px-4">
      <div ref={card} className="relative flex items-center gap-2.5 rounded-2xl bg-popover px-4 py-3 text-sm font-medium text-popover-foreground shadow-xl ring-1 ring-primary/30">
        <Sparkles className="size-4 text-primary" />
        {message}
        {Array.from({ length: DOTS }, (_, i) => (
          <span
            key={i}
            ref={(el) => {
              dots.current[i] = el
            }}
            className="absolute top-1/2 left-1/2 size-1.5 rounded-full opacity-0"
            style={{ backgroundColor: i % 2 ? "var(--primary)" : "var(--chart-2, var(--primary))" }}
          />
        ))}
      </div>
    </div>
  )
}
