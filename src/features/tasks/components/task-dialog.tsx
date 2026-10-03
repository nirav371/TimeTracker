"use client"

import { useState } from "react"
import { CategorySelect, Field } from "@/components/shared"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { useAction } from "@/hooks/use-action"
import type { Category, Task } from "@/lib/types"
import { createTask, updateTask } from "../actions"

export const PRIORITIES = [
  { value: 1, label: "P1 · Urgent", color: "text-red-500" },
  { value: 2, label: "P2 · High", color: "text-orange-500" },
  { value: 3, label: "P3 · Normal", color: "text-sky-500" },
  { value: 4, label: "P4 · Someday", color: "text-muted-foreground" },
] as const

export type TaskDialogState = { task?: Task; dueDate?: string | null } | null

export function TaskDialog({ state, onClose, categories }: { state: TaskDialogState; onClose: () => void; categories: Category[] }) {
  return (
    <Dialog open={state !== null} onOpenChange={(open) => !open && onClose()}>
      {state && <TaskForm key={state.task?.id ?? "new"} state={state} onClose={onClose} categories={categories} />}
    </Dialog>
  )
}

function TaskForm({ state, onClose, categories }: { state: NonNullable<TaskDialogState>; onClose: () => void; categories: Category[] }) {
  const task = state.task
  const [form, setForm] = useState({
    title: task?.title ?? "",
    notes: task?.notes ?? "",
    categoryId: task?.categoryId ?? null,
    priority: task?.priority ?? 3,
    dueDate: task?.dueDate ?? state.dueDate ?? "",
    estimate: task?.estimateMinutes?.toString() ?? "",
  })
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }))
  const { pending, run } = useAction()

  async function save() {
    const payload = {
      title: form.title,
      notes: form.notes,
      categoryId: form.categoryId,
      priority: form.priority,
      dueDate: form.dueDate || null,
      estimateMinutes: form.estimate ? Number(form.estimate) : null,
    }
    const ok = await run(() => (task ? updateTask(task.id, payload) : createTask(payload)))
    if (ok) onClose()
  }

  return (
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{task ? "Edit task" : "New task"}</DialogTitle>
      </DialogHeader>
      <form
        id="task-form"
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <Field label="Title" htmlFor="task-title">
          <Input id="task-title" value={form.title} onChange={(e) => set({ title: e.target.value })} autoFocus required />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Category" htmlFor="task-cat">
            <CategorySelect id="task-cat" categories={categories} value={form.categoryId} onChange={(categoryId) => set({ categoryId })} />
          </Field>
          <Field label="Priority" htmlFor="task-pri">
            <NativeSelect id="task-pri" className="w-full" value={form.priority} onChange={(e) => set({ priority: Number(e.target.value) })}>
              {PRIORITIES.map((p) => (
                <NativeSelectOption key={p.value} value={p.value}>
                  {p.label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Due date" htmlFor="task-due">
            <Input id="task-due" type="date" value={form.dueDate} onChange={(e) => set({ dueDate: e.target.value })} />
          </Field>
          <Field label="Estimate (min)" htmlFor="task-est">
            <Input id="task-est" type="number" min={5} step={5} max={1440} value={form.estimate} onChange={(e) => set({ estimate: e.target.value })} />
          </Field>
        </div>
        <Field label="Notes" htmlFor="task-notes">
          <Textarea id="task-notes" rows={3} value={form.notes} onChange={(e) => set({ notes: e.target.value })} />
        </Field>
      </form>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" form="task-form" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}
