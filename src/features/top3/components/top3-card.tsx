"use client"

import { useMemo, useOptimistic, useState } from "react"
import { History, PartyPopper, Plus, Search, Star, Target, X } from "lucide-react"
import { SortableList } from "@/components/dnd/sortable-list"
import { CelebrateWhen } from "@/components/celebration"
import { useHaptics, useLayout } from "@/components/layout/layout-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { useAction } from "@/hooks/use-action"
import { isImportant } from "@/lib/priorities"
import { cn } from "@/lib/utils"
import type { Task } from "@/lib/types"
import { createTask, setTaskStatus } from "@/features/tasks/actions"
import { dueLabel } from "@/features/tasks/components/task-list"
import { setTop3 } from "../actions"

type Props = {
  date: string
  picked: Task[]
  /** Open tasks you could pick. */
  open: Task[]
  /** Yesterday's Top 3 left unfinished, to carry over in one tap. */
  carryOver: Task[]
}

/**
 * The three things that would make today a good day. Three, because working
 * memory holds about four (Cowan 2001); everything else waits in Tasks.
 */
export function Top3Card({ date, picked, open, carryOver }: Props) {
  const [list, setList] = useOptimistic(picked)
  const [picking, setPicking] = useState(false)
  const { run } = useAction()
  const buzz = useHaptics()
  const phone = useLayout() === "phone"
  const done = list.filter((t) => t.status === "done").length
  const allDone = list.length === 3 && done === 3

  function save(next: Task[], message?: string) {
    return run(async () => {
      setList(next)
      return setTop3(date, next.map((t) => t.id))
    }, message)
  }

  function toggle(task: Task, checked: boolean) {
    buzz(checked ? [12, 50, 20] : 8)
    run(async () => {
      setList(list.map((t) => (t.id === task.id ? { ...t, status: checked ? "done" : "todo" } : t)))
      return setTaskStatus(task.id, checked ? "done" : "todo")
    })
  }

  return (
    <Card id="top3" className="h-full scroll-mt-24">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Target className="size-4 text-primary" />
          Top 3 for today
        </CardTitle>
        <CardDescription>{list.length === 0 ? "What would make today a good day?" : `${done} of ${list.length} done`}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        <CelebrateWhen done={allDone} message="Top 3 done. Anything else today is a bonus." />
        {allDone && (
          <p className="flex items-center gap-2 rounded-lg bg-emerald-500/12 px-3 py-2 text-sm text-emerald-800 dark:text-emerald-300">
            <PartyPopper className="size-4" />
            Top 3 done. Anything else today is a bonus.
          </p>
        )}

        {list.length === 0 && carryOver.length > 0 && (
          <Button variant="outline" className={cn("justify-start", phone && "h-11")} onClick={() => save(carryOver.slice(0, 3), "Carried over from yesterday")}>
            <History />
            Carry over {carryOver.length === 1 ? "1 task" : `${Math.min(3, carryOver.length)} tasks`} from yesterday
          </Button>
        )}

        {list.length > 0 && (
          <SortableList
            as="ol"
            className="grid gap-1.5"
            items={list}
            name={(t) => t.title}
            onReorder={(ids) => save(ids.map((id) => list.find((t) => t.id === id)!))}
            renderItem={(t, { handle, index }) => (
              <div className={cn("flex items-center gap-2 rounded-lg bg-background/40 py-1.5 pr-1.5 pl-0.5 ring-1 ring-foreground/8", phone && "min-h-12")}>
                {handle}
                <span aria-hidden className="w-4 text-center font-heading text-sm font-semibold text-muted-foreground tabular-nums">
                  {index + 1}
                </span>
                <Checkbox
                  className={phone ? "size-6 after:-inset-2.5" : undefined}
                  checked={t.status === "done"}
                  onCheckedChange={(c) => toggle(t, c === true)}
                  aria-label={t.status === "done" ? `Mark “${t.title}” not done` : `Complete “${t.title}”`}
                />
                <span className={cn("min-w-0 flex-1 truncate text-sm font-medium", t.status === "done" && "text-muted-foreground line-through")}>{t.title}</span>
                <Button variant="ghost" size="icon-sm" className={cn(phone && "size-11")} aria-label={`Remove “${t.title}” from Top 3`} onClick={() => save(list.filter((x) => x.id !== t.id))}>
                  <X />
                </Button>
              </div>
            )}
          />
        )}

        {list.length < 3 && (
          <Button variant="ghost" className={cn("justify-start border border-dashed border-border text-muted-foreground", phone && "h-11")} onClick={() => setPicking(true)}>
            <Plus />
            {list.length === 0 ? "Pick your first priority" : "Add a priority"}
          </Button>
        )}
      </CardContent>
      <Picker
        open={picking}
        onClose={() => setPicking(false)}
        candidates={open.filter((t) => !list.some((p) => p.id === t.id))}
        today={date}
        onPick={(task) => {
          setPicking(false)
          save([...list, task].slice(0, 3))
        }}
        onCreate={async (title) => {
          setPicking(false)
          const created = await createTask({ title, dueDate: date, priority: 2 })
          if (created.ok) {
            const task = { id: created.data as string, title, status: "todo", priority: 2, dueDate: date } as Task
            await save([...list, task].slice(0, 3), "Added to your Top 3")
          }
        }}
      />
    </Card>
  )
}

function Picker({
  open,
  onClose,
  candidates,
  today,
  onPick,
  onCreate,
}: {
  open: boolean
  onClose: () => void
  candidates: Task[]
  today: string
  onPick: (task: Task) => void
  onCreate: (title: string) => void
}) {
  const [query, setQuery] = useState("")
  // Important and due-soon first: the likeliest picks at the top.
  const ranked = useMemo(() => {
    const q = query.trim().toLowerCase()
    return candidates
      .filter((t) => !q || t.title.toLowerCase().includes(q))
      .sort((a, b) => Number(isImportant(b)) - Number(isImportant(a)) || (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"))
      .slice(0, 30)
  }, [candidates, query])

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          onClose()
          setQuery("")
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Pick a priority</DialogTitle>
          <DialogDescription>Choose something that would make today count, or write a new one.</DialogDescription>
        </DialogHeader>
        <form
          className="relative"
          onSubmit={(e) => {
            e.preventDefault()
            if (ranked[0]) onPick(ranked[0])
            else if (query.trim()) onCreate(query.trim())
          }}
        >
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search tasks or type a new one" aria-label="Search tasks or type a new one" className="pl-9" autoFocus />
        </form>
        <ul aria-label="Open tasks" className="-mx-1 grid max-h-80 gap-0.5 overflow-y-auto px-1">
          {ranked.map((t) => {
            const due = dueLabel(t.dueDate, today)
            return (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => onPick(t)}
                  className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {isImportant(t) ? <Star className="size-4 shrink-0 fill-amber-400 text-amber-500" aria-label="Important" /> : <span className="size-4 shrink-0" />}
                  <span className="min-w-0 flex-1 truncate">{t.title}</span>
                  {due && <span className={cn("shrink-0 text-xs", due.tone === "overdue" ? "text-red-500" : "text-muted-foreground")}>{due.text}</span>}
                </button>
              </li>
            )
          })}
          {query.trim() && (
            <li>
              <button
                type="button"
                onClick={() => onCreate(query.trim())}
                className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm text-primary outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Plus className="size-4" />
                New task “{query.trim()}”
              </button>
            </li>
          )}
          {ranked.length === 0 && !query.trim() && <li className="px-2 py-6 text-center text-sm text-muted-foreground">No open tasks. Type to create one.</li>}
        </ul>
      </DialogContent>
    </Dialog>
  )
}
