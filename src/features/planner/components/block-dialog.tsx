"use client"

import { useMemo, useState } from "react"
import { TriangleAlert, Trash2 } from "lucide-react"
import { CategorySelect, Field } from "@/components/shared"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { useAction } from "@/hooks/use-action"
import { cn } from "@/lib/utils"
import { dateKey, formatClock, formatTime, minutesBetween, parseClock, zonedInstant } from "@/lib/time"
import type { BlockStatus, Category, Task, TimeBlock } from "@/lib/types"
import { createBlock, deleteBlock, updateBlock } from "../actions"

export type TaskOption = Pick<Task, "id" | "title" | "categoryId" | "estimateMinutes">

/** What to open the dialog with: an existing block, or defaults for a new one. */
export type BlockSeed =
  | { block: TimeBlock }
  | { block?: undefined; date: string; startMin: number; endMin: number; title?: string; categoryId?: string | null; taskId?: string | null }

export const STATUS_OPTIONS: { value: BlockStatus; label: string }[] = [
  { value: "planned", label: "Planned" },
  { value: "done", label: "Done" },
  { value: "partial", label: "Partial" },
  { value: "skipped", label: "Skipped" },
]

type Props = {
  seed: BlockSeed | null
  onClose: () => void
  tz: string
  categories: Category[]
  tasks: TaskOption[]
  /** Other blocks nearby, used to warn about overlaps. */
  blocks?: TimeBlock[]
}

export function BlockDialog(props: Props) {
  const key = !props.seed ? "closed" : props.seed.block ? props.seed.block.id : `${props.seed.date}-${props.seed.startMin}-${props.seed.taskId ?? ""}`
  return (
    <Dialog open={props.seed !== null} onOpenChange={(open) => !open && props.onClose()}>
      {props.seed && <BlockForm key={key} {...props} seed={props.seed} />}
    </Dialog>
  )
}

function BlockForm({ seed, onClose, tz, categories, tasks, blocks = [] }: Props & { seed: BlockSeed }) {
  const existing = seed.block
  const [form, setForm] = useState(() =>
    existing
      ? {
          title: existing.title,
          categoryId: existing.categoryId,
          taskId: existing.taskId,
          date: dateKey(existing.startsAt, tz),
          start: formatTime(existing.startsAt, tz),
          end: formatTime(existing.endsAt, tz),
          notes: existing.notes ?? "",
          status: existing.status,
          actual: existing.actualMinutes?.toString() ?? "",
        }
      : {
          title: seed.title ?? "",
          categoryId: seed.categoryId ?? null,
          taskId: seed.taskId ?? null,
          date: seed.date,
          start: formatClock(seed.startMin),
          end: formatClock(seed.endMin),
          notes: "",
          status: "planned" as BlockStatus,
          actual: "",
        },
  )
  const { pending, run } = useAction()
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }))

  const span = useMemo(() => {
    if (!form.date || !form.start || !form.end) return null
    const startMin = parseClock(form.start)
    let endMin = parseClock(form.end)
    if (endMin <= startMin) endMin += 24 * 60 // ends after midnight
    return { startsAt: zonedInstant(form.date, startMin, tz), endsAt: zonedInstant(form.date, endMin, tz) }
  }, [form.date, form.start, form.end, tz])

  const overlaps = span
    ? blocks.filter((b) => b.id !== existing?.id && b.status !== "skipped" && b.startsAt < span.endsAt && b.endsAt > span.startsAt)
    : []
  const plannedMinutes = span ? minutesBetween(span.startsAt, span.endsAt) : 0
  const showActual = form.status === "done" || form.status === "partial"

  async function save() {
    if (!span) return
    const payload = {
      title: form.title,
      categoryId: form.categoryId,
      taskId: form.taskId,
      notes: form.notes,
      status: form.status,
      actualMinutes: showActual && form.actual !== "" ? Number(form.actual) : null,
      startsAt: span.startsAt.toISOString(),
      endsAt: span.endsAt.toISOString(),
    }
    const ok = await run(() => (existing ? updateBlock(existing.id, payload) : createBlock(payload)))
    if (ok) onClose()
  }

  async function remove() {
    if (!existing) return
    const ok = await run(() => deleteBlock(existing.id), "Block deleted")
    if (ok) onClose()
  }

  return (
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{existing ? "Edit time block" : "New time block"}</DialogTitle>
      </DialogHeader>
      <form
        id="block-form"
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <Field label="What" htmlFor="block-title">
          <Input id="block-title" value={form.title} onChange={(e) => set({ title: e.target.value })} placeholder="e.g. Deep work, Puja, Gym" autoFocus required />
        </Field>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Field label="Date" htmlFor="block-date" className="col-span-2 sm:col-span-1">
            <Input id="block-date" type="date" value={form.date} onChange={(e) => set({ date: e.target.value })} required />
          </Field>
          <Field label="Start" htmlFor="block-start">
            <Input id="block-start" type="time" step={300} value={form.start} onChange={(e) => set({ start: e.target.value })} required />
          </Field>
          <Field label="End" htmlFor="block-end">
            <Input id="block-end" type="time" step={300} value={form.end} onChange={(e) => set({ end: e.target.value })} required />
          </Field>
        </div>
        {overlaps.length > 0 && (
          <p className="flex items-start gap-2 rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-400">
            <TriangleAlert className="mt-px size-3.5 shrink-0" />
            Overlaps with {overlaps.map((b) => `“${b.title}”`).join(", ")}.
          </p>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Category" htmlFor="block-cat">
            <CategorySelect id="block-cat" categories={categories} value={form.categoryId} onChange={(categoryId) => set({ categoryId })} />
          </Field>
          <Field label="Task" htmlFor="block-task">
            <NativeSelect
              id="block-task"
              className="w-full"
              value={form.taskId ?? ""}
              onChange={(e) => {
                const task = tasks.find((t) => t.id === e.target.value)
                set({
                  taskId: task?.id ?? null,
                  title: form.title || task?.title || "",
                  categoryId: form.categoryId ?? task?.categoryId ?? null,
                })
              }}
            >
              <NativeSelectOption value="">None</NativeSelectOption>
              {tasks.map((t) => (
                <NativeSelectOption key={t.id} value={t.id}>
                  {t.title}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
        </div>
        <Field label="Notes" htmlFor="block-notes">
          <Textarea id="block-notes" rows={2} value={form.notes} onChange={(e) => set({ notes: e.target.value })} />
        </Field>
        <div className="grid gap-2">
          <span className="text-sm font-medium">How did it go?</span>
          <div className="grid grid-cols-4 gap-1 rounded-lg bg-muted p-1" role="radiogroup" aria-label="Status">
            {STATUS_OPTIONS.map((o) => (
              <button
                key={o.value}
                type="button"
                role="radio"
                aria-checked={form.status === o.value}
                onClick={() => set({ status: o.value })}
                className={cn(
                  "rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition-colors",
                  form.status === o.value && "bg-background text-foreground shadow-sm",
                )}
              >
                {o.label}
              </button>
            ))}
          </div>
          {showActual && (
            <Field label="Actual minutes" htmlFor="block-actual" hint={`Leave empty to use ${form.status === "done" ? plannedMinutes : Math.round(plannedMinutes / 2)} min.`}>
              <Input id="block-actual" type="number" min={0} max={1440} value={form.actual} onChange={(e) => set({ actual: e.target.value })} />
            </Field>
          )}
        </div>
      </form>
      <DialogFooter className="sm:justify-between">
        {existing ? (
          <Button variant="destructive" onClick={remove} disabled={pending}>
            <Trash2 />
            Delete
          </Button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="block-form" disabled={pending || !span}>
            {pending ? "Saving…" : "Save"}
          </Button>
        </div>
      </DialogFooter>
    </DialogContent>
  )
}
