"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowDown, ArrowUp, CalendarPlus, Pencil, Play, Plus, Repeat, Trash2 } from "lucide-react"
import { moveBy, SortableList } from "@/components/dnd/sortable-list"
import { categoryMap, CategoryDot, CategorySelect, EmptyState, Field } from "@/components/shared"
import { DayPicker } from "@/components/day-picker"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { useAction } from "@/hooks/use-action"
import { describeDays, formatClock, formatDuration, parseClock } from "@/lib/time"
import type { Category, Habit, Routine, RoutineItem } from "@/lib/types"
import {
  addRoutineItem,
  applyRoutine,
  createRoutine,
  deleteRoutine,
  deleteRoutineItem,
  reorderRoutineItems,
  updateRoutine,
  updateRoutineItem,
} from "../actions"

type Props = {
  routines: Routine[]
  categories: Category[]
  today: string
  weekStart: number
  /** Habits a step can tick off. */
  habits: Habit[]
  /** Play a routine switched on. */
  canPlay: boolean
  /** Reminders on: a routine can nudge you at its start time. */
  canRemind?: boolean
}

export function RoutineBoard({ routines, categories, today, weekStart, habits, canPlay, canRemind = false }: Props) {
  const habitNames = new Map(habits.map((h) => [h.id, h.name]))
  const [routineDialog, setRoutineDialog] = useState<{ routine?: Routine } | null>(null)
  const [itemDialog, setItemDialog] = useState<{ routineId: string; item?: RoutineItem } | null>(null)
  const [applyDialog, setApplyDialog] = useState<Routine | null>(null)
  const { pending, run } = useAction()
  const cats = categoryMap(categories)

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => setRoutineDialog({})}>
          <Plus />
          New routine
        </Button>
      </div>

      {routines.length === 0 ? (
        <EmptyState icon={Repeat} title="No routines yet">
          A routine is a sequence you repeat, like a morning routine of puja, exercise and reading. Apply it to a day and it becomes time blocks.
        </EmptyState>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {routines.map((routine) => {
            const total = routine.items.reduce((s, i) => s + i.gapBeforeMin + i.durationMin, 0)
            // Start times follow the order: each step begins after the previous one.
            const starts = new Map<string, number>()
            let cursor = parseClock(routine.defaultStart)
            for (const item of routine.items) {
              starts.set(item.id, cursor + item.gapBeforeMin)
              cursor += item.gapBeforeMin + item.durationMin
            }
            const ids = routine.items.map((i) => i.id)
            return (
              <Card key={routine.id}>
                <CardHeader>
                  <CardTitle>{routine.name}</CardTitle>
                  <CardDescription>
                    {describeDays(routine.daysOfWeek)} · from {routine.defaultStart.slice(0, 5)} · {formatDuration(total)}
                  </CardDescription>
                  <CardAction className="flex gap-1">
                    <Button variant="ghost" size="icon-sm" aria-label={`Edit ${routine.name}`} onClick={() => setRoutineDialog({ routine })}>
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Delete ${routine.name}`}
                      disabled={pending}
                      onClick={() => {
                        if (confirm(`Delete routine “${routine.name}”? Blocks already planned from it are kept.`)) run(() => deleteRoutine(routine.id), "Routine deleted")
                      }}
                    >
                      <Trash2 />
                    </Button>
                  </CardAction>
                </CardHeader>
                <CardContent className="grid gap-3">
                  {routine.items.length === 0 ? (
                    <p className="px-2 py-2 text-sm text-muted-foreground">No steps yet.</p>
                  ) : (
                  <SortableList
                    as="ol"
                    className="grid gap-1"
                    items={routine.items}
                    name={(item) => item.title}
                    onReorder={(next) => run(() => reorderRoutineItems(routine.id, next))}
                    renderItem={(item, { handle, index: i, dragging }) => {
                      const cat = cats.get(item.categoryId ?? "")
                      return (
                        <div className={`group flex items-center gap-1.5 rounded-lg py-1 pr-2 pl-0.5 hover:bg-muted/60 ${dragging ? "bg-card" : ""}`}>
                          {handle}
                          <span className="w-11 shrink-0 text-xs text-muted-foreground tabular-nums">{formatClock(starts.get(item.id) ?? 0)}</span>
                          <CategoryDot color={cat?.color ?? "#94a3b8"} />
                          <span className="min-w-0 flex-1 truncate text-sm">
                            {item.title}
                            {item.habitId && habitNames.has(item.habitId) && <span className="ml-1.5 text-xs text-primary">✓ {habitNames.get(item.habitId)}</span>}
                          </span>
                          <span className="text-xs text-muted-foreground tabular-nums">{formatDuration(item.durationMin)}</span>
                          <div className="flex opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                            <Button variant="ghost" size="icon-xs" aria-label={`Move ${item.title} up`} disabled={i === 0 || pending} onClick={() => run(() => reorderRoutineItems(routine.id, moveBy(ids, item.id, -1)))}>
                              <ArrowUp />
                            </Button>
                            <Button variant="ghost" size="icon-xs" aria-label={`Move ${item.title} down`} disabled={i === ids.length - 1 || pending} onClick={() => run(() => reorderRoutineItems(routine.id, moveBy(ids, item.id, 1)))}>
                              <ArrowDown />
                            </Button>
                            <Button variant="ghost" size="icon-xs" aria-label={`Edit ${item.title}`} onClick={() => setItemDialog({ routineId: routine.id, item })}>
                              <Pencil />
                            </Button>
                            <Button variant="ghost" size="icon-xs" aria-label={`Remove ${item.title}`} disabled={pending} onClick={() => run(() => deleteRoutineItem(item.id))}>
                              <Trash2 />
                            </Button>
                          </div>
                        </div>
                      )
                    }}
                  />
                  )}
                  <div className="flex flex-wrap gap-2">
                    {canPlay && routine.items.length > 0 && (
                      <Button size="sm" nativeButton={false} render={<Link href={`/routines/${routine.id}/play`} />}>
                        <Play className="fill-current" />
                        Play
                      </Button>
                    )}
                    <Button variant="outline" size="sm" onClick={() => setItemDialog({ routineId: routine.id })}>
                      <Plus />
                      Add step
                    </Button>
                    <Button variant={canPlay ? "outline" : "default"} size="sm" disabled={routine.items.length === 0} onClick={() => setApplyDialog(routine)}>
                      <CalendarPlus />
                      Apply to a day
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      <Dialog open={routineDialog !== null} onOpenChange={(o) => !o && setRoutineDialog(null)}>
        {routineDialog && (
          <RoutineForm key={routineDialog.routine?.id ?? "new"} routine={routineDialog.routine} weekStart={weekStart} canRemind={canRemind} onDone={() => setRoutineDialog(null)} />
        )}
      </Dialog>
      <Dialog open={itemDialog !== null} onOpenChange={(o) => !o && setItemDialog(null)}>
        {itemDialog && <ItemForm key={itemDialog.item?.id ?? "new"} {...itemDialog} categories={categories} habits={habits} onDone={() => setItemDialog(null)} />}
      </Dialog>
      <Dialog open={applyDialog !== null} onOpenChange={(o) => !o && setApplyDialog(null)}>
        {applyDialog && <ApplyForm key={applyDialog.id} routine={applyDialog} today={today} onDone={() => setApplyDialog(null)} />}
      </Dialog>
    </>
  )
}

function RoutineForm({ routine, weekStart, canRemind, onDone }: { routine?: Routine; weekStart: number; canRemind: boolean; onDone: () => void }) {
  const [form, setForm] = useState({
    name: routine?.name ?? "",
    daysOfWeek: routine?.daysOfWeek ?? [0, 1, 2, 3, 4, 5, 6],
    defaultStart: routine?.defaultStart.slice(0, 5) ?? "06:00",
    remind: routine?.remind ?? true,
  })
  const { pending, run } = useAction()
  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{routine ? "Edit routine" : "New routine"}</DialogTitle>
      </DialogHeader>
      <form
        id="routine-form"
        className="grid gap-4"
        onSubmit={async (e) => {
          e.preventDefault()
          const ok = await run(() => (routine ? updateRoutine(routine.id, form) : createRoutine(form)))
          if (ok) onDone()
        }}
      >
        <Field label="Name" htmlFor="routine-name">
          <Input id="routine-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Morning routine" autoFocus required />
        </Field>
        <Field label="Usually on">
          <DayPicker value={form.daysOfWeek} onChange={(daysOfWeek) => setForm({ ...form, daysOfWeek })} weekStart={weekStart} />
        </Field>
        <Field label="Usual start time" htmlFor="routine-start">
          <Input id="routine-start" type="time" value={form.defaultStart} onChange={(e) => setForm({ ...form, defaultStart: e.target.value })} required />
        </Field>
        {canRemind && (
          <label className="flex items-start justify-between gap-4 text-sm">
            <span>
              Remind me when it starts
              <span className="block text-xs text-muted-foreground">One nudge for the whole routine, on the devices you turned on. It covers the habits inside it too.</span>
            </span>
            <Switch checked={form.remind} onCheckedChange={(remind) => setForm({ ...form, remind })} aria-label="Remind me when it starts" />
          </label>
        )}
      </form>
      <DialogFooter>
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" form="routine-form" disabled={pending}>
          Save
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}

function ItemForm({ routineId, item, categories, habits, onDone }: { routineId: string; item?: RoutineItem; categories: Category[]; habits: Habit[]; onDone: () => void }) {
  const [form, setForm] = useState({
    title: item?.title ?? "",
    duration: String(item?.durationMin ?? 15),
    gap: String(item?.gapBeforeMin ?? 0),
    categoryId: item?.categoryId ?? null,
    habitId: item?.habitId ?? "",
  })
  const { pending, run } = useAction()
  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{item ? "Edit step" : "Add step"}</DialogTitle>
      </DialogHeader>
      <form
        id="item-form"
        className="grid gap-4"
        onSubmit={async (e) => {
          e.preventDefault()
          const payload = { title: form.title, durationMin: Number(form.duration), gapBeforeMin: Number(form.gap) || 0, categoryId: form.categoryId, habitId: form.habitId || null }
          const ok = await run(() => (item ? updateRoutineItem(item.id, payload) : addRoutineItem(routineId, payload)))
          if (ok) onDone()
        }}
      >
        <Field label="Step" htmlFor="item-title">
          <Input id="item-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Puja" autoFocus required />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Duration (min)" htmlFor="item-dur">
            <Input id="item-dur" type="number" min={1} max={1440} value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} required />
          </Field>
          <Field label="Gap before (min)" htmlFor="item-gap">
            <Input id="item-gap" type="number" min={0} max={1440} value={form.gap} onChange={(e) => setForm({ ...form, gap: e.target.value })} />
          </Field>
        </div>
        <Field label="Category" htmlFor="item-cat">
          <CategorySelect id="item-cat" categories={categories} value={form.categoryId} onChange={(categoryId) => setForm({ ...form, categoryId })} />
        </Field>
        {habits.length > 0 && (
          <Field label="Ticks off a habit" htmlFor="item-habit" hint="When you play the routine, finishing this step checks the habit off.">
            <NativeSelect id="item-habit" className="w-full" value={form.habitId} onChange={(e) => setForm({ ...form, habitId: e.target.value })}>
              <NativeSelectOption value="">None</NativeSelectOption>
              {habits.map((h) => (
                <NativeSelectOption key={h.id} value={h.id}>
                  {h.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
        )}
      </form>
      <DialogFooter>
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" form="item-form" disabled={pending}>
          Save
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}

function ApplyForm({ routine, today, onDone }: { routine: Routine; today: string; onDone: () => void }) {
  const [date, setDate] = useState(today)
  const [start, setStart] = useState(routine.defaultStart.slice(0, 5))
  const { pending, run } = useAction()
  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Apply “{routine.name}”</DialogTitle>
      </DialogHeader>
      <form
        id="apply-form"
        className="grid grid-cols-2 gap-3"
        onSubmit={async (e) => {
          e.preventDefault()
          const ok = await run(() => applyRoutine(routine.id, date, start), "Routine added to your planner")
          if (ok) onDone()
        }}
      >
        <Field label="Day" htmlFor="apply-date">
          <Input id="apply-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </Field>
        <Field label="Start at" htmlFor="apply-start">
          <Input id="apply-start" type="time" value={start} onChange={(e) => setStart(e.target.value)} required />
        </Field>
      </form>
      <DialogFooter>
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" form="apply-form" disabled={pending}>
          Add {routine.items.length} blocks
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}
