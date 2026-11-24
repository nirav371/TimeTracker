"use client"

import { useState } from "react"
import Link from "next/link"
import { CalendarCheck, CircleDashed, Clock, PenLine, Plus, Timer } from "lucide-react"
import { useLayout } from "@/components/layout/layout-context"
import { CategoryTag, EmptyState, categoryMap } from "@/components/shared"
import { Button } from "@/components/ui/button"
import { useAction } from "@/hooks/use-action"
import { blockActualMinutes } from "@/lib/insights"
import { formatDuration, formatTime, minutesBetween } from "@/lib/time"
import type { LogItem } from "@/lib/timelog"
import { cn } from "@/lib/utils"
import type { Category, Task, TimeEntry } from "@/lib/types"
import { setBlockStatus } from "@/features/planner/actions"
import { EntryDialog, type EntryDialogState } from "./entry-dialog"
import { Elapsed } from "./timer-card"

type Props = {
  items: LogItem[]
  date: string
  tz: string
  categories: Category[]
  tasks: Pick<Task, "id" | "title" | "categoryId">[]
  suggestions: string[]
}

const SOURCE_LABEL: Record<TimeEntry["source"], string | null> = { timer: null, manual: "Added", gap: "Filled in", routine: "Routine" }

/**
 * One day of the time log: your entries (tap to edit), the planned blocks you
 * marked done, focus sessions, and the gaps in between, each with a quick way
 * to fill it.
 */
export function LogDay({ items, date, tz, categories, tasks, suggestions }: Props) {
  const [dialog, setDialog] = useState<EntryDialogState>(null)
  const { run, pending } = useAction()
  const phone = useLayout() === "phone"
  const cats = categoryMap(categories)
  const range = (start: Date, end: Date | null) => `${formatTime(start, tz)}–${end ? formatTime(end, tz) : "now"}`
  const row = cn("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left", phone && "min-h-14")

  return (
    <section aria-labelledby="log-heading" className="grid gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 id="log-heading" className="font-heading text-base font-semibold">
          The day, as it happened
        </h2>
        <Button variant="outline" size={phone ? "lg" : "sm"} onClick={() => setDialog({ mode: "new" })}>
          <Plus />
          Add time
        </Button>
      </div>

      {items.length === 0 ? (
        <EmptyState icon={Clock} title="Nothing logged yet">
          Start the timer when you begin something, or add time afterwards. Planned blocks you mark done and focus sessions show up here too.
        </EmptyState>
      ) : (
        <ol className="grid gap-1.5">
          {items.map((item) => {
            switch (item.kind) {
              case "entry": {
                const e = item.entry
                const label = SOURCE_LABEL[e.source]
                return (
                  <li key={`e-${e.id}`}>
                    <button
                      type="button"
                      onClick={() => setDialog({ mode: "edit", entry: e })}
                      aria-label={`${e.title}, ${range(e.startedAt, e.endedAt)}. Edit`}
                      className={cn(row, "bg-card ring-1 ring-foreground/8 transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none", !e.endedAt && "ring-primary/40")}
                    >
                      <Clock className={cn("size-4 shrink-0", e.endedAt ? "text-muted-foreground" : "text-primary")} />
                      <span className="w-24 shrink-0 text-xs text-muted-foreground tabular-nums">{range(e.startedAt, e.endedAt)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{e.title}</span>
                        <span className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                          <CategoryTag category={cats.get(e.categoryId ?? "")} />
                          {label && <span>{label}</span>}
                          {e.note && <span className="truncate">“{e.note}”</span>}
                        </span>
                      </span>
                      {e.endedAt ? (
                        <span className="shrink-0 text-sm tabular-nums">{formatDuration(minutesBetween(e.startedAt, e.endedAt))}</span>
                      ) : (
                        <Elapsed since={e.startedAt} className="shrink-0 text-sm text-primary" />
                      )}
                      <PenLine aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
                    </button>
                  </li>
                )
              }
              case "block": {
                const b = item.block
                const minutes = blockActualMinutes(b)
                return (
                  <li key={`b-${b.id}`} className={cn(row, "bg-card/60 ring-1 ring-foreground/5")}>
                    <CalendarCheck className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span className="w-24 shrink-0 text-xs text-muted-foreground tabular-nums">{range(b.startsAt, new Date(b.startsAt.getTime() + minutes * 60_000))}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm">{b.title}</span>
                      <span className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                        <CategoryTag category={cats.get(b.categoryId ?? "")} />
                        <span>{b.status === "partial" ? "From your plan, partly done" : "From your plan"}</span>
                      </span>
                    </span>
                    <span className="shrink-0 text-sm tabular-nums">{formatDuration(minutes)}</span>
                  </li>
                )
              }
              case "focus": {
                const f = item.session
                return (
                  <li key={`f-${f.id}`} className={cn(row, "bg-card/60 ring-1 ring-foreground/5")}>
                    <Timer className="size-4 shrink-0 text-primary" />
                    <span className="w-24 shrink-0 text-xs text-muted-foreground tabular-nums">{range(f.startedAt, f.endedAt)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm">Focus session</span>
                      <CategoryTag category={cats.get(f.categoryId ?? "")} />
                    </span>
                    <span className="shrink-0 text-sm tabular-nums">{formatDuration(minutesBetween(f.startedAt, f.endedAt))}</span>
                  </li>
                )
              }
              case "gap": {
                const g = item.gap
                return (
                  <li key={`g-${g.start.getTime()}`} className={cn("grid gap-2 rounded-xl border border-dashed px-3 py-2.5", phone && "py-3")}>
                    <div className="flex items-center gap-3">
                      <CircleDashed className="size-4 shrink-0 text-muted-foreground" />
                      <span className="w-24 shrink-0 text-xs text-muted-foreground tabular-nums">{range(g.start, g.end)}</span>
                      <span className="min-w-0 flex-1 text-sm text-muted-foreground">Not logged</span>
                      <span className="shrink-0 text-sm text-muted-foreground tabular-nums">{formatDuration(g.minutes)}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pl-7">
                      {g.planned.map((b) => (
                        <Button
                          key={b.id}
                          size={phone ? "lg" : "sm"}
                          variant="secondary"
                          disabled={pending}
                          onClick={() => run(() => setBlockStatus(b.id, "done"), `“${b.title}” logged as planned`)}
                        >
                          <CalendarCheck />
                          It went as planned: {b.title}
                        </Button>
                      ))}
                      <Button size={phone ? "lg" : "sm"} variant="ghost" onClick={() => setDialog({ mode: "new", start: g.start, end: g.end, source: "gap" })}>
                        <PenLine />
                        Fill in
                      </Button>
                    </div>
                  </li>
                )
              }
            }
          })}
        </ol>
      )}

      <p className="text-xs text-muted-foreground">
        Planned blocks come from the{" "}
        <Link href={`/planner?date=${date}`} className="underline underline-offset-2 hover:text-foreground">
          Planner
        </Link>
        . Overlapping time is only ever counted once.
      </p>

      <EntryDialog state={dialog} onClose={() => setDialog(null)} date={date} tz={tz} categories={categories} tasks={tasks} suggestions={suggestions} />
    </section>
  )
}
