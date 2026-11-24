"use client"

import { useState, type ReactNode } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, ArrowRight, Check, EyeOff, LayoutGrid, Plus, RotateCcw, SlidersHorizontal, X } from "lucide-react"
import { SortableList } from "@/components/dnd/sortable-list"
import { EmptyState } from "@/components/shared"
import { Button } from "@/components/ui/button"
import { useAction } from "@/hooks/use-action"
import type { Layout } from "@/lib/layout"
import { moveBy } from "@/lib/order"
import type { WidgetSize } from "@/lib/prefs"
import { cn } from "@/lib/utils"
import { widgetSpans } from "@/lib/widgets"
import { updateDashboard } from "@/features/settings/actions"

export type BoardSlot = {
  id: string
  label: string
  description: string
  size: WidgetSize
  defaultSize: WidgetSize
  hidden: boolean
  available: boolean
  featureLabel: string
}

type Props = {
  device: Layout
  header: ReactNode
  slots: BoardSlot[]
  /** Server-rendered widgets, by id (only the visible ones). */
  nodes: Record<string, ReactNode>
  /** Registry order, for Reset. */
  defaults: string[]
  /** Open in edit mode (the palette links here with ?customize=1). */
  startEditing?: boolean
  /** Today follows your day: widgets that rest now (view mode only; Customize shows them all). */
  resting?: { ids: string[]; part: string; showingAll: boolean }
}

/**
 * Today's widgets. Customize switches to edit mode right on the page: drag
 * widgets to arrange them, make them half or full width (desktop), hide them,
 * or bring hidden ones back. Done saves; Cancel leaves everything as it was.
 */
export function DashboardBoard({ device, header, slots, nodes, defaults, startEditing = false, resting }: Props) {
  const [editing, setEditing] = useState(startEditing)
  const [draft, setDraft] = useState(slots)
  const { pending, run } = useAction()
  const router = useRouter()
  const desktop = device === "desktop"

  const showable = slots.filter((s) => s.available && !s.hidden)
  const quiet = resting && !resting.showingAll ? showable.filter((s) => resting.ids.includes(s.id)) : []
  const visible = showable.filter((s) => !quiet.includes(s))
  const spans = widgetSpans(visible)

  function begin() {
    setDraft(slots)
    setEditing(true)
  }

  function finish() {
    setEditing(false)
    if (startEditing) router.replace("/today", { scroll: false })
  }

  async function save() {
    const sizes = Object.fromEntries(draft.filter((s) => s.size !== s.defaultSize).map((s) => [s.id, s.size]))
    const ok = await run(() => updateDashboard({ device, order: draft.map((s) => s.id), hidden: draft.filter((s) => s.hidden).map((s) => s.id), sizes }), "Today saved")
    if (ok) {
      finish()
      router.refresh()
    }
  }

  function patch(id: string, change: Partial<BoardSlot>) {
    setDraft((list) => list.map((s) => (s.id === id ? { ...s, ...change } : s)))
  }

  function reorderShown(shownIds: string[]) {
    // Shown widgets take the new order; hidden ones keep their place at the end.
    setDraft((list) => [...shownIds.map((id) => list.find((s) => s.id === id)!), ...list.filter((s) => !shownIds.includes(s.id))])
  }

  const customize = (
    <Button variant="outline" size="sm" onClick={begin} aria-expanded={editing}>
      <SlidersHorizontal />
      Customize
    </Button>
  )

  if (!editing) {
    return (
      <>
        <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
          {header}
          {customize}
        </header>
        {visible.length === 0 ? (
          <EmptyState icon={LayoutGrid} title="Your dashboard is empty">
            Use Customize to choose the widgets you want to see here.
          </EmptyState>
        ) : (
          <div className={cn("grid gap-5", desktop && "lg:grid-cols-2")}>
            {visible.map((s, i) => (
              <div key={s.id} className={cn("min-w-0", desktop && spans[i] && "lg:col-span-2")}>
                {nodes[s.id]}
              </div>
            ))}
          </div>
        )}
        {resting && (quiet.length > 0 || resting.showingAll) && (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-sm text-muted-foreground">
            {resting.showingAll ? (
              <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/today" scroll={false} />}>
                Just what fits {resting.part}
              </Button>
            ) : (
              <>
                <span>Showing what fits {resting.part}.</span>
                <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/today?all=1" scroll={false} />}>
                  Show everything ({quiet.length} more)
                </Button>
              </>
            )}
          </div>
        )}
      </>
    )
  }

  const shown = draft.filter((s) => s.available && !s.hidden)
  const tray = draft.filter((s) => !s.available || s.hidden)
  const shownSpans = widgetSpans(shown)
  const shownIds = shown.map((s) => s.id)

  return (
    <>
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">{header}</header>

      <div
        role="region"
        aria-label="Customize Today"
        className="glass-surface sticky top-3 z-20 mb-5 flex flex-wrap items-center gap-3 rounded-xl bg-popover px-4 py-3 ring-1 ring-primary/40"
      >
        <p className="min-w-0 flex-1 text-sm">
          <span className="font-medium">Arrange Today.</span>{" "}
          <span className="text-muted-foreground">
            {desktop ? "Drag widgets by their handle, choose half or full width, or hide them." : "Long-press a handle to drag, or use the arrows. Hide what you don't need."}
          </span>
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setDraft(defaults.map((id) => ({ ...draft.find((s) => s.id === id)!, hidden: false, size: draft.find((s) => s.id === id)!.defaultSize })))}
          >
            <RotateCcw />
            Reset
          </Button>
          <Button variant="outline" size="sm" onClick={finish} disabled={pending}>
            <X />
            Cancel
          </Button>
          <Button size="sm" onClick={save} disabled={pending}>
            <Check />
            {pending ? "Saving…" : "Done"}
          </Button>
        </div>
      </div>

      <SortableList
        as="ul"
        layout={desktop ? "grid" : "list"}
        className={cn("grid gap-4", desktop && "lg:grid-cols-2")}
        items={shown}
        name={(s) => s.label}
        onReorder={reorderShown}
        itemClassName={(_, index) => cn("min-w-0", desktop && shownSpans[index] && "lg:col-span-2")}
        renderItem={(s, { handle, index, dragging }) => (
          <div className="h-full min-w-0">
            <div className={cn("flex h-full flex-col overflow-hidden rounded-xl bg-card ring-1 ring-foreground/15", dragging && "ring-2 ring-primary")}>
              <div className="flex flex-wrap items-center gap-1.5 border-b border-border bg-muted/40 px-2 py-1.5">
                {handle}
                <p className="min-w-0 flex-1 truncate text-sm font-medium">{s.label}</p>
                <Button variant="ghost" size="icon-sm" aria-label={`Move ${s.label} earlier`} disabled={index === 0} onClick={() => reorderShown(moveBy(shownIds, s.id, -1))}>
                  <ArrowLeft />
                </Button>
                <Button variant="ghost" size="icon-sm" aria-label={`Move ${s.label} later`} disabled={index === shown.length - 1} onClick={() => reorderShown(moveBy(shownIds, s.id, 1))}>
                  <ArrowRight />
                </Button>
                {desktop && (
                  <div role="radiogroup" aria-label={`${s.label} width`} className="inline-flex rounded-md bg-background/60 p-0.5 ring-1 ring-foreground/10">
                    {(["half", "full"] as const).map((size) => (
                      <button
                        key={size}
                        type="button"
                        role="radio"
                        aria-checked={s.size === size}
                        onClick={() => patch(s.id, { size })}
                        className={cn("rounded px-2 py-0.5 text-xs text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring", s.size === size && "bg-primary text-primary-foreground")}
                      >
                        {size === "half" ? "Half" : "Full"}
                      </button>
                    ))}
                  </div>
                )}
                <Button variant="ghost" size="icon-sm" aria-label={`Hide ${s.label}`} onClick={() => patch(s.id, { hidden: true })}>
                  <EyeOff />
                </Button>
              </div>
              {/* A preview of the widget; inert so nothing inside fires while arranging. */}
              <div inert className="pointer-events-none relative max-h-56 flex-1 overflow-hidden opacity-75 select-none">
                {nodes[s.id] ?? <p className="p-4 text-sm text-muted-foreground">{s.description} It appears after you press Done.</p>}
                <div aria-hidden className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-card to-transparent" />
              </div>
            </div>
          </div>
        )}
      />

      {tray.length > 0 && (
        <section aria-labelledby="hidden-widgets" className="mt-6 grid gap-2">
          <h2 id="hidden-widgets" className="text-sm font-medium">
            Hidden
          </h2>
          <ul className="flex flex-wrap gap-2">
            {tray.map((s) => (
              <li key={s.id}>
                {s.available ? (
                  <Button variant="outline" size="sm" onClick={() => patch(s.id, { hidden: false })} title={s.description}>
                    <Plus />
                    {s.label}
                  </Button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-dashed px-3 py-1.5 text-xs text-muted-foreground">
                    {s.label}: turn on {s.featureLabel} in{" "}
                    <Link href="/settings?tab=features" className="underline underline-offset-2 hover:text-foreground">
                      Features
                    </Link>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
