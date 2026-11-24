"use client"

import { CelebrateWhen } from "@/components/celebration"
import { useOptimistic } from "react"
import Link from "next/link"
import { Check, Sparkles } from "lucide-react"
import { useHaptics } from "@/components/layout/layout-context"
import { useAction } from "@/hooks/use-action"
import { cn } from "@/lib/utils"
import type { Habit } from "@/lib/types"
import { HabitCheck } from "@/features/habits/components/habit-check"
import { setHabitCount } from "@/features/habits/actions"

/**
 * Today's habits on the phone: big tiles you tap once to check off (counted
 * habits keep their + and − buttons). Fast with one thumb.
 */
export function HabitTiles({ habits, counts, date }: { habits: Habit[]; counts: Record<string, number>; date: string }) {
  const met = habits.filter((h) => (counts[h.id] ?? 0) >= h.targetPerDay).length
  return (
    <section aria-labelledby="tiles-h" className="grid gap-3">
      <CelebrateWhen done={habits.length > 0 && met === habits.length} message="Every habit done today. Nicely kept." />
      <div className="flex items-baseline justify-between">
        <h2 id="tiles-h" className="text-sm font-medium">
          Habits
        </h2>
        <Link href="/habits" className="text-xs text-muted-foreground hover:text-foreground">
          {habits.length ? `${met} of ${habits.length} done` : "Manage"}
        </Link>
      </div>
      {habits.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Sparkles className="size-4" />
          No habits scheduled today.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-2">
          {habits.map((h) => (
            <li key={h.id}>{h.targetPerDay === 1 ? <Tile habit={h} date={date} count={counts[h.id] ?? 0} /> : <CountTile habit={h} date={date} count={counts[h.id] ?? 0} />}</li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Tile({ habit, date, count }: { habit: Habit; date: string; count: number }) {
  const [value, setValue] = useOptimistic(count)
  const { run } = useAction()
  const buzz = useHaptics()
  const done = value >= 1
  return (
    <button
      type="button"
      aria-pressed={done}
      onClick={() => {
        buzz(done ? 8 : [12, 50, 20])
        run(async () => {
          setValue(done ? 0 : 1)
          return setHabitCount(habit.id, date, done ? 0 : 1)
        })
      }}
      className={cn(
        "flex min-h-16 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left ring-1 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
        done ? "ring-transparent" : "glass-surface bg-card ring-foreground/10",
      )}
      style={done ? { backgroundColor: `color-mix(in oklch, ${habit.color} 22%, var(--card))` } : undefined}
    >
      <span
        aria-hidden
        className={cn("flex size-8 shrink-0 items-center justify-center rounded-full border-2", done ? "border-transparent text-white" : "border-border text-transparent")}
        style={done ? { backgroundColor: habit.color } : undefined}
      >
        <Check className="size-4" strokeWidth={3} />
      </span>
      <span className="min-w-0 flex-1 text-sm leading-tight font-medium">{habit.name}</span>
    </button>
  )
}

function CountTile({ habit, date, count }: { habit: Habit; date: string; count: number }) {
  return (
    <div className="glass-surface flex min-h-16 flex-col justify-center gap-1.5 rounded-xl bg-card px-3 py-2 ring-1 ring-foreground/10">
      <span className="truncate text-sm font-medium">{habit.name}</span>
      <HabitCheck habit={habit} date={date} count={count} />
    </div>
  )
}
