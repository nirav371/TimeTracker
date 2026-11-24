"use client"

import { CelebrateWhen } from "@/components/celebration"
import { useEffect, useState, useSyncExternalStore } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { PanelRightClose, PanelRightOpen, Plus, Timer } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAction } from "@/hooks/use-action"
import { useNow } from "@/hooks/use-now"
import { formatClock, minutesOfDay } from "@/lib/time"
import { HabitCheck } from "@/features/habits/components/habit-check"
import { NowNext } from "@/features/today/components/now-next"
import type { RailData } from "@/features/today/rail"
import { createTask } from "@/features/tasks/actions"
import { createCapture } from "@/features/captures/actions"
import { formatCountdown, initialTimer, remaining, type TimerState } from "@/features/focus/timer"

// The Now rail sits beside every desktop page (wide screens): the time, what
// you planned for now and next, a running focus session, today's habits and
// a quick capture box, so you never have to leave what you're doing to check.
// Collapse it with its button or the [ key; the choice is remembered on this
// device.

const COLLAPSED_KEY = "tt.rail.collapsed"
const FOCUS_KEY = "tt.focus.v1"
const RAIL_EVENT = "tt:rail"

function readCollapsed() {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === "1"
  } catch {
    return false
  }
}

function subscribeCollapsed(onChange: () => void) {
  window.addEventListener(RAIL_EVENT, onChange)
  window.addEventListener("storage", onChange)
  return () => {
    window.removeEventListener(RAIL_EVENT, onChange)
    window.removeEventListener("storage", onChange)
  }
}

/** Show or hide the rail from anywhere (the [ shortcut uses this). */
export function toggleRail() {
  try {
    localStorage.setItem(COLLAPSED_KEY, readCollapsed() ? "0" : "1")
  } catch {
    // Storage blocked: the toggle just won't be remembered.
  }
  window.dispatchEvent(new Event(RAIL_EVENT))
}

function readTimer(): TimerState {
  try {
    const raw = localStorage.getItem(FOCUS_KEY)
    return raw ? { ...initialTimer, ...(JSON.parse(raw) as Partial<TimerState>) } : initialTimer
  } catch {
    return initialTimer
  }
}

/** The focus timer's state and the time it was read, refreshed every second while the rail is open. */
function useTimer(): { timer: TimerState; at: number } | null {
  const [timer, setTimer] = useState<{ timer: TimerState; at: number } | null>(null)
  useEffect(() => {
    const tick = () => setTimer({ timer: readTimer(), at: Date.now() })
    tick()
    const id = setInterval(tick, 1000)
    window.addEventListener("storage", tick)
    return () => {
      clearInterval(id)
      window.removeEventListener("storage", tick)
    }
  }, [])
  return timer
}

const MODE_LABEL = { focus: "Focus", short: "Short break", long: "Long break" } as const

export function NowRail({ data }: { data: RailData }) {
  const collapsed = useSyncExternalStore(subscribeCollapsed, readCollapsed, () => false)
  const pathname = usePathname()
  const now = useNow() ?? data.renderedAt
  const clock = useTimer()
  const timer = clock?.timer
  const [title, setTitle] = useState("")
  const { pending, run } = useAction()
  const has = (key: string) => data.enabled.includes(key)

  if (collapsed) {
    return (
      <aside aria-label="Now" className="sticky top-0 hidden h-dvh shrink-0 p-3 pl-0 xl:block">
        <Button variant="outline" size="icon" aria-label="Show the Now panel" title="Show the Now panel ( [ )" onClick={toggleRail} className="glass-surface">
          <PanelRightOpen />
        </Button>
      </aside>
    )
  }

  const running = timer && timer.status !== "idle"
  const left = clock ? remaining(clock.timer, data.focusMinutes, clock.at) : 0

  async function capture(e: React.FormEvent) {
    e.preventDefault()
    const text = title.trim()
    if (!text) return
    const ok = has("capture") ? await run(() => createCapture(text, "inbox"), "Added to your inbox") : await run(() => createTask({ title: text }), "Added to Tasks")
    if (ok) setTitle("")
  }

  return (
    <aside aria-label="Now" className="sticky top-0 hidden h-dvh w-72 shrink-0 p-3 pl-0 xl:block">
      <div className="glass-surface flex h-full flex-col gap-5 overflow-y-auto rounded-2xl border border-sidebar-border bg-sidebar p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-heading text-3xl font-semibold tabular-nums" aria-label={`Time now ${formatClock(minutesOfDay(now, data.tz))}`}>
              {formatClock(minutesOfDay(now, data.tz))}
            </p>
            <p className="text-xs text-muted-foreground">{now.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", timeZone: data.tz })}</p>
          </div>
          <Button variant="ghost" size="icon-sm" aria-label="Hide the Now panel" title="Hide ( [ )" onClick={toggleRail}>
            <PanelRightClose />
          </Button>
        </div>

        {/* Today already shows Now & next; elsewhere the rail carries it. */}
        {pathname !== "/today" && (
          <section aria-label="Now and next" className="grid gap-2">
            <NowNext blocks={data.blocks} categories={data.categories} tz={data.tz} renderedAt={data.renderedAt} canFocus={has("focus")} canPlan={has("planner")} />
          </section>
        )}

        {has("focus") && (
          <section aria-labelledby="rail-focus" className="grid gap-2">
            <h2 id="rail-focus" className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
              Focus
            </h2>
            {running && timer ? (
              <Link href="/focus" className="flex items-center gap-3 rounded-xl bg-primary/12 px-3 py-2.5 ring-1 ring-primary/30 transition-colors hover:bg-primary/20">
                <Timer className="size-5 text-primary" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{MODE_LABEL[timer.mode]}{timer.status === "paused" && " · paused"}</span>
                  <span className="block text-xs text-muted-foreground">Open the timer</span>
                </span>
                <span className="font-heading text-lg font-semibold tabular-nums">{formatCountdown(left)}</span>
              </Link>
            ) : (
              <Button variant="outline" className="justify-start" nativeButton={false} render={<Link href="/focus" />}>
                <Timer />
                Start a focus session
              </Button>
            )}
          </section>
        )}

        {has("habits") && data.habits.length > 0 && (
          <section aria-labelledby="rail-habits" className="grid gap-2">
            <h2 id="rail-habits" className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
              Habits today
            </h2>
            <CelebrateWhen done={data.habits.every((h) => (data.counts[h.id] ?? 0) >= h.targetPerDay)} message="Every habit done today. Nicely kept." />
            <ul className="grid gap-1.5">
              {data.habits.map((h) => (
                <li key={h.id} className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate text-sm">{h.name}</span>
                  <HabitCheck habit={h} date={data.today} count={data.counts[h.id] ?? 0} />
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="rail-capture" className="mt-auto grid gap-2">
          <h2 id="rail-capture" className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
            Capture
          </h2>
          <form onSubmit={capture} className="flex gap-2">
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="A task, an idea…" aria-label="Capture something" />
            <Button type="submit" size="icon" aria-label={has("capture") ? "Add to inbox" : "Add to Tasks"} disabled={pending || !title.trim()}>
              <Plus />
            </Button>
          </form>
          <p className="text-[11px] text-muted-foreground">Goes to your inbox to sort later.</p>
        </section>
      </div>
    </aside>
  )
}
