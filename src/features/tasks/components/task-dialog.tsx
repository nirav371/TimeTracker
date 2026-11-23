"use client"

import { useEffect, useState } from "react"
import { Lightbulb } from "lucide-react"
import { CategorySelect, Field } from "@/components/shared"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { useAction } from "@/hooks/use-action"
import { calibrate, estimateNudge, type EstimateSample } from "@/lib/priorities"
import type { Category, Task } from "@/lib/types"
import { formatDuration } from "@/lib/time"
import { createTask, updateTask } from "../actions"
import { estimateHistory } from "../calibration"

/** Priority is importance; urgency comes from the due date. P1 and P2 count as important. */
export const PRIORITIES = [
  { value: 1, label: "P1 · Most important", color: "text-red-500" },
  { value: 2, label: "P2 · Important", color: "text-orange-500" },
  { value: 3, label: "P3 · Normal", color: "text-sky-500" },
  { value: 4, label: "P4 · Someday", color: "text-muted-foreground" },
] as const

// Your estimate history, fetched once per session when a task dialog first opens.
let history: Promise<EstimateSample[]> | null = null
function useEstimateHistory() {
  const [samples, setSamples] = useState<EstimateSample[]>([])
  useEffect(() => {
    history ??= estimateHistory().catch(() => [])
    let live = true
    history.then((s) => live && setSamples(s))
    return () => {
      live = false
    }
  }, [])
  return samples
}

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
  // The outside view: how long tasks like this really took you (planning fallacy, Buehler 1994).
  const samples = useEstimateHistory()
  const estimate = Number(form.estimate) || 0
  // Nudge only a fresh guess: not a saved estimate left as it was, and not one
  // the nudge itself set (that would just suggest more, and more again).
  const [initialEstimate] = useState(form.estimate)
  const [adjusted, setAdjusted] = useState<string | null>(null)
  const fresh = form.estimate !== initialEstimate && form.estimate !== adjusted
  const nudge = fresh ? estimateNudge(estimate, calibrate(samples, form.categoryId)) : null
  // Listing the parts first makes estimates less optimistic (Kruger & Evans 2004).
  const listSteps = estimate >= 120 && !form.notes.trim()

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
            <Input id="task-est" type="number" min={5} step={5} max={1440} value={form.estimate} onChange={(e) => set({ estimate: e.target.value })} aria-describedby={nudge || listSteps ? "task-est-hint" : undefined} />
          </Field>
        </div>
        {(nudge || listSteps) && (
          <div id="task-est-hint" className="-mt-1 flex items-start gap-2 rounded-lg bg-primary/10 px-3 py-2 text-xs leading-relaxed">
            <Lightbulb className="mt-px size-3.5 shrink-0 text-primary" />
            <p className="min-w-0 flex-1">
              {nudge ? (
                <>
                  {nudge.text}{" "}
                  <button
                    type="button"
                    className="font-medium text-primary underline-offset-2 hover:underline"
                    onClick={() => {
                      set({ estimate: String(nudge.suggested) })
                      setAdjusted(String(nudge.suggested))
                      // This button goes away; keep focus where the value changed.
                      document.getElementById("task-est")?.focus()
                    }}
                  >
                    Use {formatDuration(nudge.suggested)}
                  </button>
                </>
              ) : (
                "Big task? List its steps in the notes first; people estimate more realistically that way."
              )}
            </p>
          </div>
        )}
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
