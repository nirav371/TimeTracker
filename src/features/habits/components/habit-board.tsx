"use client"

import { useState, type ReactNode } from "react"
import { Archive, ArchiveRestore, ArrowDown, ArrowUp, Ellipsis, Flame, Pencil, Plus, Sparkles, Trash2, Trophy } from "lucide-react"
import { moveBy, SortableList } from "@/components/dnd/sortable-list"
import { EmptyState } from "@/components/shared"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useAction } from "@/hooks/use-action"
import { cn } from "@/lib/utils"
import { describeDays, formatDateLabel } from "@/lib/time"
import type { Category, Habit } from "@/lib/types"
import { deleteHabit, reorderHabits, setHabitArchived, setHabitCount } from "../actions"
import { HabitCheck } from "./habit-check"
import { HabitDialog, type HabitDialogState } from "./habit-dialog"

export type HabitCardData = {
  habit: Habit
  todayCount: number
  current: number
  best: number
  /** 12 weeks × 7 days, column-major, oldest first. */
  cells: { date: string; count: number; scheduled: boolean; future: boolean }[]
}

export function HabitBoard({
  items,
  archived,
  categories,
  today,
  weekStart,
}: {
  items: HabitCardData[]
  archived: Habit[]
  categories: Category[]
  today: string
  weekStart: number
}) {
  const [dialog, setDialog] = useState<HabitDialogState>(null)
  const { pending, run } = useAction()

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => setDialog({})}>
          <Plus />
          New habit
        </Button>
      </div>

      {items.length === 0 ? (
        <EmptyState icon={Sparkles} title="No habits yet">
          Start with one small thing you want to do most days, like reading 10 pages or a morning walk.
        </EmptyState>
      ) : (
        <SortableList
          as="ul"
          layout="grid"
          className="grid gap-4 md:grid-cols-2"
          items={items.map((item) => ({ id: item.habit.id, item }))}
          name={({ item }) => item.habit.name}
          onReorder={(ids) => run(() => reorderHabits(ids))}
          renderItem={({ item }, { handle, index }) => (
            <HabitCard
              item={item}
              today={today}
              handle={handle}
              first={index === 0}
              last={index === items.length - 1}
              onMove={(by) => run(() => reorderHabits(moveBy(items.map((i) => i.habit.id), item.habit.id, by)))}
              onEdit={() => setDialog({ habit: item.habit })}
            />
          )}
        />
      )}

      {archived.length > 0 && (
        <div className="mt-8 grid gap-2">
          <p className="text-xs font-medium text-muted-foreground">Archived</p>
          <div className="flex flex-wrap gap-2">
            {archived.map((h) => (
              <Badge key={h.id} variant="outline" className="gap-1 pr-0.5">
                {h.name}
                <Button variant="ghost" size="icon-xs" aria-label={`Restore ${h.name}`} disabled={pending} onClick={() => run(() => setHabitArchived(h.id, false))}>
                  <ArchiveRestore />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Delete ${h.name}`}
                  disabled={pending}
                  onClick={() => {
                    if (confirm(`Delete “${h.name}” and its whole history?`)) run(() => deleteHabit(h.id), "Habit deleted")
                  }}
                >
                  <Trash2 />
                </Button>
              </Badge>
            ))}
          </div>
        </div>
      )}

      <HabitDialog state={dialog} onClose={() => setDialog(null)} categories={categories} weekStart={weekStart} />
    </>
  )
}

type CardProps = { item: HabitCardData; today: string; onEdit: () => void; handle: ReactNode; first: boolean; last: boolean; onMove: (by: -1 | 1) => void }

function HabitCard({ item, today, onEdit, handle, first, last, onMove }: CardProps) {
  const { habit } = item
  const { run } = useAction()

  return (
    <Card className="h-full">
      <CardContent className="grid gap-4">
        <div className="flex items-start gap-2">
          <div className="-ml-2">{handle}</div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{habit.name}</p>
            <p className="text-xs text-muted-foreground">
              {describeDays(habit.daysOfWeek)}
              {habit.targetPerDay > 1 && ` · ${habit.targetPerDay}${habit.unit ? ` ${habit.unit}` : "×"} a day`}
            </p>
          </div>
          <HabitCheck habit={habit} date={today} count={item.todayCount} />
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${habit.name}`} />}>
              <Ellipsis />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-36">
              <DropdownMenuItem onClick={onEdit}>
                <Pencil />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem disabled={first} onClick={() => onMove(-1)}>
                <ArrowUp />
                Move up
              </DropdownMenuItem>
              <DropdownMenuItem disabled={last} onClick={() => onMove(1)}>
                <ArrowDown />
                Move down
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => run(() => setHabitArchived(habit.id, true), "Habit archived")}>
                <Archive />
                Archive
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="flex gap-4 text-sm">
          <span className="inline-flex items-center gap-1.5" title="Current streak">
            <Flame className={cn("size-4", item.current > 0 ? "text-orange-500" : "text-muted-foreground")} />
            <span className="font-semibold tabular-nums">{item.current}</span>
            <span className="text-muted-foreground">current</span>
          </span>
          <span className="inline-flex items-center gap-1.5" title="Best streak">
            <Trophy className="size-4 text-amber-500" />
            <span className="font-semibold tabular-nums">{item.best}</span>
            <span className="text-muted-foreground">best</span>
          </span>
        </div>

        <Heatmap item={item} />
      </CardContent>
    </Card>
  )
}

function Heatmap({ item }: { item: HabitCardData }) {
  const { habit, cells } = item
  const { run } = useAction()
  const weeks = Array.from({ length: Math.ceil(cells.length / 7) }, (_, w) => cells.slice(w * 7, w * 7 + 7))

  return (
    <div className="flex gap-[3px]" role="grid" aria-label={`${habit.name}, last 12 weeks`}>
      {weeks.map((week, w) => (
        <div key={w} className="flex flex-1 flex-col gap-[3px]" role="row">
          {week.map((cell) => {
            const ratio = Math.min(cell.count / habit.targetPerDay, 1)
            const label = `${formatDateLabel(cell.date)}: ${cell.count}/${habit.targetPerDay}${cell.scheduled ? "" : " (not scheduled)"}`
            return (
              <button
                key={cell.date}
                type="button"
                role="gridcell"
                title={label}
                aria-label={label}
                disabled={cell.future}
                onClick={() => run(() => setHabitCount(habit.id, cell.date, cell.count >= habit.targetPerDay ? 0 : habit.targetPerDay))}
                className={cn(
                  "aspect-square w-full rounded-[3px] transition-opacity hover:opacity-80 disabled:pointer-events-none disabled:opacity-0",
                  ratio === 0 && (cell.scheduled ? "bg-muted" : "bg-muted/40"),
                )}
                style={ratio > 0 ? { backgroundColor: habit.color, opacity: 0.35 + 0.65 * ratio } : undefined}
              />
            )
          })}
        </div>
      ))}
    </div>
  )
}
