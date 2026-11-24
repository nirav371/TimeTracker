"use client"

import { useState } from "react"
import { CategorySelect, Field } from "@/components/shared"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { useAction } from "@/hooks/use-action"
import { cn } from "@/lib/utils"
import type { Category, Habit } from "@/lib/types"
import { createHabit, updateHabit } from "../actions"
import { DayPicker } from "@/components/day-picker"

const COLORS = ["#1baf7a", "#eda100", "#e87ba4", "#008300", "#4a3aa7", "#e34948", "#2a78d6", "#eb6834"]
/** Small enough to do on a bad day. */
const TINY_IDEAS = ["Just 2 minutes", "One page", "One push-up", "Only get ready"]

type CueKind = "none" | "habit" | "moment"

export type HabitDialogState = { habit?: Habit } | null

type Props = {
  state: HabitDialogState
  onClose: () => void
  categories: Category[]
  weekStart: number
  /** Other habits, to stack a new one after. */
  habits: Habit[]
  /** When–then plans switched on. */
  cuesOn: boolean
  /** Reminders on: a time brings a nudge. */
  nudgesOn?: boolean
}

export function HabitDialog(props: Props) {
  const { state, onClose } = props
  return (
    <Dialog open={state !== null} onOpenChange={(open) => !open && onClose()}>
      {state && <HabitForm key={state.habit?.id ?? "new"} {...props} habit={state.habit} />}
    </Dialog>
  )
}

function HabitForm({ habit, onClose, categories, weekStart, habits, cuesOn, nudgesOn = false }: Omit<Props, "state"> & { habit?: Habit }) {
  const [form, setForm] = useState({
    name: habit?.name ?? "",
    categoryId: habit?.categoryId ?? null,
    color: habit?.color ?? COLORS[0],
    daysOfWeek: habit?.daysOfWeek ?? [0, 1, 2, 3, 4, 5, 6],
    target: String(habit?.targetPerDay ?? 1),
    unit: habit?.unit ?? "",
    tiny: habit?.tinyVersion ?? "",
    cueKind: (habit?.anchorHabitId ? "habit" : habit?.cue ? "moment" : "none") as CueKind,
    anchorHabitId: habit?.anchorHabitId ?? "",
    cue: habit?.cue ?? "",
    cueTime: habit?.cueTime?.slice(0, 5) ?? "",
  })
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }))
  const { pending, run } = useAction()
  const others = habits.filter((h) => h.id !== habit?.id && !h.archived)
  const anchor = others.find((h) => h.id === form.anchorHabitId)

  // "After I pour my coffee, I will meditate." (Gollwitzer's when–then form)
  const what = (form.name.trim() || "do it").toLowerCase()
  const around = form.cueTime ? ` (around ${form.cueTime})` : ""
  const plan =
    form.cueKind === "habit" && anchor
      ? `After ${anchor.name.toLowerCase()}, I will ${what}${around}.`
      : form.cueKind === "moment" && form.cue.trim()
        ? `After I ${form.cue.trim().replace(/^i /i, "")}, I will ${what}${around}.`
        : null

  async function save() {
    const payload = {
      name: form.name,
      categoryId: form.categoryId,
      color: form.color,
      daysOfWeek: form.daysOfWeek,
      targetPerDay: Number(form.target) || 1,
      unit: form.unit,
      tinyVersion: form.tiny,
      // With When–then plans off, the cue is left as it is.
      ...(cuesOn
        ? {
            anchorHabitId: form.cueKind === "habit" && form.anchorHabitId ? form.anchorHabitId : null,
            cue: form.cueKind === "moment" ? form.cue : null,
            cueTime: form.cueKind !== "none" && form.cueTime ? form.cueTime : null,
          }
        : {}),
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

        <Field label="Start tiny" htmlFor="habit-tiny" hint="The smallest version you'd still do on a bad day. It still counts.">
          <Input id="habit-tiny" value={form.tiny} onChange={(e) => set({ tiny: e.target.value })} placeholder="e.g. 2 minutes, one page" maxLength={120} />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Tiny version ideas">
            {TINY_IDEAS.map((idea) => (
              <button
                key={idea}
                type="button"
                onClick={() => set({ tiny: idea })}
                className="rounded-full border px-2.5 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {idea}
              </button>
            ))}
          </div>
        </Field>

        {cuesOn && (
          <fieldset className="grid gap-2.5">
            <legend className="mb-1 text-sm font-medium">When</legend>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1" role="group" aria-label="What starts this habit">
              {(
                [
                  ["none", "No cue"],
                  ["habit", "After a habit"],
                  ["moment", "After a moment"],
                ] as const
              ).map(([kind, label]) => (
                <button
                  key={kind}
                  type="button"
                  aria-pressed={form.cueKind === kind}
                  disabled={kind === "habit" && others.length === 0}
                  onClick={() => set({ cueKind: kind })}
                  className={cn(
                    "rounded-md px-2 py-1.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40",
                    form.cueKind === kind ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            {form.cueKind === "habit" && (
              <NativeSelect aria-label="After which habit" className="w-full" value={form.anchorHabitId} onChange={(e) => set({ anchorHabitId: e.target.value })}>
                <NativeSelectOption value="">Choose a habit…</NativeSelectOption>
                {others.map((h) => (
                  <NativeSelectOption key={h.id} value={h.id}>
                    {h.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            )}
            {form.cueKind === "moment" && (
              <div className="flex items-center gap-2">
                <span className="shrink-0 text-sm text-muted-foreground">After I</span>
                <Input aria-label="After I…" value={form.cue} onChange={(e) => set({ cue: e.target.value })} placeholder="pour my morning coffee" maxLength={200} />
              </div>
            )}
            {form.cueKind !== "none" && (
              <div className="flex items-center gap-2">
                <label htmlFor="habit-cue-time" className="shrink-0 text-sm text-muted-foreground">
                  Around
                </label>
                <Input id="habit-cue-time" type="time" className="w-32" value={form.cueTime} onChange={(e) => set({ cueTime: e.target.value })} />
                <span className="text-xs text-muted-foreground">{nudgesOn ? "optional · brings a nudge while it's new" : "optional"}</span>
              </div>
            )}
            <p aria-live="polite" className="min-h-5 text-xs text-muted-foreground">
              {plan ? <span className="font-medium text-foreground">{plan}</span> : form.cueKind === "none" ? "Tying a habit to something you already do makes it far easier to remember." : null}
            </p>
          </fieldset>
        )}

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
