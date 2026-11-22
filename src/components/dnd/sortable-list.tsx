"use client"

import { useState, type CSSProperties, type ReactNode } from "react"
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core"
import { arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVertical } from "lucide-react"
import { cn } from "@/lib/utils"

// Drag to reorder, accessible by design:
// - mouse: drag the handle (starts after 6px, so clicks still click)
// - touch: long-press the handle (200ms), so a normal swipe still scrolls
// - keyboard: focus the handle, Space or Enter to pick up, arrows to move,
//   Space or Enter to drop, Escape to cancel
// - screen readers hear what happens in plain words
// Dragging is never the only way (WCAG 2.5.7): pair it with Move up / Move
// down buttons, using moveBy() below.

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

function prefersReducedMotion() {
  if (typeof window === "undefined") return false
  return document.documentElement.dataset.motion === "reduce" || matchMedia("(prefers-reduced-motion: reduce)").matches
}

export function SortableList<T extends { id: string }>({ items, onReorder, name, renderItem, layout = "list", className, itemClassName, as = "ul", disabled }: Props<T>) {
  // Show the new order straight away; the server catches up.
  const [order, setOrder] = useState<string[] | null>(null)
  const [seen, setSeen] = useState(items)
  if (seen !== items) {
    setSeen(items)
    setOrder(null)
  }
  const byId = new Map(items.map((i) => [i.id, i]))
  const ids = (order ?? items.map((i) => i.id)).filter((id) => byId.has(id))
  const position = (id: UniqueIdentifier) => ids.indexOf(String(id)) + 1
  const label = (id: UniqueIdentifier) => {
    const item = byId.get(String(id))
    return item ? name(item) : "Item"
  }

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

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

  const List = as
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable: "To reorder, press Space or Enter to pick up. Use the arrow keys to move, then Space or Enter to drop. Press Escape to cancel.",
        },
      }}
    >
      <SortableContext items={ids} strategy={layout === "grid" ? rectSortingStrategy : verticalListSortingStrategy} disabled={disabled}>
        <List className={className}>
          {ids.map((id, index) => (
            <SortableItem key={id} id={id} as={as === "div" ? "div" : "li"} label={label(id)} className={itemClassName?.(byId.get(id)!, index)}>
              {(handle, dragging) => renderItem(byId.get(id)!, { handle, dragging, index })}
            </SortableItem>
          ))}
        </List>
      </SortableContext>
    </DndContext>
  )
}

function SortableItem({ id, as, label, className, children }: { id: string; as: "li" | "div"; label: string; className?: string; children: (handle: ReactNode, dragging: boolean) => ReactNode }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id })
  const style: CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition: prefersReducedMotion() ? undefined : transition,
    position: "relative",
    zIndex: isDragging ? 20 : undefined,
  }
  const handle = (
    <button
      type="button"
      ref={setActivatorNodeRef}
      {...attributes}
      {...listeners}
      aria-label={`Reorder ${label}`}
      title="Drag to reorder (or focus and press Space)"
      className={cn(
        "inline-flex size-8 shrink-0 cursor-grab touch-manipulation items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing",
        isDragging && "cursor-grabbing text-foreground",
      )}
    >
      <GripVertical className="size-4" />
    </button>
  )
  const Item = as
  return (
    <Item ref={setNodeRef} style={style} className={cn(className, isDragging && "opacity-90 [&>*]:shadow-xl [&>*]:ring-2 [&>*]:ring-primary/40")}>
      {children(handle, isDragging)}
    </Item>
  )
}
