"use client"

import { useEffect, useOptimistic, useRef, useState, type PointerEvent as ReactPointerEvent } from "react"
import { useRouter } from "next/navigation"
import { useHaptics } from "@/components/layout/layout-context"
import { Check, CircleSlash, GripVertical, Plus, CircleDashed } from "lucide-react"
import { categoryMap, CategoryTag } from "@/components/shared"
import { Button } from "@/components/ui/button"
import { useAction } from "@/hooks/use-action"
import { useNow } from "@/hooks/use-now"
import { cn } from "@/lib/utils"
import { addDays, dateKey, formatClock, formatDateLabel, formatDuration, minutesOfDay, zonedInstant } from "@/lib/time"
import type { Category, TimeBlock } from "@/lib/types"
import { moveBlock, scheduleTask } from "../actions"
import { layoutColumn, type PlacedBlock } from "../layout"
import { BlockDialog, type BlockSeed, type TaskOption } from "./block-dialog"

const HOUR_PX = 56
const PX_PER_MIN = HOUR_PX / 60
const SNAP = 15
const TASK_MIME = "application/x-task-id"

type Props = {
  view: "day" | "week"
  dates: string[]
  today: string
  tz: string
  dayStartHour: number
  dayEndHour: number
  blocks: TimeBlock[]
  categories: Category[]
  tasks: TaskOption[]
  unscheduled: TaskOption[]
  /** Phone day view: swipe sideways to these days. */
  swipe?: { prev: string; next: string }
}

type Move = { id: string; startsAt: Date; endsAt: Date }

export function PlannerBoard({ view, dates, today, tz, dayStartHour, dayEndHour, blocks, categories, tasks, unscheduled, swipe }: Props) {
  const router = useRouter()
  const swipeStart = useRef<{ x: number; y: number } | null>(null)
  const [optimistic, applyMove] = useOptimistic(blocks, (state: TimeBlock[], m: Move) =>
    state.map((b) => (b.id === m.id ? { ...b, startsAt: m.startsAt, endsAt: m.endsAt } : b)),
  )
  const [seed, setSeed] = useState<BlockSeed | null>(null)
  const [announcement, setAnnouncement] = useState("")
  // Where a dragged task would land, shown as a dashed slot while dragging.
  const [dropAt, setDropAt] = useState<{ date: string; startMin: number } | null>(null)
  const [dragged, setDragged] = useState<TaskOption | null>(null)
  const { run } = useAction()
  const now = useNow()
  const cats = categoryMap(categories)

  const visibleStart = dayStartHour * 60
  const visibleEnd = dayEndHour * 60
  const height = (visibleEnd - visibleStart) * PX_PER_MIN
  const hours = Array.from({ length: dayEndHour - dayStartHour }, (_, i) => dayStartHour + i)

  function slotFromY(y: number) {
    const min = visibleStart + Math.floor(y / PX_PER_MIN / SNAP) * SNAP
    return Math.min(Math.max(min, visibleStart), visibleEnd - SNAP)
  }

  function commit(m: Move, opts?: { announce?: string; refocus?: boolean }) {
    run(async () => {
      applyMove(m)
      return moveBlock(m.id, m.startsAt.toISOString(), m.endsAt.toISOString())
    })
    if (opts?.announce) setAnnouncement(opts.announce)
    // A block moved to another day is a new element: put focus back on it.
    if (opts?.refocus) requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-block-id="${m.id}"]`)?.focus())
  }

  function nextFreeSlot(): { date: string; startMin: number } {
    const date = dates.includes(today) ? today : dates[0]
    if (date === today && now) {
      const m = Math.ceil(minutesOfDay(now, tz) / SNAP) * SNAP
      if (m < visibleEnd) return { date, startMin: Math.max(m, visibleStart) }
    }
    return { date, startMin: visibleStart + 60 }
  }

  return (
    <div className="flex gap-4">
      <div
        className="min-w-0 flex-1 overflow-x-auto rounded-xl bg-card ring-1 ring-foreground/10"
        onTouchStart={(e) => {
          // Swipes that start on a block belong to the block (long-press drag), not to the day.
          if (!swipe || e.touches.length !== 1 || (e.target as HTMLElement).closest("[data-block-id]")) return
          swipeStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
        }}
        onTouchEnd={(e) => {
          const s0 = swipeStart.current
          swipeStart.current = null
          if (!swipe || !s0) return
          const t = e.changedTouches[0]
          const dx = t.clientX - s0.x
          const dy = t.clientY - s0.y
          // A clear sideways swipe changes the day; anything more vertical is a scroll.
          if (Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy) * 2) router.push(dx < 0 ? swipe.next : swipe.prev)
        }}
      >
        <div className={cn(view === "week" && "min-w-[760px]")}>
          {/* Column headers */}
          <div className="sticky top-0 z-10 flex border-b bg-card">
            <div className="w-14 shrink-0" />
            {dates.map((d) => (
              <div key={d} className={cn("flex-1 border-l px-2 py-2 text-center text-xs font-medium", d === today && "text-primary")}>
                {formatDateLabel(d)}
              </div>
            ))}
          </div>
          <div className="flex">
            {/* Hour gutter */}
            <div className="relative w-14 shrink-0" style={{ height }}>
              {hours.map((h, i) => (
                <span key={h} className="absolute right-2 -translate-y-1/2 text-[11px] text-muted-foreground tabular-nums" style={{ top: i * HOUR_PX }}>
                  {i === 0 ? "" : formatClock(h * 60)}
                </span>
              ))}
            </div>
            {dates.map((date, dayIndex) => {
              const colStart = zonedInstant(date, 0, tz)
              const colEnd = zonedInstant(addDays(date, 1), 0, tz)
              const placed = layoutColumn(optimistic, colStart, colEnd).filter((p) => p.endMin > visibleStart && p.startMin < visibleEnd)
              const nowMin = now && dateKey(now, tz) === date ? minutesOfDay(now, tz) : null
              return (
                <div
                  key={date}
                  className="relative flex-1 border-l"
                  style={{ height }}
                  onClick={(e) => {
                    if (e.target !== e.currentTarget) return
                    const startMin = slotFromY(e.nativeEvent.offsetY)
                    setSeed({ date, startMin, endMin: startMin + 60 })
                  }}
                  onDragOver={(e) => {
                    if (!e.dataTransfer.types.includes(TASK_MIME)) return
                    e.preventDefault()
                    const startMin = slotFromY(e.clientY - e.currentTarget.getBoundingClientRect().top)
                    if (dropAt?.date !== date || dropAt.startMin !== startMin) setDropAt({ date, startMin })
                  }}
                  onDragLeave={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node)) setDropAt(null)
                  }}
                  onDrop={(e) => {
                    setDropAt(null)
                    const taskId = e.dataTransfer.getData(TASK_MIME)
                    if (!taskId) return
                    e.preventDefault()
                    const rect = e.currentTarget.getBoundingClientRect()
                    const startMin = slotFromY(e.clientY - rect.top)
                    run(() => scheduleTask(taskId, zonedInstant(date, startMin, tz).toISOString()), "Task scheduled")
                  }}
                >
                  {hours.map((h, i) => (
                    <div key={h} className="pointer-events-none absolute inset-x-0 border-t border-border/70" style={{ top: i * HOUR_PX }}>
                      <div className="absolute inset-x-0 border-t border-dashed border-border/40" style={{ top: HOUR_PX / 2 }} />
                    </div>
                  ))}
                  {placed.map((p) => (
                    <BlockCard
                      key={p.block.id}
                      placed={p}
                      color={cats.get(p.block.categoryId ?? "")?.color ?? "#94a3b8"}
                      top={(Math.max(p.startMin, visibleStart) - visibleStart) * PX_PER_MIN}
                      bottom={(Math.min(p.endMin, visibleEnd) - visibleStart) * PX_PER_MIN}
                      canShiftDays={view === "week"}
                      dayIndex={dayIndex}
                      dayCount={dates.length}
                      tz={tz}
                      onOpen={() => setSeed({ block: p.block })}
                      onCommit={commit}
                    />
                  ))}
                  {dropAt?.date === date && (
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-x-1 z-10 rounded-md border-2 border-dashed border-primary bg-primary/10 px-1.5 py-0.5 text-[11px] font-medium text-primary tabular-nums"
                      style={{ top: (dropAt.startMin - visibleStart) * PX_PER_MIN, height: Math.max(SNAP, dragged?.estimateMinutes ?? 30) * PX_PER_MIN }}
                    >
                      {formatClock(dropAt.startMin)} · {dragged?.title}
                    </div>
                  )}
                  {nowMin !== null && nowMin >= visibleStart && nowMin <= visibleEnd && (
                    <div className="pointer-events-none absolute inset-x-0 z-[5] border-t-2 border-red-500" style={{ top: (nowMin - visibleStart) * PX_PER_MIN }}>
                      <span className="absolute -top-[5px] -left-[5px] size-2 rounded-full bg-red-500" />
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <aside className="hidden w-60 shrink-0 lg:block">
        <div className="sticky top-6 rounded-xl bg-card p-3 ring-1 ring-foreground/10">
          <p className="mb-1 text-sm font-medium">Unscheduled tasks</p>
          <p className="mb-3 text-xs text-muted-foreground">Drag onto the grid, or press + for the next free slot.</p>
          <ul className="grid gap-1.5">
            {unscheduled.map((t) => (
              <li
                key={t.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData(TASK_MIME, t.id)
                  e.dataTransfer.effectAllowed = "copy"
                  setDragged(t)
                }}
                onDragEnd={() => {
                  setDragged(null)
                  setDropAt(null)
                }}
                className="group flex cursor-grab items-center gap-1.5 rounded-lg border bg-background px-2 py-1.5 text-sm active:cursor-grabbing"
              >
                <GripVertical className="size-3.5 shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <p className="truncate">{t.title}</p>
                  <div className="flex items-center gap-2">
                    <CategoryTag category={cats.get(t.categoryId ?? "")} />
                    <span className="text-xs text-muted-foreground">{formatDuration(t.estimateMinutes ?? 30)}</span>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Schedule ${t.title}`}
                  onClick={() => {
                    const slot = nextFreeSlot()
                    setSeed({ ...slot, endMin: slot.startMin + (t.estimateMinutes ?? 30), title: t.title, categoryId: t.categoryId, taskId: t.id })
                  }}
                >
                  <Plus />
                </Button>
              </li>
            ))}
            {unscheduled.length === 0 && <li className="text-xs text-muted-foreground">Nothing waiting. Nice.</li>}
          </ul>
        </div>
      </aside>

      <BlockDialog seed={seed} onClose={() => setSeed(null)} tz={tz} categories={categories} tasks={tasks} blocks={optimistic} />
      <p id="planner-block-keys" className="sr-only">
        Enter opens the block. Alt plus up or down moves it 15 minutes. Alt, Shift plus up or down changes its length.{view === "week" && " Alt plus left or right moves it a day."}
      </p>
      <p className="sr-only" aria-live="polite" aria-atomic>
        {announcement}
      </p>
    </div>
  )
}

type Drag = { mode: "move" | "resize"; x: number; y: number; dx: number; dy: number; moved: boolean; colWidth: number }

function BlockCard({
  placed,
  color,
  top,
  bottom,
  canShiftDays,
  dayIndex,
  dayCount,
  tz,
  onOpen,
  onCommit,
}: {
  placed: PlacedBlock
  color: string
  top: number
  bottom: number
  canShiftDays: boolean
  dayIndex: number
  dayCount: number
  tz: string
  onOpen: () => void
  onCommit: (m: Move, opts?: { announce?: string; refocus?: boolean }) => void
}) {
  const { block, lane, lanes } = placed
  const ref = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)
  const press = useRef<{ timer: ReturnType<typeof setTimeout>; x: number; y: number } | null>(null)
  const [preview, setPreview] = useState<Drag | null>(null)
  const buzz = useHaptics()

  // While a touch drag is active, stop the page from scrolling under the finger.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const block = (e: TouchEvent) => {
      if (drag.current) e.preventDefault()
    }
    el.addEventListener("touchmove", block, { passive: false })
    return () => el.removeEventListener("touchmove", block)
  }, [])

  function cancelPress() {
    if (press.current) clearTimeout(press.current.timer)
    press.current = null
  }

  function activate(pointerId: number, x: number, y: number, mode: Drag["mode"]) {
    try {
      ref.current?.setPointerCapture(pointerId)
    } catch {
      // The pointer is already gone (very quick tap); moves still bubble to the card.
    }
    const colWidth = ref.current?.parentElement?.getBoundingClientRect().width || 1
    drag.current = { mode, x, y, dx: 0, dy: 0, moved: false, colWidth }
  }

  const snapMinutes = (dy: number) => Math.round(dy / PX_PER_MIN / SNAP) * SNAP
  const dayShift = (d: Drag) => {
    if (!canShiftDays || d.mode !== "move") return 0
    const shift = Math.round(d.dx / d.colWidth)
    return Math.min(Math.max(shift, -dayIndex), dayCount - 1 - dayIndex)
  }

  function start(e: ReactPointerEvent, mode: Drag["mode"]) {
    if (e.button !== 0) return
    e.stopPropagation()
    if (e.pointerType === "touch") {
      // Touch: hold still for a moment to pick the block up; moving sooner scrolls.
      const { pointerId, clientX, clientY } = e
      cancelPress()
      press.current = {
        x: clientX,
        y: clientY,
        timer: setTimeout(() => {
          press.current = null
          activate(pointerId, clientX, clientY, mode)
          buzz(15)
          setPreview({ ...drag.current! })
        }, 350),
      }
      return
    }
    activate(e.pointerId, e.clientX, e.clientY, mode)
  }

  function onPointerMove(e: ReactPointerEvent) {
    if (press.current && Math.hypot(e.clientX - press.current.x, e.clientY - press.current.y) > 8) cancelPress()
    const d = drag.current
    if (!d) return
    d.dx = e.clientX - d.x
    d.dy = e.clientY - d.y
    if (!d.moved && Math.hypot(d.dx, d.dy) < 5) return
    d.moved = true
    setPreview({ ...d })
  }

  function onPointerUp() {
    const tapped = press.current !== null
    cancelPress()
    const d = drag.current
    drag.current = null
    setPreview(null)
    if (tapped) {
      onOpen() // a quick tap on touch opens the block
      return
    }
    if (!d) return
    if (!d.moved) {
      if (d.mode === "move") onOpen()
      return
    }
    const minutes = snapMinutes(d.dy)
    const days = dayShift(d)
    if (minutes === 0 && days === 0) return
    if (d.mode === "move") {
      const date = addDays(dateKey(block.startsAt, tz), days)
      const startsAt = zonedInstant(date, minutesOfDay(block.startsAt, tz) + minutes, tz)
      const endsAt = new Date(startsAt.getTime() + (block.endsAt.getTime() - block.startsAt.getTime()))
      onCommit({ id: block.id, startsAt, endsAt })
    } else {
      const minEnd = block.startsAt.getTime() + SNAP * 60_000
      const endsAt = new Date(Math.max(block.endsAt.getTime() + minutes * 60_000, minEnd))
      onCommit({ id: block.id, startsAt: block.startsAt, endsAt })
    }
  }

  // Live preview while dragging, snapped to the grid.
  let y = top
  let h = Math.max(bottom - top, 16)
  let x = 0
  let label = `${formatClock(minutesOfDay(block.startsAt, tz))}–${formatClock(minutesOfDay(block.endsAt, tz))}`
  if (preview) {
    const minutes = snapMinutes(preview.dy)
    if (preview.mode === "move") {
      y += minutes * PX_PER_MIN
      x = dayShift(preview) * preview.colWidth
      const s = minutesOfDay(block.startsAt, tz) + minutes
      const len = (block.endsAt.getTime() - block.startsAt.getTime()) / 60_000
      label = `${formatClock(s)}–${formatClock(s + len)}`
    } else {
      h = Math.max(h + minutes * PX_PER_MIN, SNAP * PX_PER_MIN)
      label = `${formatClock(minutesOfDay(block.startsAt, tz))}–${formatClock(minutesOfDay(block.endsAt, tz) + minutes)}`
    }
  }

  const StatusIcon = block.status === "done" ? Check : block.status === "partial" ? CircleDashed : block.status === "skipped" ? CircleSlash : null
  const compact = h < 34

  return (
    <div
      ref={ref}
      role="button"
      tabIndex={0}
      data-block-id={block.id}
      aria-label={`${block.title}, ${label}`}
      aria-describedby="planner-block-keys"
      aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown Alt+Shift+ArrowUp Alt+Shift+ArrowDown"
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          onOpen()
          return
        }
        if (!e.altKey) return
        const step = SNAP * 60_000
        const s = block.startsAt.getTime()
        const en = block.endsAt.getTime()
        let m: Move | null = null
        let refocus = false
        if (e.key === "ArrowUp" || e.key === "ArrowDown") {
          const dir = e.key === "ArrowUp" ? -1 : 1
          m = e.shiftKey
            ? { id: block.id, startsAt: block.startsAt, endsAt: new Date(Math.max(en + dir * step, s + step)) }
            : { id: block.id, startsAt: new Date(s + dir * step), endsAt: new Date(en + dir * step) }
        } else if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && canShiftDays) {
          const dir = e.key === "ArrowLeft" ? -1 : 1
          if (dayIndex + dir < 0 || dayIndex + dir >= dayCount) return
          const date = addDays(dateKey(block.startsAt, tz), dir)
          const startsAt = zonedInstant(date, minutesOfDay(block.startsAt, tz), tz)
          m = { id: block.id, startsAt, endsAt: new Date(startsAt.getTime() + (en - s)) }
          refocus = true
        }
        if (!m) return
        e.preventDefault()
        const when = `${formatClock(minutesOfDay(m.startsAt, tz))} to ${formatClock(minutesOfDay(m.endsAt, tz))}`
        const day = refocus ? `, ${formatDateLabel(dateKey(m.startsAt, tz), { weekday: "long" })}` : ""
        onCommit(m, { announce: `${block.title} now ${when}${day}`, refocus })
      }}
      onPointerDown={(e) => start(e, "move")}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        cancelPress()
        drag.current = null
        setPreview(null)
      }}
      className={cn(
        // pan-y: touching a block still scrolls the day; a long press picks it up.
        "group absolute touch-pan-y overflow-hidden rounded-md border-l-[3px] px-1.5 text-xs select-none [-webkit-touch-callout:none] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        preview ? "z-20 cursor-grabbing shadow-lg" : "cursor-grab",
        block.status === "skipped" && "opacity-50",
      )}
      style={{
        top: y + 1,
        height: h - 2,
        left: `calc(${(lane / lanes) * 100}% + 2px)`,
        width: `calc(${100 / lanes}% - 4px)`,
        transform: x ? `translateX(${x}px)` : undefined,
        borderLeftColor: color,
        backgroundColor: `color-mix(in oklch, ${color} 16%, var(--card))`,
      }}
    >
      <div className={cn("flex gap-1", compact ? "items-center py-0.5" : "items-start pt-1")}>
        <span className={cn("min-w-0 flex-1 truncate font-medium", block.status === "skipped" && "line-through")}>{block.title}</span>
        {StatusIcon && <StatusIcon className="mt-px size-3 shrink-0" style={{ color }} />}
      </div>
      {!compact && <p className="truncate text-[11px] text-muted-foreground tabular-nums">{label}</p>}
      <div
        aria-hidden
        onPointerDown={(e) => start(e, "resize")}
        className="absolute inset-x-0 bottom-0 h-2 cursor-ns-resize opacity-0 group-hover:opacity-100"
      >
        <div className="mx-auto mt-0.5 h-0.5 w-6 rounded-full bg-foreground/30" />
      </div>
    </div>
  )
}
