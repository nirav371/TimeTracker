"use client"

import Link from "next/link"
import { CalendarPlus, Coffee, Timer } from "lucide-react"
import { categoryMap, CategoryTag } from "@/components/shared"
import { Button } from "@/components/ui/button"
import { useNow } from "@/hooks/use-now"
import { formatDuration, formatTime, minutesBetween } from "@/lib/time"
import type { Category, TimeBlock } from "@/lib/types"

type Props = {
  blocks: Pick<TimeBlock, "id" | "title" | "startsAt" | "endsAt" | "status" | "categoryId">[]
  categories: Category[]
  tz: string
  /** Server time, used until the client clock takes over (keeps hydration stable). */
  renderedAt: Date
  canFocus: boolean
  canPlan: boolean
}

/** What is planned right now and what comes next. Updates every minute. */
export function NowNext({ blocks, categories, tz, renderedAt, canFocus, canPlan }: Props) {
  const now = useNow() ?? renderedAt
  const cats = categoryMap(categories)
  const live = blocks.filter((b) => b.status === "planned" || b.status === "partial")
  const current = live.find((b) => b.startsAt <= now && b.endsAt > now)
  const next = live.filter((b) => b.startsAt > now).sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())[0]

  if (!current && !next) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-sm text-muted-foreground">
          {blocks.length === 0 ? "Nothing planned for today yet." : "Nothing else planned today. The rest of the day is yours."}
        </p>
        {canPlan && blocks.length === 0 && (
          <Button variant="outline" size="sm" nativeButton={false} render={<Link href="/planner" />}>
            <CalendarPlus />
            Plan my day
          </Button>
        )}
      </div>
    )
  }

  return (
    <div className="grid gap-4">
      {current ? (
        <div className="grid gap-2.5">
          <p className="text-[11px] font-medium tracking-wider text-primary uppercase">Now</p>
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate font-heading text-lg font-semibold">{current.title}</p>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                <span className="tabular-nums">
                  {formatTime(current.startsAt, tz)}–{formatTime(current.endsAt, tz)}
                </span>
                {current.categoryId && <CategoryTag category={cats.get(current.categoryId)} />}
              </p>
            </div>
            <span className="shrink-0 text-sm font-medium tabular-nums">{formatDuration(minutesBetween(now, current.endsAt))} left</span>
          </div>
          <div
            role="progressbar"
            aria-label="Time through this block"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress(current, now)}
            className="h-1.5 overflow-hidden rounded-full bg-muted"
          >
            <div className="h-full rounded-full bg-primary transition-[width] duration-700" style={{ width: `${progress(current, now)}%` }} />
          </div>
          {canFocus && (
            <Button size="sm" className="justify-self-start" nativeButton={false} render={<Link href="/focus" />}>
              <Timer />
              Start focus
            </Button>
          )}
        </div>
      ) : (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Coffee className="size-4" />
          Free right now.
        </p>
      )}

      {next && (
        <div className="flex items-center gap-3 border-t border-border pt-3">
          <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Next</p>
          <p className="min-w-0 flex-1 truncate text-sm font-medium">{next.title}</p>
          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
            {formatTime(next.startsAt, tz)} · in {formatDuration(minutesBetween(now, next.startsAt))}
          </span>
        </div>
      )}
    </div>
  )
}

function progress(block: Pick<TimeBlock, "startsAt" | "endsAt">, now: Date) {
  const total = block.endsAt.getTime() - block.startsAt.getTime()
  return total <= 0 ? 100 : Math.min(100, Math.max(0, Math.round(((now.getTime() - block.startsAt.getTime()) / total) * 100)))
}
