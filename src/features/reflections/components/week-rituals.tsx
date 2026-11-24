"use client"

import { useState } from "react"
import { CalendarPlus, Hand, Leaf, Pin } from "lucide-react"
import { Field } from "@/components/shared"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useAction } from "@/hooks/use-action"
import { daysBetween, dateKey } from "@/lib/time"
import type { Task } from "@/lib/types"
import { letGoTask, updateTask } from "@/features/tasks/actions"
import { keepInSweep, saveWoop } from "../actions"

type Woop = { wish: string; outcome: string; obstacle: string; plan: string }

const WOOP_FIELDS: { key: keyof Woop; label: string; hint: string; placeholder: string }[] = [
  { key: "wish", label: "Wish", hint: "Something you want this week that's challenging but doable.", placeholder: "Finish the report draft" },
  { key: "outcome", label: "Outcome", hint: "The best thing about getting there. Picture it for a moment.", placeholder: "A calm Friday with nothing hanging over me" },
  { key: "obstacle", label: "Obstacle", hint: "What in you is most likely to get in the way?", placeholder: "I check messages first thing and lose the morning" },
  { key: "plan", label: "Plan", hint: "If the obstacle shows up, then what will you do?", placeholder: "If I reach for my phone, then I'll write one paragraph first" },
]

/** The week's WOOP: wish, outcome, obstacle, plan (Oettingen 2012). */
export function WoopCard({ weekStart, woop }: { weekStart: string; woop: Woop | null }) {
  const [form, setForm] = useState<Woop>(woop ?? { wish: "", outcome: "", obstacle: "", plan: "" })
  const { pending, run } = useAction()
  return (
    <Card>
      <CardHeader>
        <CardTitle>This week&apos;s WOOP</CardTitle>
        <CardDescription>Wish, Outcome, Obstacle, Plan. Five minutes that make a goal more likely to happen.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            run(() => saveWoop(weekStart, form), "WOOP saved")
          }}
        >
          {WOOP_FIELDS.map((f) => (
            <Field key={f.key} label={f.label} htmlFor={`woop-${f.key}`} hint={f.hint}>
              {f.key === "plan" || f.key === "outcome" ? (
                <Textarea id={`woop-${f.key}`} rows={2} value={form[f.key]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} placeholder={f.placeholder} maxLength={500} />
              ) : (
                <Input id={`woop-${f.key}`} value={form[f.key]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} placeholder={f.placeholder} maxLength={500} />
              )}
            </Field>
          ))}
          <Button type="submit" className="justify-self-start" disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

/**
 * The weekly "let it go" sweep: old tasks with no date, one at a time. Keep,
 * schedule, or let go on purpose. A shorter list is a lighter one.
 */
export function SweepCard({ weekStart, tasks, today, tz }: { weekStart: string; tasks: Task[]; today: string; tz: string }) {
  const [index, setIndex] = useState(0)
  const [scheduling, setScheduling] = useState(false)
  const [date, setDate] = useState(today)
  const [counts, setCounts] = useState({ kept: 0, scheduled: 0, letGo: 0 })
  const { pending, run } = useAction()
  const task = tasks[index]

  async function act(kind: keyof typeof counts, action: () => ReturnType<typeof keepInSweep>) {
    const ok = await run(action)
    if (!ok) return
    setCounts((c) => ({ ...c, [kind]: c[kind] + 1 }))
    setScheduling(false)
    setIndex((i) => i + 1)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Leaf className="size-4 text-primary" />
          Let it go
        </CardTitle>
        <CardDescription>Old tasks with no date, one at a time. Keep it, give it a day, or let it go on purpose.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        {!task ? (
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {index === 0
              ? "Nothing to sweep. Your list is current."
              : `All clear: ${counts.kept} kept, ${counts.scheduled} scheduled, ${counts.letGo} let go. Letting go of what you won't do frees the attention it was taking.`}
          </p>
        ) : (
          <>
            <div className="rounded-xl bg-muted/50 p-4" aria-live="polite">
              <p className="text-xs text-muted-foreground">
                {index + 1} of {tasks.length} · waiting {daysBetween(dateKey(task.createdAt, tz), today)} days
              </p>
              <p className="mt-1 font-medium">{task.title}</p>
              {task.notes && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{task.notes}</p>}
            </div>
            {scheduling ? (
              <div className="flex flex-wrap items-end gap-2">
                <Field label="Do it on" htmlFor="sweep-date">
                  <Input id="sweep-date" type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} />
                </Field>
                <Button
                  disabled={pending || !date}
                  onClick={() =>
                    act("scheduled", () => updateTask(task.id, { title: task.title, notes: task.notes, categoryId: task.categoryId, priority: task.priority, dueDate: date, estimateMinutes: task.estimateMinutes }))
                  }
                >
                  Schedule
                </Button>
                <Button variant="ghost" onClick={() => setScheduling(false)}>
                  Cancel
                </Button>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2" role="group" aria-label={`What to do with “${task.title}”`}>
                <Button variant="outline" disabled={pending} onClick={() => act("kept", () => keepInSweep(weekStart, task.id))}>
                  <Pin />
                  Keep
                </Button>
                <Button variant="outline" disabled={pending} onClick={() => setScheduling(true)}>
                  <CalendarPlus />
                  Give it a day
                </Button>
                <Button variant="secondary" disabled={pending} onClick={() => act("letGo", () => letGoTask(task.id, true))}>
                  <Hand />
                  Let it go
                </Button>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
