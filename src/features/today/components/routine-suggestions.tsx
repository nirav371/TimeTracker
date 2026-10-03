"use client"

import { CalendarPlus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAction } from "@/hooks/use-action"
import { formatDuration } from "@/lib/time"
import type { Routine } from "@/lib/types"
import { applyRoutine } from "@/features/routines/actions"

/** Routines scheduled for today that are not on the planner yet. */
export function RoutineSuggestions({ routines, today }: { routines: Routine[]; today: string }) {
  const { pending, run } = useAction()
  if (routines.length === 0) return null
  return (
    <ul className="grid gap-2">
      {routines.map((r) => (
        <li key={r.id} className="flex items-center gap-3 rounded-lg bg-muted/50 px-3 py-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{r.name}</p>
            <p className="text-xs text-muted-foreground">
              {r.defaultStart.slice(0, 5)} · {r.items.length} steps · {formatDuration(r.items.reduce((s, i) => s + i.gapBeforeMin + i.durationMin, 0))}
            </p>
          </div>
          <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => applyRoutine(r.id, today, r.defaultStart.slice(0, 5)), `${r.name} added`)}>
            <CalendarPlus />
            Add
          </Button>
        </li>
      ))}
    </ul>
  )
}
