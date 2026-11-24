"use client"

import { useOptimistic, useState } from "react"
import { Play, Repeat2, Square } from "lucide-react"
import { toast } from "sonner"
import { useHaptics, useLayout } from "@/components/layout/layout-context"
import { CategoryDot, CategorySelect, CategoryTag, categoryMap } from "@/components/shared"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAction } from "@/hooks/use-action"
import { useSeconds } from "@/hooks/use-seconds"
import { formatElapsed } from "@/lib/timelog"
import { formatDuration } from "@/lib/time"
import { cn } from "@/lib/utils"
import type { Category, TimeEntry } from "@/lib/types"
import { startTimer, stopTimer } from "../actions"

/** Something you can start in one tap: a recent activity, or what's planned now. */
export type Startable = { title: string; categoryId: string | null; taskId: string | null }

type Props = {
  running: TimeEntry | null
  recent: Startable[]
  categories: Category[]
  /** The planned block happening right now, offered first. */
  planned?: Startable | null
  /** Smaller, for the Today widget. */
  compact?: boolean
}

/** The live clock of a running entry. Shows a placeholder until the browser clock is known. */
export function Elapsed({ since, className }: { since: Date; className?: string }) {
  const now = useSeconds()
  return (
    <span role="timer" aria-label="Time so far" className={cn("font-heading tabular-nums", className)}>
      {now === null ? "–:––" : formatElapsed(now * 1000 - since.getTime())}
    </span>
  )
}

/**
 * The time-log timer: what's running and a Stop button, or a one-line start
 * with recent activities to restart in a tap. One timer runs at a time;
 * starting another stops the first.
 */
export function TimerCard({ running, recent, categories, planned, compact }: Props) {
  const [current, setCurrent] = useOptimistic(running)
  const [title, setTitle] = useState("")
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const [switching, setSwitching] = useState(false)
  const { run, pending } = useAction()
  const buzz = useHaptics()
  const phone = useLayout() === "phone"
  const cats = categoryMap(categories)

  function start(what: Startable) {
    if (!what.title.trim()) return
    buzz(12)
    setSwitching(false)
    setTitle("")
    run(async () => {
      setCurrent({ id: "pending", title: what.title.trim(), categoryId: what.categoryId, taskId: what.taskId, startedAt: new Date(), endedAt: null, note: null, source: "timer" })
      return startTimer(what)
    })
  }

  function stop() {
    buzz([12, 50, 20])
    run(async () => {
      setCurrent(null)
      const result = await stopTimer()
      if (result.ok) toast.success(typeof result.data === "number" ? `Logged ${formatDuration(result.data)}` : "Under a minute, so it wasn't logged")
      return result
    })
  }

  // Planned-now first, then recent activities, without repeats or the running one.
  const seen = new Set<string>()
  const chips = [...(planned ? [{ ...planned, isPlanned: true }] : []), ...recent.map((r) => ({ ...r, isPlanned: false }))].filter((c) => {
    const key = `${c.title.toLowerCase()}|${c.categoryId}`
    if (seen.has(key) || (current && current.title.toLowerCase() === c.title.toLowerCase() && current.categoryId === c.categoryId)) return false
    seen.add(key)
    return true
  })
  const limit = compact ? 3 : 5

  const startForm = (
    <form
      // Lays out by the card's own width, not the window's: one row only when there's room.
      className={cn("grid gap-2", compact ? "grid-cols-[minmax(0,1fr)_auto]" : "grid-cols-[minmax(0,1fr)_auto] @lg:grid-cols-[minmax(0,1fr)_11rem_auto]")}
      onSubmit={(e) => {
        e.preventDefault()
        start({ title, categoryId, taskId: null })
      }}
    >
      <Input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder={current ? "Switch to…" : "What are you doing?"}
        aria-label={current ? "Switch to" : "What are you doing?"}
        maxLength={200}
        className={cn(!compact && "col-span-2 @lg:col-span-1", phone && "h-11 text-base")}
      />
      {!compact && <CategorySelect categories={categories} value={categoryId} onChange={setCategoryId} className={cn(phone && "[&>select]:h-11 [&>select]:text-base")} />}
      <Button type="submit" disabled={!title.trim() || pending} className={cn(phone && "h-11")}>
        <Play />
        {current ? "Switch" : "Start"}
      </Button>
    </form>
  )

  return (
    <div className="@container grid gap-3">
      {current ? (
        <div className={cn("flex items-center gap-3 rounded-xl bg-primary/10 p-3 ring-1 ring-primary/25", phone && "p-4")}>
          <span aria-hidden className="relative flex size-2.5 shrink-0">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60 motion-reduce:animate-none" />
            <span className="relative inline-flex size-2.5 rounded-full bg-primary" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{current.title}</p>
            <CategoryTag category={cats.get(current.categoryId ?? "")} />
          </div>
          <Elapsed since={current.startedAt} className={cn("text-xl", (compact || phone) && "text-lg")} />
          {compact ? (
            <Button variant="outline" size="icon" aria-label={`Stop the timer for ${current.title}`} onClick={stop} disabled={pending || current.id === "pending"} className={cn(phone && "size-11")}>
              <Square className="fill-current" />
            </Button>
          ) : (
            <Button variant="outline" size={phone ? "lg" : "default"} onClick={stop} disabled={pending || current.id === "pending"} className={cn(phone && "h-11")}>
              <Square className="fill-current" />
              Stop
            </Button>
          )}
        </div>
      ) : (
        startForm
      )}

      {current && !switching && (
        <Button variant="ghost" size="sm" className="justify-self-start text-muted-foreground" onClick={() => setSwitching(true)}>
          <Repeat2 />
          Switch to something else
        </Button>
      )}
      {current && switching && startForm}

      {chips.length > 0 && (!current || switching) && (
        <ul aria-label="Start again" className="flex flex-wrap gap-1.5">
          {chips.slice(0, limit).map((c) => (
            <li key={`${c.title}-${c.categoryId}`}>
              <button
                type="button"
                onClick={() => start({ title: c.title, categoryId: c.categoryId, taskId: c.taskId })}
                disabled={pending}
                className={cn(
                  "inline-flex max-w-56 items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                  phone && "min-h-11 px-3.5 text-sm",
                  c.isPlanned && "border-primary/40 text-primary",
                )}
              >
                <Play className="size-3 shrink-0" />
                {cats.get(c.categoryId ?? "") && <CategoryDot color={cats.get(c.categoryId!)!.color} className="size-2" />}
                <span className="truncate">{c.isPlanned ? `Planned now: ${c.title}` : c.title}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
