"use client"

import { useEffect, useId, useOptimistic, useRef, useState, type FocusEvent, type KeyboardEvent, type ReactNode } from "react"
import { DndContext, MouseSensor, TouchSensor, useDraggable, useDroppable, useSensor, useSensors, type Announcements, type DragEndEvent } from "@dnd-kit/core"
import { CSS } from "@dnd-kit/utilities"
import { toast } from "sonner"
import { ArrowRightLeft, Ellipsis, GripVertical } from "lucide-react"
import { useLayout } from "@/components/layout/layout-context"
import { categoryMap, CategoryTag } from "@/components/shared"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useAction } from "@/hooks/use-action"
import { moveToQuadrant, QUADRANTS, quadrantOf, quadrantStep, type QuadrantId } from "@/lib/priorities"
import { cn } from "@/lib/utils"
import type { Category, Task } from "@/lib/types"
import { updateTask } from "../actions"
import { dueLabel } from "./task-list"

const TONE: Record<QuadrantId, string> = {
  do: "ring-red-500/30",
  schedule: "ring-primary/45",
  limit: "ring-amber-500/30",
  later: "ring-foreground/10",
}

const INSTRUCTIONS = "To move a task, press Space or Enter to pick it up, the arrow keys to choose a quadrant, then Space or Enter to drop it there. Press Escape to cancel. The task's menu has Move to as well."

/**
 * The important/urgent matrix. Important means P1 or P2; urgent means due by
 * tomorrow. Drag a task to another quadrant (or use its menu, or the keyboard)
 * to change its importance or due date; anything that changes a date can be
 * undone.
 *
 * Keyboard moves are handled here rather than by dnd-kit's keyboard sensor,
 * which steps 25px at a time and scrolls the page on long pages.
 */
export function TaskMatrix({ tasks, categories, today }: { tasks: Task[]; categories: Category[]; today: string }) {
  const [list, apply] = useOptimistic(tasks, (state: Task[], u: { id: string; patch: Partial<Task> }) => state.map((t) => (t.id === u.id ? { ...t, ...u.patch } : t)))
  const [announcement, setAnnouncement] = useState("")
  // Keyboard move in progress: the task picked up and the quadrant it would land in.
  const [lifted, setLifted] = useState<{ id: string; over: QuadrantId } | null>(null)
  // After a keyboard drop the card re-mounts in its new quadrant; focus follows it.
  const [focusId, setFocusId] = useState<string | null>(null)
  const { run } = useAction()
  // A stable id keeps dnd-kit's generated aria ids the same on server and client.
  const dndId = useId()
  const phone = useLayout() === "phone"
  const cats = categoryMap(categories)
  const label = (q: QuadrantId) => QUADRANTS.find((x) => x.id === q)!.label

  function save(task: Task, patch: Partial<Task>) {
    const { title, notes, categoryId, priority, dueDate, estimateMinutes } = { ...task, ...patch }
    return updateTask(task.id, { title, notes, categoryId, priority, dueDate, estimateMinutes })
  }

  function move(task: Task, to: QuadrantId) {
    const patch = moveToQuadrant(task, to, today)
    if (Object.keys(patch).length === 0) return
    setAnnouncement(`${task.title} moved to ${label(to)}.`)
    run(async () => {
      apply({ id: task.id, patch })
      const result = await save(task, patch)
      if (result.ok && "dueDate" in patch) {
        const before = task.dueDate
        toast.success(patch.dueDate ? `“${task.title}” is now due today` : `Due date removed from “${task.title}”`, {
          // Long enough to read and reach the button (the default 4s is not).
          duration: 10_000,
          action: { label: "Undo", onClick: () => run(() => save({ ...task, ...patch }, { priority: task.priority, dueDate: before })) },
        })
      }
      return result
    })
  }

  function onHandleKey(e: KeyboardEvent, task: Task) {
    const here = quadrantOf(task, today)
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault()
      if (!lifted) {
        setLifted({ id: task.id, over: here })
        setAnnouncement(`Picked up ${task.title}, in ${label(here)}. Use the arrow keys to choose a quadrant, Space to drop, Escape to cancel.`)
      } else {
        setLifted(null)
        if (lifted.over === here) setAnnouncement(`${task.title} stays in ${label(here)}.`)
        else {
          setFocusId(task.id)
          move(task, lifted.over)
        }
      }
      return
    }
    if (!lifted || lifted.id !== task.id) return
    if (e.key === "Escape") {
      e.preventDefault()
      setLifted(null)
      setAnnouncement(`Moving ${task.title} cancelled. It stays in ${label(here)}.`)
      return
    }
    const to = quadrantStep(lifted.over, e.key, phone)
    if (e.key.startsWith("Arrow")) e.preventDefault()
    if (!to) return
    setLifted({ id: task.id, over: to })
    setAnnouncement(`${task.title} is over ${label(to)}.${to === here ? " That's where it is now." : ""}`)
  }

  function onHandleBlur(e: FocusEvent, task: Task) {
    if (focusId === task.id) setFocusId(null)
    // Leaving mid-move cancels: a move can change a due date, so it is never implicit.
    if (lifted?.id === task.id && e.relatedTarget) {
      setLifted(null)
      setAnnouncement(`Moving ${task.title} cancelled.`)
    }
  }

  const sensors = useSensors(useSensor(MouseSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }))
  const name = (id: string | number) => list.find((t) => t.id === id)?.title ?? "Task"
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${name(active.id)}.`,
    onDragOver: ({ active, over }) => (over ? `${name(active.id)} is over ${label(over.id as QuadrantId)}.` : `${name(active.id)} is not over a quadrant.`),
    onDragEnd: ({ active, over }) => (over ? `${name(active.id)} dropped in ${label(over.id as QuadrantId)}.` : `${name(active.id)} dropped.`),
    onDragCancel: ({ active }) => `Moving ${name(active.id)} cancelled.`,
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    const task = list.find((t) => t.id === active.id)
    if (task && over) move(task, over.id as QuadrantId)
  }

  return (
    <DndContext id={dndId} sensors={sensors} onDragEnd={onDragEnd} accessibility={{ announcements, screenReaderInstructions: { draggable: INSTRUCTIONS } }}>
      {!phone && (
        <div aria-hidden className="mb-2 grid grid-cols-[1.5rem_1fr_1fr] gap-4 text-center text-xs font-medium tracking-wider text-muted-foreground uppercase">
          <span />
          <span>Due by tomorrow</span>
          <span>Not due yet</span>
        </div>
      )}
      <div className={cn("grid gap-4", !phone && "grid-cols-[1.5rem_1fr_1fr]")}>
        {(["important", "not"] as const).map((row) => (
          <Row key={row} phone={phone} label={row === "important" ? "Important" : "Not important"}>
            {QUADRANTS.filter((q) => q.important === (row === "important"))
              .sort((a, b) => Number(b.urgent) - Number(a.urgent))
              .map((q) => (
                <Quadrant key={q.id} id={q.id} title={q.label} hint={q.hint} target={lifted?.over === q.id} phone={phone} count={list.filter((t) => quadrantOf(t, today) === q.id).length}>
                  {list
                    .filter((t) => quadrantOf(t, today) === q.id)
                    .map((t) => (
                      <MatrixCard
                        key={t.id}
                        task={t}
                        today={today}
                        category={cats.get(t.categoryId ?? "")}
                        phone={phone}
                        lifted={lifted?.id === t.id}
                        focus={focusId === t.id}
                        onKey={(e) => onHandleKey(e, t)}
                        onBlur={(e) => onHandleBlur(e, t)}
                        onMove={(to) => move(t, to)}
                      />
                    ))}
                </Quadrant>
              ))}
          </Row>
        ))}
      </div>
      <p className="sr-only" aria-live="assertive" aria-atomic>
        {announcement}
      </p>
    </DndContext>
  )
}

function Row({ phone, label, children }: { phone: boolean; label: string; children: ReactNode }) {
  if (phone) return <>{children}</>
  return (
    <>
      <span aria-hidden className="flex items-center justify-center text-xs font-medium tracking-wider text-muted-foreground uppercase [writing-mode:vertical-rl] rotate-180">
        {label}
      </span>
      {children}
    </>
  )
}

function Quadrant({ id, title, hint, count, target, phone, children }: { id: QuadrantId; title: string; hint: string; count: number; target: boolean; phone: boolean; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id })
  return (
    <section
      ref={setNodeRef}
      aria-labelledby={`q-${id}`}
      // Equal-height cells on the grid; stacked on the phone, only as tall as the content.
      className={cn("glass-surface flex flex-col gap-2 rounded-xl bg-card p-3 ring-1 transition-shadow", !phone && "min-h-44", TONE[id], (isOver || target) && "ring-2 ring-primary shadow-lg")}
    >
      <div>
        <h2 id={`q-${id}`} className="font-heading text-sm font-semibold">
          {title} <span className="font-normal text-muted-foreground">· {count}</span>
        </h2>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      <ul className="grid gap-1.5">{children}</ul>
      {count === 0 && <p className="mt-auto rounded-lg border border-dashed px-3 py-4 text-center text-xs text-muted-foreground">Drop a task here</p>}
    </section>
  )
}

function MatrixCard({
  task,
  today,
  category,
  phone,
  lifted,
  focus,
  onKey,
  onBlur,
  onMove,
}: {
  task: Task
  today: string
  category: Category | undefined
  phone: boolean
  lifted: boolean
  focus: boolean
  onKey: (e: KeyboardEvent) => void
  onBlur: (e: FocusEvent) => void
  onMove: (to: QuadrantId) => void
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, isDragging } = useDraggable({ id: task.id })
  const handleRef = useRef<HTMLButtonElement | null>(null)
  const due = dueLabel(task.dueDate, today)
  const here = quadrantOf(task, today)
  const active = isDragging || lifted
  useEffect(() => {
    if (focus) handleRef.current?.focus()
  }, [focus])
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), zIndex: isDragging ? 30 : undefined, position: "relative" }}
      className={cn("flex items-center gap-1.5 rounded-lg bg-background/60 py-1.5 pr-1 pl-0.5 ring-1 ring-foreground/8", active && "shadow-xl ring-2 ring-primary", phone && "min-h-12")}
    >
      <button
        type="button"
        ref={(el) => {
          setActivatorNodeRef(el)
          handleRef.current = el
        }}
        {...attributes}
        {...listeners}
        onKeyDown={onKey}
        onBlur={onBlur}
        aria-label={`Move ${task.title}`}
        aria-pressed={lifted}
        title="Drag to another quadrant (or focus and press Space)"
        className={cn(
          "inline-flex size-8 shrink-0 cursor-grab touch-manipulation items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing",
          phone && "size-11",
          active && "cursor-grabbing bg-primary/15 text-foreground",
        )}
      >
        <GripVertical className="size-4" />
      </button>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm">{task.title}</p>
        <p className="flex flex-wrap items-center gap-x-2 text-[11px] text-muted-foreground">
          <span>P{task.priority}</span>
          {due && <span className={cn(due.tone === "overdue" && "text-red-500", due.tone === "today" && "text-primary")}>{due.text}</span>}
          <CategoryTag category={category} />
        </p>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" className={cn(phone && "size-11")} aria-label={`Move ${task.title} to another quadrant`} />}>
          <Ellipsis />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-48">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Move to</DropdownMenuLabel>
            {QUADRANTS.filter((q) => q.id !== here).map((q) => (
              <DropdownMenuItem key={q.id} onClick={() => onMove(q.id)}>
                <ArrowRightLeft />
                {q.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  )
}
