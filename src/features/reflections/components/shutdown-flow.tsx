"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowLeft, ArrowRight, CalendarArrowUp, CheckCircle2, Hand, Moon, Sparkles, Star, Undo2 } from "lucide-react"
import { CelebrateWhen } from "@/components/celebration"
import { useLayout } from "@/components/layout/layout-context"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { useAction } from "@/hooks/use-action"
import { isImportant } from "@/lib/priorities"
import { cn } from "@/lib/utils"
import type { Task } from "@/lib/types"
import { letGoTask, updateTask } from "@/features/tasks/actions"
import { setTop3 } from "@/features/top3/actions"
import { closeDay, saveGoodThings } from "../actions"

type Choice = "tomorrow" | "later" | "letGo"
type Step = "today" | "open" | "tomorrow" | "gratitude"

type Props = {
  today: string
  tomorrow: string
  done: Task[]
  top3: Task[]
  /** Open tasks that were meant for today: overdue, due today, in progress or in the Top 3. */
  stillOpen: Task[]
  /** Every open task, to pick tomorrow's Top 3 from. */
  open: Task[]
  tomorrowTop3: Task[]
  gratitudeOn: boolean
  goodThings: string[]
  closedAt: string | null
}

const CHOICES: { id: Choice; label: string; icon: typeof Moon }[] = [
  { id: "tomorrow", label: "Tomorrow", icon: CalendarArrowUp },
  { id: "later", label: "Later", icon: ArrowRight },
  { id: "letGo", label: "Let go", icon: Hand },
]

/**
 * The evening shutdown: credit what got done, give everything still open a
 * place (so it stops nagging, Masicampo & Baumeister 2011), pick tomorrow's
 * Top 3, note three good things, and close the day.
 */
export function ShutdownFlow({ today, tomorrow, done, top3, stillOpen, open, tomorrowTop3, gratitudeOn, goodThings, closedAt }: Props) {
  const steps: Step[] = ["today", ...(stillOpen.length ? (["open"] as const) : []), "tomorrow", ...(gratitudeOn ? (["gratitude"] as const) : [])]
  const [step, setStep] = useState(0)
  const [choices, setChoices] = useState<Record<string, Choice>>({})
  const [picks, setPicks] = useState<string[]>(() => tomorrowTop3.map((t) => t.id))
  const [good, setGood] = useState<string[]>(() => [0, 1, 2].map((i) => goodThings[i] ?? ""))
  const [closed, setClosed] = useState<"already" | "now" | null>(closedAt !== null ? "already" : null)
  const { run, pending } = useAction()
  const phone = useLayout() === "phone"
  const current = steps[step]

  const save = (t: Task, dueDate: string | null) =>
    updateTask(t.id, { title: t.title, notes: t.notes, categoryId: t.categoryId, priority: t.priority, dueDate, estimateMinutes: t.estimateMinutes })

  function choose(task: Task, choice: Choice) {
    const before = choices[task.id]
    if (before === choice) return undo(task)
    setChoices((c) => ({ ...c, [task.id]: choice }))
    run(async () => {
      if (before === "letGo") await letGoTask(task.id, false)
      if (choice === "letGo") return letGoTask(task.id, true)
      return save(task, choice === "tomorrow" ? tomorrow : null)
    })
  }

  function undo(task: Task) {
    const before = choices[task.id]
    setChoices((c) => {
      const next = { ...c }
      delete next[task.id]
      return next
    })
    run(() => (before === "letGo" ? letGoTask(task.id, false) : save(task, task.dueDate)))
  }

  // Tomorrow's candidates: what was just moved to tomorrow first, then important, then due soonest.
  const movedTomorrow = new Set(Object.entries(choices).filter(([, c]) => c === "tomorrow").map(([id]) => id))
  const candidates = open
    .filter((t) => choices[t.id] !== "letGo")
    .sort(
      (a, b) =>
        Number(movedTomorrow.has(b.id)) - Number(movedTomorrow.has(a.id)) ||
        Number(isImportant(b)) - Number(isImportant(a)) ||
        (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"),
    )
    .slice(0, 12)

  async function next() {
    if (current === "tomorrow") {
      const ok = await run(() => setTop3(tomorrow, picks))
      if (!ok) return
    }
    if (step < steps.length - 1) {
      setStep(step + 1)
      return
    }
    await finish()
  }

  async function finish() {
    const counts = {
      tomorrow: Object.values(choices).filter((c) => c === "tomorrow").length,
      later: Object.values(choices).filter((c) => c === "later").length,
      letGo: Object.values(choices).filter((c) => c === "letGo").length,
    }
    const ok = await run(async () => {
      if (gratitudeOn) {
        const saved = await saveGoodThings(today, good)
        if (!saved.ok) return saved
      }
      return closeDay(today, counts)
    })
    if (ok) setClosed("now")
  }

  if (closed) {
    return (
      <div className="mx-auto grid max-w-xl justify-items-center gap-4 py-10 text-center">
        <CelebrateWhen done={closed === "now"} message="Day closed. Rest well." />
        <span className="flex size-16 items-center justify-center rounded-full bg-primary/15 text-primary">
          <Moon className="size-7" />
        </span>
        <h2 className="font-heading text-2xl font-semibold">{closed === "now" ? "Day closed" : "Today is already closed"}</h2>
        <p className="max-w-sm text-sm text-muted-foreground">Everything has a place now. Whatever comes up tonight, note it in the inbox and let it wait for tomorrow.</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button nativeButton={false} render={<Link href="/today" />}>
            Back to Today
          </Button>
          {closed === "already" && (
            <Button variant="outline" onClick={() => setClosed(null)}>
              Go through it again
            </Button>
          )}
        </div>
      </div>
    )
  }

  const nav = (
    <div className={cn("flex items-center justify-between gap-2 pt-2", phone && "sticky bottom-24 rounded-2xl bg-background/80 p-2 backdrop-blur")}>
      <Button variant="ghost" size={phone ? "lg" : "default"} onClick={() => setStep(step - 1)} disabled={step === 0} className={cn(phone && "h-11")}>
        <ArrowLeft />
        Back
      </Button>
      <span className="text-xs text-muted-foreground">
        Step {step + 1} of {steps.length}
      </span>
      <Button size={phone ? "lg" : "default"} onClick={next} disabled={pending} className={cn(phone && "h-11")}>
        {step === steps.length - 1 ? "Close the day" : "Next"}
        {step === steps.length - 1 ? <Moon /> : <ArrowRight />}
      </Button>
    </div>
  )

  return (
    <div className="mx-auto grid max-w-xl gap-5">
      <ol aria-label="Steps" className="flex gap-1.5">
        {steps.map((s, i) => (
          <li key={s} aria-current={i === step ? "step" : undefined} className={cn("h-1.5 flex-1 rounded-full", i <= step ? "bg-primary" : "bg-muted")}>
            <span className="sr-only">{s}</span>
          </li>
        ))}
      </ol>

      {current === "today" && (
        <section aria-labelledby="s-today" className="grid gap-3">
          <h2 id="s-today" className="font-heading text-xl font-semibold">
            What got done
          </h2>
          {top3.length > 0 && (
            <p className="text-sm">
              Top 3: <span className="font-medium">{top3.filter((t) => t.status === "done").length} of {top3.length}</span> done.
            </p>
          )}
          {done.length === 0 ? (
            <p className="text-sm text-muted-foreground">No tasks ticked off today. That&apos;s all right: days are more than tasks.</p>
          ) : (
            <ul className="grid gap-1.5">
              {done.slice(0, 8).map((t) => (
                <li key={t.id} className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span className="truncate">{t.title}</span>
                </li>
              ))}
              {done.length > 8 && <li className="text-xs text-muted-foreground">and {done.length - 8} more</li>}
            </ul>
          )}
          <p className="text-sm text-muted-foreground">{done.length > 0 ? "That counts. Take a second to notice it." : ""}</p>
        </section>
      )}

      {current === "open" && (
        <section aria-labelledby="s-open" className="grid gap-3">
          <h2 id="s-open" className="font-heading text-xl font-semibold">
            Still open
          </h2>
          <p className="text-sm text-muted-foreground">Give each one a place, so it stops nagging tonight.</p>
          <ul className="grid gap-2">
            {stillOpen.map((t) => {
              const chosen = choices[t.id]
              return (
                <li key={t.id} className="grid gap-2 rounded-xl bg-card p-3 ring-1 ring-foreground/10">
                  <div className="flex items-center gap-2">
                    {isImportant(t) && <Star className="size-3.5 shrink-0 fill-amber-400 text-amber-500" aria-label="Important" />}
                    <span className={cn("min-w-0 flex-1 truncate text-sm font-medium", chosen === "letGo" && "text-muted-foreground line-through")}>{t.title}</span>
                    {chosen && (
                      <Button variant="ghost" size="sm" onClick={() => undo(t)} aria-label={`Undo for ${t.title}`}>
                        <Undo2 />
                        Undo
                      </Button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Where “${t.title}” goes`}>
                    {CHOICES.map(({ id, label, icon: Icon }) => (
                      <Button key={id} size={phone ? "lg" : "sm"} variant={chosen === id ? "default" : "outline"} aria-pressed={chosen === id} onClick={() => choose(t, id)} className={cn(phone && "h-11 flex-1")}>
                        <Icon />
                        {label}
                      </Button>
                    ))}
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {current === "tomorrow" && (
        <section aria-labelledby="s-tomorrow" className="grid gap-3">
          <h2 id="s-tomorrow" className="font-heading text-xl font-semibold">
            Tomorrow&apos;s Top 3
          </h2>
          <p className="text-sm text-muted-foreground">What would make tomorrow a good day? Up to three. You can change them in the morning.</p>
          {candidates.length === 0 ? (
            <p className="text-sm text-muted-foreground">No open tasks. Tomorrow starts clear.</p>
          ) : (
            <ul className="grid gap-1.5">
              {candidates.map((t) => {
                const picked = picks.includes(t.id)
                const full = picks.length >= 3 && !picked
                return (
                  <li key={t.id}>
                    <label className={cn("flex items-center gap-3 rounded-lg px-2 py-2 text-sm hover:bg-muted", phone && "min-h-12", full && "opacity-50")}>
                      <Checkbox checked={picked} disabled={full} onCheckedChange={(on) => setPicks((p) => (on ? [...p, t.id].slice(0, 3) : p.filter((id) => id !== t.id)))} aria-label={t.title} />
                      <span className="min-w-0 flex-1 truncate">{t.title}</span>
                      {movedTomorrow.has(t.id) && <span className="text-xs text-primary">moved to tomorrow</span>}
                    </label>
                  </li>
                )
              })}
            </ul>
          )}
          <p aria-live="polite" className="text-xs text-muted-foreground">
            {picks.length} of 3 picked
          </p>
        </section>
      )}

      {current === "gratitude" && (
        <section aria-labelledby="s-good" className="grid gap-3">
          <h2 id="s-good" className="flex items-center gap-2 font-heading text-xl font-semibold">
            <Sparkles className="size-5 text-primary" />
            Three good things
          </h2>
          <p className="text-sm text-muted-foreground">Small is fine: a good cup of tea counts. One is fine too.</p>
          {good.map((value, i) => (
            <Input
              key={i}
              value={value}
              onChange={(e) => setGood((g) => g.map((x, j) => (j === i ? e.target.value : x)))}
              placeholder={["Something that went well", "Someone who helped", "A small pleasure"][i]}
              aria-label={`Good thing ${i + 1}`}
              maxLength={200}
              className={cn(phone && "h-11 text-base")}
            />
          ))}
        </section>
      )}

      {nav}
    </div>
  )
}
