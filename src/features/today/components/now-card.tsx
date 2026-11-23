"use client"

import Link from "next/link"
import { CalendarPlus, Check, Coffee, Timer } from "lucide-react"
import { useHaptics } from "@/components/layout/layout-context"
import { categoryMap, CategoryTag } from "@/components/shared"
import { Button } from "@/components/ui/button"
import { useAction } from "@/hooks/use-action"
import { useNow } from "@/hooks/use-now"
import { formatClock, formatDuration, minutesBetween, minutesOfDay } from "@/lib/time"
import type { Category, TimeBlock } from "@/lib/types"
import { setBlockStatus } from "@/features/planner/actions"

type Props = {
  blocks: Pick<TimeBlock, "id" | "title" | "startsAt" | "endsAt" | "status" | "categoryId">[]
  categories: Category[]
  tz: string
  renderedAt: Date
  canFocus: boolean
  canPlan: boolean
}

const RING = 2 * Math.PI * 42

/**
 * The phone's home card: what you planned for right now, how far through it
 * you are, and one big action. When you're free it counts down to the next
 * block; when nothing is planned it offers to plan the day.
 */
export function NowCard({ blocks, categories, tz, renderedAt, canFocus, canPlan }: Props) {
  const now = useNow() ?? renderedAt
  const cats = categoryMap(categories)
  const { pending, run } = useAction()
  const buzz = useHaptics()
  const live = blocks.filter((b) => b.status === "planned" || b.status === "partial")
  const current = live.find((b) => b.startsAt <= now && b.endsAt > now)
  const next = live.filter((b) => b.startsAt > now).sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())[0]
  const time = (b: Pick<TimeBlock, "startsAt" | "endsAt">) => `${formatClock(minutesOfDay(b.startsAt, tz))}–${formatClock(minutesOfDay(b.endsAt, tz))}`

  if (current) {
    const total = current.endsAt.getTime() - current.startsAt.getTime()
    const progress = Math.min(1, Math.max(0, (now.getTime() - current.startsAt.getTime()) / total))
    const left = minutesBetween(now, current.endsAt)
    return (
      <section aria-labelledby="now-title" className="glass-surface grid gap-4 rounded-2xl bg-card p-5 ring-1 ring-foreground/10">
        <div className="flex items-center gap-4">
          <div role="img" aria-label={`${Math.round(progress * 100)}% through, ${formatDuration(left)} left`} className="relative size-24 shrink-0">
            <svg viewBox="0 0 96 96" className="size-full -rotate-90" aria-hidden>
              <circle cx="48" cy="48" r="42" fill="none" strokeWidth="8" className="stroke-muted" />
              <circle
                cx="48"
                cy="48"
                r="42"
                fill="none"
                strokeWidth="8"
                strokeLinecap="round"
                className="stroke-primary transition-[stroke-dashoffset] duration-700"
                strokeDasharray={RING}
                strokeDashoffset={RING * (1 - progress)}
              />
            </svg>
            <span className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-heading text-lg leading-none font-semibold tabular-nums">{formatDuration(left)}</span>
              <span className="text-[11px] text-muted-foreground">left</span>
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium tracking-wider text-primary uppercase">Now</p>
            <h2 id="now-title" className="mt-0.5 font-heading text-xl leading-snug font-semibold">
              {current.title}
            </h2>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
              <span className="tabular-nums">{time(current)}</span>
              {current.categoryId && <CategoryTag category={cats.get(current.categoryId)} />}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {canFocus ? (
            <Button className="h-12" nativeButton={false} render={<Link href="/focus" />}>
              <Timer />
              Start focus
            </Button>
          ) : (
            <span />
          )}
          <Button
            variant="outline"
            className="h-12"
            disabled={pending}
            onClick={() => {
              buzz([12, 50, 20])
              run(() => setBlockStatus(current.id, "done"), "Marked done")
            }}
          >
            <Check />
            Done
          </Button>
        </div>
        {next && (
          <p className="flex items-center gap-2 border-t border-border pt-3 text-sm">
            <span className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Next</span>
            <span className="min-w-0 flex-1 truncate font-medium">{next.title}</span>
            <span className="text-xs text-muted-foreground tabular-nums">{formatClock(minutesOfDay(next.startsAt, tz))}</span>
          </p>
        )}
      </section>
    )
  }

  if (next) {
    return (
      <section aria-labelledby="now-title" className="glass-surface grid gap-3 rounded-2xl bg-card p-5 ring-1 ring-foreground/10">
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Coffee className="size-4" />
          Free for {formatDuration(minutesBetween(now, next.startsAt))}
        </p>
        <div>
          <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Next · {time(next)}</p>
          <h2 id="now-title" className="mt-0.5 font-heading text-xl font-semibold">
            {next.title}
          </h2>
        </div>
      </section>
    )
  }

  return (
    <section aria-labelledby="now-title" className="glass-surface grid gap-3 rounded-2xl bg-card p-5 ring-1 ring-foreground/10">
      <h2 id="now-title" className="font-heading text-xl font-semibold">
        {blocks.length === 0 ? "Nothing planned yet" : "The rest of the day is yours"}
      </h2>
      <p className="text-sm text-muted-foreground">
        {blocks.length === 0 ? "Give your most important task a time. A plan for when makes it far more likely to happen." : "Nothing else is planned today."}
      </p>
      {canPlan && blocks.length === 0 && (
        <Button className="h-12" nativeButton={false} render={<Link href="/planner" />}>
          <CalendarPlus />
          Plan my day
        </Button>
      )}
    </section>
  )
}
