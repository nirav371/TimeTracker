"use client"

import { useId, useState, type CSSProperties, type FocusEvent, type KeyboardEvent, type ReactNode } from "react"
import { closestCenter, DndContext, MouseSensor, TouchSensor, useSensor, useSensors, type Announcements, type DragEndEvent, type UniqueIdentifier } from "@dnd-kit/core"
import { arrayMove, rectSortingStrategy, SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVertical } from "lucide-react"
import { useLayout } from "@/components/layout/layout-context"
import { moveBy } from "@/lib/order"
import { cn } from "@/lib/utils"

// Drag to reorder, accessible by design:
// - mouse: drag the handle (starts after 6px, so clicks still click)
// - touch: long-press the handle (200ms), so a normal swipe still scrolls
// - keyboard: focus the handle, Space or Enter to pick up, arrows to move one
//   place, Space or Enter to drop, Escape to cancel. Handled here rather than
//   by dnd-kit's keyboard sensor, which scrolls the page instead of moving the
//   item when the page is scrolled.
// - screen readers hear what happens in plain words
// Dragging is never the only way (WCAG 2.5.7): pair it with Move up / Move
// down buttons, using moveBy().

type Props<T extends { id: string }> = {
  items: T[]
  /** Called with every id in the new order after a drop. */
  onReorder: (ids: string[]) => void
  /** How the item is named in announcements and on its handle. */
  name: (item: T) => string
  renderItem: (item: T, ctx: { handle: ReactNode; dragging: boolean; index: number }) => ReactNode
  layout?: "list" | "grid"
  className?: string
  /** Classes for each item's own element (the grid cell), e.g. a column span. */
  itemClassName?: (item: T, index: number) => string | undefined
  /** Element for the list; items render as <li> inside <ul>/<ol>. */
  as?: "ul" | "ol" | "div"
  disabled?: boolean
}

export { moveBy } from "@/lib/order"

const INSTRUCTIONS = "To reorder, press Space or Enter to pick up. Use the arrow keys to move, then Space or Enter to drop. Press Escape to cancel."

function prefersReducedMotion() {
  if (typeof window === "undefined") return false
  return document.documentElement.dataset.motion === "reduce" || matchMedia("(prefers-reduced-motion: reduce)").matches
}

export function SortableList<T extends { id: string }>({ items, onReorder, name, renderItem, layout = "list", className, itemClassName, as = "ul", disabled }: Props<T>) {
  // Show the new order straight away; the server catches up.
  const [order, setOrder] = useState<string[] | null>(null)
  const [seen, setSeen] = useState(items)
  // Keyboard move in progress: the item picked up and the order before it.
  const [lifted, setLifted] = useState<{ id: string; from: string[] } | null>(null)
  const [message, setMessage] = useState("")
  // A stable id keeps dnd-kit's generated aria ids the same on server and client.
  const dndId = useId()
  if (seen !== items) {
    setSeen(items)
    setOrder(null)
    setLifted(null)
  }
  const byId = new Map(items.map((i) => [i.id, i]))
  const ids = (order ?? items.map((i) => i.id)).filter((id) => byId.has(id))
  const position = (id: UniqueIdentifier) => ids.indexOf(String(id)) + 1
  const label = (id: UniqueIdentifier) => {
    const item = byId.get(String(id))
    return item ? name(item) : "Item"
  }

  const sensors = useSensors(useSensor(MouseSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }))

  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${label(active.id)}. Position ${position(active.id)} of ${ids.length}.`,
    onDragOver: ({ active, over }) => (over ? `${label(active.id)} is at position ${position(over.id)} of ${ids.length}.` : `${label(active.id)} is outside the list.`),
    onDragEnd: ({ active, over }) => (over ? `${label(active.id)} dropped at position ${position(over.id)} of ${ids.length}.` : `${label(active.id)} dropped.`),
    onDragCancel: ({ active }) => `Moving ${label(active.id)} cancelled. It stays at position ${position(active.id)}.`,
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    const next = arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id)))
    setOrder(next)
    onReorder(next)
  }

  function onHandleKey(e: KeyboardEvent, id: string) {
    if (disabled) return
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault()
      if (!lifted) {
        setLifted({ id, from: ids })
        setMessage(`Picked up ${label(id)}. Position ${position(id)} of ${ids.length}. Use the arrow keys to move it, Space to drop, Escape to cancel.`)
      } else {
        const moved = ids.join() !== lifted.from.join()
        setLifted(null)
        setMessage(`${label(id)} dropped at position ${position(id)} of ${ids.length}.`)
        if (moved) onReorder(ids)
      }
      return
    }
    if (!lifted || lifted.id !== id) return
    if (e.key === "Escape") {
      e.preventDefault()
      setOrder(lifted.from)
      setLifted(null)
      setMessage(`Moving ${label(id)} cancelled. It stays at position ${lifted.from.indexOf(id) + 1}.`)
      return
    }
    const by = e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : 0
    if (!by) return
    e.preventDefault()
    const next = moveBy(ids, id, by)
    setOrder(next)
    setMessage(`${label(id)} is at position ${next.indexOf(id) + 1} of ${next.length}.`)
    // Moving an element in the page can drop its focus; put it back on the handle.
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-sortable-handle="${globalThis.CSS.escape(id)}"]`)?.focus())
  }

  const List = as
  return (
    <DndContext id={dndId} sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd} accessibility={{ announcements, screenReaderInstructions: { draggable: INSTRUCTIONS } }}>
      <SortableContext items={ids} strategy={layout === "grid" ? rectSortingStrategy : verticalListSortingStrategy} disabled={disabled}>
        <List className={className}>
          {ids.map((id, index) => (
            <SortableItem
              key={id}
              id={id}
              as={as === "div" ? "div" : "li"}
              label={label(id)}
              lifted={lifted?.id === id}
              onKey={(e) => onHandleKey(e, id)}
              onBlur={(e) => {
                // Tabbing away mid-move drops the item where it is. (A blur with no new
                // focus target is the page moving the element; that is not leaving.)
                if (lifted?.id === id && e.relatedTarget) onHandleKey({ key: " ", preventDefault() {} } as KeyboardEvent, id)
              }}
              className={itemClassName?.(byId.get(id)!, index)}
            >
              {(handle, dragging) => renderItem(byId.get(id)!, { handle, dragging, index })}
            </SortableItem>
          ))}
        </List>
      </SortableContext>
      <p className="sr-only" aria-live="assertive" aria-atomic>
        {message}
      </p>
    </DndContext>
  )
}

function SortableItem({
  id,
  as,
  label,
  lifted,
  onKey,
  onBlur,
  className,
  children,
}: {
  id: string
  as: "li" | "div"
  label: string
  lifted: boolean
  onKey: (e: KeyboardEvent) => void
  onBlur: (e: FocusEvent) => void
  className?: string
  children: (handle: ReactNode, dragging: boolean) => ReactNode
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id })
  const phone = useLayout() === "phone"
  const active = isDragging || lifted
  const style: CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition: prefersReducedMotion() ? undefined : transition,
    position: "relative",
    zIndex: active ? 20 : undefined,
  }
  const handle = (
    <button
      type="button"
      ref={setActivatorNodeRef}
      {...attributes}
      {...listeners}
      onKeyDown={onKey}
      onBlur={onBlur}
      data-sortable-handle={id}
      aria-label={`Reorder ${label}`}
      aria-pressed={lifted}
      title="Drag to reorder (or focus and press Space)"
      className={cn(
        "inline-flex size-8 shrink-0 cursor-grab touch-manipulation items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing",
        // A full 44px touch target on the phone.
        phone && "size-11",
        active && "cursor-grabbing bg-primary/15 text-foreground",
      )}
    >
      <GripVertical className="size-4" />
    </button>
  )
  const Item = as
  return (
    <Item ref={setNodeRef} style={style} className={cn(className, active && "opacity-90 [&>*]:shadow-xl [&>*]:ring-2 [&>*]:ring-primary/40")}>
      {children(handle, active)}
    </Item>
  )
}
