"use client"

import { useState } from "react"
import { CategorySelect, Field } from "@/components/shared"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { useAction } from "@/hooks/use-action"
import type { Category, Habit } from "@/lib/types"
import { createHabit, updateHabit } from "../actions"
import { DayPicker } from "@/components/day-picker"

const COLORS = ["#10b981", "#0ea5e9", "#6366f1", "#f59e0b", "#ec4899", "#ef4444", "#8b5cf6", "#14b8a6"]

export type HabitDialogState = { habit?: Habit } | null

export function HabitDialog({ state, onClose, categories, weekStart }: { state: HabitDialogState; onClose: () => void; categories: Category[]; weekStart: number }) {
  return (
    <Dialog open={state !== null} onOpenChange={(open) => !open && onClose()}>
      {state && <HabitForm key={state.habit?.id ?? "new"} habit={state.habit} onClose={onClose} categories={categories} weekStart={weekStart} />}
    </Dialog>
  )
}

function HabitForm({ habit, onClose, categories, weekStart }: { habit?: Habit; onClose: () => void; categories: Category[]; weekStart: number }) {
  const [form, setForm] = useState({
    name: habit?.name ?? "",
    categoryId: habit?.categoryId ?? null,
    color: habit?.color ?? COLORS[0],
    daysOfWeek: habit?.daysOfWeek ?? [0, 1, 2, 3, 4, 5, 6],
    target: String(habit?.targetPerDay ?? 1),
    unit: habit?.unit ?? "",
  })
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }))
  const { pending, run } = useAction()

  async function save() {
    const payload = {
      name: form.name,
      categoryId: form.categoryId,
      color: form.color,
      daysOfWeek: form.daysOfWeek,
      targetPerDay: Number(form.target) || 1,
      unit: form.unit,
    }
    const ok = await run(() => (habit ? updateHabit(habit.id, payload) : createHabit(payload)))
    if (ok) onClose()
  }

  return (
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{habit ? "Edit habit" : "New habit"}</DialogTitle>
      </DialogHeader>
      <form
        id="habit-form"
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <Field label="Habit" htmlFor="habit-name">
          <Input id="habit-name" value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Read, Meditate, Drink water" autoFocus required />
        </Field>
        <Field label="Repeat on">
          <DayPicker value={form.daysOfWeek} onChange={(daysOfWeek) => set({ daysOfWeek })} weekStart={weekStart} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Daily target" htmlFor="habit-target" hint="1 = simple yes/no">
            <Input id="habit-target" type="number" min={1} max={1000} value={form.target} onChange={(e) => set({ target: e.target.value })} />
          </Field>
          <Field label="Unit" htmlFor="habit-unit" hint="Optional, e.g. glasses">
            <Input id="habit-unit" value={form.unit} onChange={(e) => set({ unit: e.target.value })} maxLength={30} />
          </Field>
        </div>
        <Field label="Category" htmlFor="habit-cat">
          <CategorySelect id="habit-cat" categories={categories} value={form.categoryId} onChange={(categoryId) => set({ categoryId })} />
        </Field>
        <Field label="Color">
          <div className="flex flex-wrap gap-2">
            {COLORS.map((color) => (
              <button
                key={color}
                type="button"
                aria-label={`Color ${color}`}
                aria-pressed={form.color === color}
                onClick={() => set({ color })}
                className="size-7 rounded-full ring-offset-2 ring-offset-background aria-pressed:ring-2 aria-pressed:ring-foreground"
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        </Field>
      </form>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" form="habit-form" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}
