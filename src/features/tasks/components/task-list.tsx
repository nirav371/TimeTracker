"use client"

import { useOptimistic, useState } from "react"
import { Bell, CalendarClock, Check, CircleDot, Star, Ellipsis, Flag, Pause, Pencil, Play, Plus, RotateCcw, Sun, Sunrise, Timer, Trash2 } from "lucide-react"
import { useLayout } from "@/components/layout/layout-context"
import { SwipeRow } from "@/components/swipe-row"
import { categoryMap, CategoryTag } from "@/components/shared"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useShell } from "@/components/layout/shell"
import { describeReminder, reminderPresets } from "@/lib/captures"
import { isImportant } from "@/lib/priorities"
import { remindAboutTask } from "@/features/captures/actions"
import { Input } from "@/components/ui/input"
import { useAction } from "@/hooks/use-action"
import { useNow } from "@/hooks/use-now"
import { cn } from "@/lib/utils"
import { addDays, formatDateLabel, formatDuration, minutesOfDay } from "@/lib/time"
import type { Category, Task, TaskStatus } from "@/lib/types"
import { BlockDialog, type BlockSeed } from "@/features/planner/components/block-dialog"
import { createTask, deleteTask, setTaskStatus, updateTask } from "../actions"
import { PRIORITIES, TaskDialog, type TaskDialogState } from "./task-dialog"

export function dueLabel(due: string | null, today: string): { text: string; tone: "overdue" | "today" | "normal" } | null {
  if (!due) return null
  if (due < today) return { text: `Overdue · ${formatDateLabel(due, { day: "numeric", month: "short" })}`, tone: "overdue" }
  if (due === today) return { text: "Today", tone: "today" }
  if (due === addDays(today, 1)) return { text: "Tomorrow", tone: "normal" }
  return { text: formatDateLabel(due), tone: "normal" }
}

type Props = {
  tasks: Task[]
  categories: Category[]
  today: string
  tz: string
  /** Open tasks offered in the block dialog's task picker. */
  openTasks: Task[]
  emptyText?: string
  /** Due date given to tasks added with the quick-add box (omit to hide it). */
  quickAddDue?: string | null
  compact?: boolean
}

export function TaskList({ tasks, categories, today, tz, openTasks, emptyText = "No tasks here.", quickAddDue, compact }: Props) {
  const [optimistic, setOptimisticStatus] = useOptimistic(tasks, (state: Task[], u: { id: string; status?: TaskStatus; priority?: number }) =>
    state.map((t) => (t.id === u.id ? { ...t, status: u.status ?? t.status, priority: u.priority ?? t.priority } : t)),
  )
  const [dialog, setDialog] = useState<TaskDialogState>(null)
  const [blockSeed, setBlockSeed] = useState<BlockSeed | null>(null)
  const [quick, setQuick] = useState("")
  const { pending, run } = useAction()
  const now = useNow()
  const cats = categoryMap(categories)
  // On the phone, rows swipe: right to complete, left to move to today (or tomorrow).
  const phone = useLayout() === "phone"
  const canRemind = useShell().enabled.includes("reminders")
  const presets = now ? reminderPresets(now, tz) : []

  /** The star: important (P2) or not (P3). P1 stays P1 when starred. */
  function toggleImportant(task: Task) {
    const priority = isImportant(task) ? 3 : 2
    const { title, notes, categoryId, dueDate, estimateMinutes } = task
    run(async () => {
      setOptimisticStatus({ id: task.id, priority })
      return updateTask(task.id, { title, notes, categoryId, priority, dueDate, estimateMinutes })
    })
  }

  function setDue(task: Task, dueDate: string) {
    const { title, notes, categoryId, priority, estimateMinutes } = task
    run(() => updateTask(task.id, { title, notes, categoryId, priority, estimateMinutes, dueDate }), dueDate === today ? "Moved to today" : "Moved to tomorrow")
  }

  function setStatus(task: Task, status: TaskStatus) {
    run(async () => {
      setOptimisticStatus({ id: task.id, status })
      return setTaskStatus(task.id, status)
    }, status === "done" ? "Task done" : undefined)
  }

  function schedule(task: Task) {
    const minute = now ? Math.ceil(minutesOfDay(now, tz) / 15) * 15 : 9 * 60
    const startMin = Math.min(minute, 23 * 60)
    setBlockSeed({
      date: today,
      startMin,
      endMin: startMin + (task.estimateMinutes ?? 30),
      title: task.title,
      categoryId: task.categoryId,
      taskId: task.id,
    })
  }

  return (
    <div className="grid gap-3">
      {quickAddDue !== undefined && (
        <form
          className="flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!quick.trim()) return
            const ok = await run(() => createTask({ title: quick, dueDate: quickAddDue }))
            if (ok) setQuick("")
          }}
        >
          <Input value={quick} onChange={(e) => setQuick(e.target.value)} placeholder="Add a task and press Enter" aria-label="New task title" />
          <Button type="submit" variant="outline" size="icon" aria-label="Add task" disabled={pending}>
            <Plus />
          </Button>
        </form>
      )}

      {optimistic.length === 0 ? (
        <p className="px-1 py-4 text-sm text-muted-foreground">{emptyText}</p>
      ) : (
        <ul className="divide-y rounded-lg ring-1 ring-foreground/10">
          {optimistic.map((task) => {
            const due = dueLabel(task.dueDate, today)
            const pri = PRIORITIES.find((p) => p.value === task.priority)
            const done = task.status === "done"
            return (
              <SwipeRow
                key={task.id}
                enabled={phone}
                className={cn("flex items-start gap-3 px-3", compact ? "py-2" : "py-2.5")}
                left={
                  done
                    ? { label: "Not done", icon: RotateCcw, color: "oklch(0.5 0.02 260)", onCommit: () => setStatus(task, "todo") }
                    : { label: "Done", icon: Check, color: "oklch(0.55 0.15 150)", onCommit: () => setStatus(task, "done") }
                }
                right={
                  done
                    ? undefined
                    : task.dueDate === today
                      ? { label: "Tomorrow", icon: Sunrise, color: "oklch(0.52 0.13 255)", onCommit: () => setDue(task, addDays(today, 1)) }
                      : { label: "Today", icon: Sun, color: "oklch(0.55 0.15 60)", onCommit: () => setDue(task, today) }
                }
              >
                <Checkbox
                  className="mt-0.5"
                  checked={done}
                  aria-label={done ? `Mark “${task.title}” not done` : `Complete “${task.title}”`}
                  onCheckedChange={(checked) => setStatus(task, checked ? "done" : "todo")}
                />
                <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setDialog({ task })}>
                  <p className={cn("truncate", done && "text-muted-foreground line-through")}>
                    {task.status === "doing" && <CircleDot className="mr-1 inline size-3.5 -translate-y-px text-primary" aria-label="In progress" />}
                    {task.title}
                  </p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                    {task.priority <= 2 && pri && (
                      <span className={cn("inline-flex items-center gap-1", pri.color)}>
                        <Flag className="size-3" />P{task.priority}
                      </span>
                    )}
                    <CategoryTag category={cats.get(task.categoryId ?? "")} />
                    {due && !done && (
                      <span className={cn(due.tone === "overdue" && "text-red-500", due.tone === "today" && "text-primary")}>{due.text}</span>
                    )}
                    {task.estimateMinutes && (
                      <span className="inline-flex items-center gap-1">
                        <Timer className="size-3" />
                        {formatDuration(task.estimateMinutes)}
                      </span>
                    )}
                  </div>
                </button>
                {!done && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    // A toggle keeps one name; aria-pressed says whether it's on.
                    aria-pressed={isImportant(task)}
                    aria-label={`Important: ${task.title}`}
                    title={isImportant(task) ? "Important" : "Mark important"}
                    onClick={() => toggleImportant(task)}
                  >
                    <Star className={isImportant(task) ? "fill-amber-400 text-amber-500" : "text-muted-foreground"} />
                  </Button>
                )}
                <DropdownMenu>
                  <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${task.title}`} />}>
                    <Ellipsis />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="min-w-44">
                    {!done &&
                      (task.status === "doing" ? (
                        <DropdownMenuItem onClick={() => setStatus(task, "todo")}>
                          <Pause />
                          Pause
                        </DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem onClick={() => setStatus(task, "doing")}>
                          <Play />
                          Start
                        </DropdownMenuItem>
                      ))}
                    {!done && (
                      <DropdownMenuItem onClick={() => schedule(task)}>
                        <CalendarClock />
                        Schedule time
                      </DropdownMenuItem>
                    )}
                    {!done && canRemind && presets.length > 0 && (
                      <DropdownMenuSub>
                        <DropdownMenuSubTrigger>
                          <Bell />
                          Remind me
                        </DropdownMenuSubTrigger>
                        <DropdownMenuSubContent className="min-w-52">
                          {presets.map((p) => (
                            <DropdownMenuItem
                              key={p.id}
                              onClick={() => run(() => remindAboutTask(task.id, p.at.toISOString()), `Reminder set for ${describeReminder(p.at, new Date(), tz).toLowerCase()}`)}
                            >
                              <span className="flex-1">{p.label}</span>
                              <span className="text-xs text-muted-foreground tabular-nums">{now && describeReminder(p.at, now, tz)}</span>
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuSubContent>
                      </DropdownMenuSub>
                    )}
                    <DropdownMenuItem onClick={() => setDialog({ task })}>
                      <Pencil />
                      Edit
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => {
                        if (confirm(`Delete “${task.title}”?`)) run(() => deleteTask(task.id), "Task deleted")
                      }}
                    >
                      <Trash2 />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </SwipeRow>
            )
          })}
        </ul>
      )}

      <TaskDialog state={dialog} onClose={() => setDialog(null)} categories={categories} />
      <BlockDialog seed={blockSeed} onClose={() => setBlockSeed(null)} tz={tz} categories={categories} tasks={openTasks} />
    </div>
  )
}
