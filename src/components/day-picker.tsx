"use client"

import { cn } from "@/lib/utils"
import { WEEKDAY_SHORT } from "@/lib/time"

/** Toggle buttons for days of the week (0 = Sunday), ordered from `weekStart`. */
export function DayPicker({ value, onChange, weekStart = 1 }: { value: number[]; onChange: (days: number[]) => void; weekStart?: number }) {
  const order = Array.from({ length: 7 }, (_, i) => (weekStart + i) % 7)
  const toggle = (d: number) => onChange(value.includes(d) ? value.filter((x) => x !== d) : [...value, d].sort())
  return (
    <div className="flex flex-wrap gap-1.5">
      {order.map((d) => (
        <button
          key={d}
          type="button"
          aria-pressed={value.includes(d)}
          onClick={() => toggle(d)}
          className={cn(
            "h-8 w-11 rounded-lg border text-xs font-medium transition-colors",
            value.includes(d) ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted",
          )}
        >
          {WEEKDAY_SHORT[d]}
        </button>
      ))}
    </div>
  )
}
