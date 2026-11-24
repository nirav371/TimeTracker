"use client"

import { useOptimistic, useState } from "react"
import Link from "next/link"
import { Check, ChevronLeft, ChevronRight, Moon } from "lucide-react"
import { useHaptics, useLayout } from "@/components/layout/layout-context"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { useAction } from "@/hooks/use-action"
import { dayOfWeek, formatDateLabel, WEEKDAY_SHORT } from "@/lib/time"
import { cn } from "@/lib/utils"
import type { Habit } from "@/lib/types"
import { setHabitCount, setRestDay } from "../actions"

export type WeekCell = { date: string; count: number; rest: boolean; scheduled: boolean; future: boolean }
export type WeekRow = { habit: Habit; cells: WeekCell[] }

type Props = {
  rows: WeekRow[]
  dates: string[]
  today: string
  label: string
  prevHref: string
  nextHref: string | null
}

type Patch = { key: string; count: number; rest: boolean }
const keyOf = (habitId: string, date: string) => `${habitId}|${date}`

/**
 * Every habit across one week, to see it at a glance and fix a day you forgot
 * to tick. Mark rest days (ill, travelling) so they never count against a habit.
 */
export function HabitWeek({ rows, dates, today, label, prevHref, nextHref }: Props) {
  const [restMode, setRestMode] = useState(false)
  const [patches, apply] = useOptimistic<Record<string, Omit<Patch, "key">>, Patch>({}, (state, p) => ({ ...state, [p.key]: { count: p.count, rest: p.rest } }))
  const { run } = useAction()
  const buzz = useHaptics()
  const phone = useLayout() === "phone"

  function press(habit: Habit, cell: WeekCell) {
    const key = keyOf(habit.id, cell.date)
    const current = { ...cell, ...patches[key] }
    const done = current.count >= habit.targetPerDay
    if (restMode) {
      if (done) return
      buzz(8)
      run(async () => {
        apply({ key, count: 0, rest: !current.rest })
        return setRestDay(habit.id, cell.date, !current.rest)
      })
      return
    }
    if (cell.future) return
    buzz(done ? 8 : [12, 50, 20])
    run(async () => {
      apply({ key, count: done ? 0 : habit.targetPerDay, rest: false })
      return setHabitCount(habit.id, cell.date, done ? 0 : habit.targetPerDay)
    })
  }

  function renderCell(habit: Habit, cell: WeekCell) {
    const current = { ...cell, ...patches[keyOf(habit.id, cell.date)] }
    const done = current.count >= habit.targetPerDay
    const partial = !done && current.count > 0
    const state = done ? "done" : current.rest ? "rest day" : partial ? `${current.count} of ${habit.targetPerDay}` : cell.scheduled ? "not done" : "not scheduled"
    const disabled = restMode ? done : cell.future
    return (
      <button
        type="button"
        aria-label={`${habit.name}, ${formatDateLabel(cell.date, { weekday: "long", day: "numeric", month: "long" })}: ${state}`}
        aria-pressed={restMode ? current.rest : done}
        disabled={disabled}
        onClick={() => press(habit, cell)}
        className={cn(
          "flex items-center justify-center rounded-lg border-2 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed",
          phone ? "size-11" : "size-8",
          done && "border-transparent text-white",
          !done && current.rest && "border-dashed border-muted-foreground/40 bg-muted text-muted-foreground",
          !done && !current.rest && (cell.scheduled ? "border-border hover:border-foreground/40" : "border-transparent bg-muted/40"),
          cell.future && !current.rest && "opacity-40",
          cell.date === today && "ring-2 ring-primary/30 ring-offset-1 ring-offset-background",
        )}
        style={done ? { backgroundColor: habit.color } : partial ? { backgroundColor: `color-mix(in oklch, ${habit.color} 35%, transparent)` } : undefined}
      >
        {done ? <Check className="size-4" strokeWidth={3} /> : current.rest ? <Moon className="size-3.5" /> : !cell.scheduled ? <span aria-hidden className="text-muted-foreground">·</span> : null}
      </button>
    )
  }

  const dayHead = (date: string) => (
    <span className={cn("block text-center text-[11px] leading-tight", date === today ? "font-semibold text-primary" : "text-muted-foreground")}>
      {WEEKDAY_SHORT[dayOfWeek(date)]}
      <span className="block tabular-nums">{Number(date.slice(8))}</span>
    </span>
  )

  return (
    <section aria-labelledby="week-h" className="glass-surface grid gap-4 rounded-xl bg-card p-4 ring-1 ring-foreground/10">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="week-h" className="font-heading text-base font-semibold">
          {label}
        </h2>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon-sm" aria-label="Previous week" nativeButton={false} render={<Link href={prevHref} scroll={false} />}>
            <ChevronLeft />
          </Button>
          {nextHref ? (
            <Button variant="ghost" size="icon-sm" aria-label="Next week" nativeButton={false} render={<Link href={nextHref} scroll={false} />}>
              <ChevronRight />
            </Button>
          ) : (
            <Button variant="ghost" size="icon-sm" aria-label="Next week" disabled>
              <ChevronRight />
            </Button>
          )}
        </div>
        <label className="ml-auto flex items-center gap-2 text-sm">
          <Moon className="size-4 text-muted-foreground" />
          Mark rest days
          <Switch checked={restMode} onCheckedChange={setRestMode} aria-label="Mark rest days" />
        </label>
      </div>
      {restMode && <p className="-mt-2 text-xs text-muted-foreground">Tap a day to make it a rest day (ill, travelling, a planned break). Rest days never count against a habit. You can plan them ahead too.</p>}

      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No habits yet.</p>
      ) : phone ? (
        <ul className="grid gap-3">
          {rows.map(({ habit, cells }) => (
            <li key={habit.id} className="grid gap-1.5">
              <span className="truncate text-sm font-medium">{habit.name}</span>
              <div className="flex justify-between">
                {cells.map((cell) => (
                  <div key={cell.date} className="grid justify-items-center gap-1">
                    {dayHead(cell.date)}
                    {renderCell(habit, cell)}
                  </div>
                ))}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-separate border-spacing-y-1.5">
            <caption className="sr-only">{label}: each habit by day</caption>
            <thead>
              <tr>
                <th scope="col" className="sr-only">
                  Habit
                </th>
                {dates.map((d) => (
                  <th key={d} scope="col" className="w-11 font-normal">
                    {dayHead(d)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ habit, cells }) => (
                <tr key={habit.id}>
                  <th scope="row" className="max-w-48 truncate pr-3 text-left text-sm font-medium">
                    {habit.name}
                  </th>
                  {cells.map((cell) => (
                    <td key={cell.date} className="text-center">
                      <span className="inline-flex">
                        {renderCell(habit, cell)}
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
