"use client"

import { useOptimistic } from "react"
import { Check, Minus, Plus } from "lucide-react"
import { useHaptics, useLayout } from "@/components/layout/layout-context"
import { Button } from "@/components/ui/button"
import { useAction } from "@/hooks/use-action"
import { cn } from "@/lib/utils"
import type { Habit } from "@/lib/types"
import { setHabitCount } from "../actions"

/** Today's control for one habit: a check for yes/no habits, a counter otherwise. */
export function HabitCheck({ habit, date, count }: { habit: Habit; date: string; count: number }) {
  const [value, setValue] = useOptimistic(count)
  const { pending, run } = useAction()
  const buzz = useHaptics()
  const phone = useLayout() === "phone"
  const met = value >= habit.targetPerDay

  function update(next: number) {
    const n = Math.max(0, next)
    // A little celebration when the day's target is reached, a tick otherwise.
    buzz(n >= habit.targetPerDay && value < habit.targetPerDay ? [12, 50, 20] : 8)
    run(async () => {
      setValue(n)
      return setHabitCount(habit.id, date, n)
    })
  }

  if (habit.targetPerDay === 1) {
    return (
      <button
        type="button"
        aria-pressed={met}
        aria-label={met ? `Undo ${habit.name}` : `Mark ${habit.name} done`}
        onClick={() => update(met ? 0 : 1)}
        className={cn(
          "flex shrink-0 items-center justify-center rounded-full border-2 transition-colors",
          // 44px on the phone: big enough for a thumb (WCAG 2.5.5).
          phone ? "size-11" : "size-8",
          met ? "border-transparent text-white" : "border-border text-transparent hover:border-foreground/30",
        )}
        style={met ? { backgroundColor: habit.color } : undefined}
      >
        <Check className={phone ? "size-5" : "size-4"} strokeWidth={3} />
      </button>
    )
  }

  return (
    <div className="flex shrink-0 items-center gap-1">
      <Button variant="outline" size="icon-sm" aria-label={`Decrease ${habit.name}`} disabled={value === 0 || pending} onClick={() => update(value - 1)}>
        <Minus />
      </Button>
      <span className={cn("min-w-14 text-center text-sm tabular-nums", met && "font-semibold")} style={met ? { color: habit.color } : undefined}>
        {value}/{habit.targetPerDay}
        {habit.unit && <span className="block text-[10px] font-normal text-muted-foreground">{habit.unit}</span>}
      </span>
      <Button variant="outline" size="icon-sm" aria-label={`Increase ${habit.name}`} onClick={() => update(value + 1)}>
        <Plus />
      </Button>
    </div>
  )
}
