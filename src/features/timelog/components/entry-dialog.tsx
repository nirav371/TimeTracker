"use client"

import { useState } from "react"
import { Trash2 } from "lucide-react"
import { CategorySelect, Field } from "@/components/shared"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { useAction } from "@/hooks/use-action"
import { addDays, dateKey, formatClock, formatDuration, minutesOfDay, parseClock, zonedInstant } from "@/lib/time"
import type { Category, Task, TimeEntry } from "@/lib/types"
import { addEntry, deleteEntry, updateEntry } from "../actions"

export type EntryDialogState =
  | { mode: "edit"; entry: TimeEntry }
  | { mode: "new"; start?: Date; end?: Date; source?: "manual" | "gap"; title?: string; categoryId?: string | null; taskId?: string | null }
  | null

type Props = {
  state: EntryDialogState
  onClose: () => void
  /** The day being logged (yyyy-MM-dd), for new entries. */
  date: string
  tz: string
  categories: Category[]
  /** Open tasks you can link time to (it then counts toward the task's estimate). */
  tasks: Pick<Task, "id" | "title" | "categoryId">[]
  /** Titles you've used before, offered as you type. */
  suggestions: string[]
}

export function EntryDialog(props: Props) {
  const { state, onClose } = props
  return (
    <Dialog open={state !== null} onOpenChange={(open) => !open && onClose()}>
      {state && <EntryForm key={state.mode === "edit" ? state.entry.id : `new-${state.start?.getTime() ?? ""}`} {...props} state={state} />}
    </Dialog>
  )
}

function EntryForm({ state, onClose, date, tz, categories, tasks, suggestions }: Props & { state: NonNullable<EntryDialogState> }) {
  const entry = state.mode === "edit" ? state.entry : null
  const running = entry !== null && entry.endedAt === null
  // The calendar day the times are on: the entry's own start, or the day being logged.
  const day = entry ? dateKey(entry.startedAt, tz) : date
  const [form, setForm] = useState(() => {
    const clock = (d: Date) => formatClock(minutesOfDay(d, tz))
    const defaults = newEntryTimes(state, date, tz)
    return {
      title: entry?.title ?? (state.mode === "new" ? (state.title ?? "") : ""),
      categoryId: entry?.categoryId ?? (state.mode === "new" ? (state.categoryId ?? null) : null),
      taskId: entry?.taskId ?? (state.mode === "new" ? (state.taskId ?? null) : null),
      note: entry?.note ?? "",
      start: clock(entry?.startedAt ?? defaults.start),
      end: clock(entry?.endedAt ?? defaults.end),
      stillRunning: running,
    }
  })
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }))
  const { pending, run } = useAction()

  // Times are on `day`; an end at or before the start means it ran past midnight.
  const startAt = zonedInstant(day, parseClock(form.start), tz)
  const endMinutes = parseClock(form.end)
  const endAt = zonedInstant(endMinutes <= parseClock(form.start) ? addDays(day, 1) : day, endMinutes, tz)
  const minutes = Math.round((endAt.getTime() - startAt.getTime()) / 60_000)

  async function save() {
    const fields = { title: form.title, categoryId: form.categoryId, taskId: form.taskId, note: form.note }
    const ok = await run(() =>
      entry
        ? updateEntry(entry.id, { ...fields, startedAt: startAt.toISOString(), endedAt: form.stillRunning ? null : endAt.toISOString() })
        : addEntry({ ...fields, startedAt: startAt.toISOString(), endedAt: endAt.toISOString(), source: state.mode === "new" ? (state.source ?? "manual") : "manual" }),
      entry ? "Saved" : `Logged ${formatDuration(minutes)}`,
    )
    if (ok) onClose()
  }

  async function remove() {
    if (!entry || !confirm(`Delete “${entry.title}” from your log? This can't be undone.`)) return
    if (await run(() => deleteEntry(entry.id), "Deleted")) onClose()
  }

  const heading = entry ? (running ? "The running timer" : "Edit logged time") : state.mode === "new" && state.source === "gap" ? "Fill in this gap" : "Log time"

  return (
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{heading}</DialogTitle>
        <DialogDescription>{entry?.source === "timer" ? "Timed as it happened. Fix anything that's off." : "Add time you spent but didn't time. Best done while you still remember."}</DialogDescription>
      </DialogHeader>
      <form
        id="entry-form"
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <Field label="What" htmlFor="entry-title">
          <Input id="entry-title" list="entry-suggestions" value={form.title} onChange={(e) => set({ title: e.target.value })} maxLength={200} required autoFocus={!entry} />
          <datalist id="entry-suggestions">
            {suggestions.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Category" htmlFor="entry-cat">
            <CategorySelect id="entry-cat" categories={categories} value={form.categoryId} onChange={(categoryId) => set({ categoryId })} />
          </Field>
          <Field label="Task" htmlFor="entry-task" hint="Counts toward its estimate">
            <NativeSelect
              id="entry-task"
              className="w-full"
              value={form.taskId ?? ""}
              onChange={(e) => {
                const task = tasks.find((t) => t.id === e.target.value)
                set({ taskId: task?.id ?? null, categoryId: form.categoryId ?? task?.categoryId ?? null })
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
          <Field label="Started" htmlFor="entry-start">
            <Input id="entry-start" type="time" value={form.start} onChange={(e) => set({ start: e.target.value })} required />
          </Field>
          <Field label="Ended" htmlFor="entry-end" hint={!form.stillRunning && minutes > 0 ? `${formatDuration(minutes)}${endAt > zonedInstant(addDays(day, 1), 0, tz) ? ", past midnight" : ""}` : undefined}>
            <Input id="entry-end" type="time" value={form.end} onChange={(e) => set({ end: e.target.value })} disabled={form.stillRunning} required={!form.stillRunning} />
          </Field>
        </div>
        {running && (
          <label className="flex items-center justify-between gap-3 text-sm">
            Still running
            <Switch checked={form.stillRunning} onCheckedChange={(on) => set({ stillRunning: on })} aria-label="Still running" />
          </label>
        )}
        <Field label="Note" htmlFor="entry-note">
          <Textarea id="entry-note" rows={2} value={form.note} onChange={(e) => set({ note: e.target.value })} maxLength={4000} />
        </Field>
      </form>
      <DialogFooter className="sm:justify-between">
        {entry ? (
          <Button variant="ghost" className="text-destructive" onClick={remove} disabled={pending}>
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
          <Button type="submit" form="entry-form" disabled={pending || !form.title.trim() || (!form.stillRunning && minutes <= 0)}>
            {pending ? "Saving…" : "Save"}
          </Button>
        </div>
      </DialogFooter>
    </DialogContent>
  )
}

/** Sensible times for a new entry: the gap it fills, or the half hour before now (or 9–10 on another day). */
function newEntryTimes(state: NonNullable<EntryDialogState>, date: string, tz: string): { start: Date; end: Date } {
  if (state.mode === "new" && state.start && state.end) return { start: state.start, end: state.end }
  const now = new Date()
  if (dateKey(now, tz) === date) {
    const end = new Date(Math.floor(now.getTime() / 300_000) * 300_000)
    return { start: new Date(end.getTime() - 30 * 60_000), end }
  }
  return { start: zonedInstant(date, 9 * 60, tz), end: zonedInstant(date, 10 * 60, tz) }
}
