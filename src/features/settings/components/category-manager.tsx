"use client"

import { useState } from "react"
import { Archive, ArchiveRestore, ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react"
import { moveBy, SortableList } from "@/components/dnd/sortable-list"
import { CategoryDot, Field } from "@/components/shared"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Switch } from "@/components/ui/switch"
import { useAction } from "@/hooks/use-action"
import { formatDuration } from "@/lib/time"
import type { Category, CategoryKind, GoalType } from "@/lib/types"
import { createCategory, deleteCategory, reorderCategories, setCategoryArchived, updateCategory } from "../actions"

type Draft = { name: string; color: string; goalHours: string; goalType: GoalType; kind: CategoryKind }

// Colorblind-checked categorical order (dataviz reference palette); keep the order.
const PALETTE = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#008300", "#4a3aa7", "#e34948"]

function toDraft(c?: Category): Draft {
  return {
    name: c?.name ?? "",
    color: c?.color ?? PALETTE[0],
    goalHours: c?.goalMinutesPerWeek ? String(+(c.goalMinutesPerWeek / 60).toFixed(2)) : "",
    goalType: c?.goalType ?? "at_least",
    kind: c?.kind ?? "life",
  }
}

/** `showKind`: with Value of time on, each category can be marked as work. */
export function CategoryManager({ categories, showKind = false }: { categories: Category[]; showKind?: boolean }) {
  const [editing, setEditing] = useState<Category | "new" | null>(null)
  const { pending, run } = useAction()
  const active = categories.filter((c) => !c.archived)
  const archived = categories.filter((c) => c.archived)

  return (
    <div className="grid gap-4">
      {active.length === 0 ? (
        <p className="rounded-lg px-3 py-6 text-center text-sm text-muted-foreground ring-1 ring-foreground/10">No categories yet.</p>
      ) : (
      <SortableList
        as="ul"
        className="divide-y rounded-lg ring-1 ring-foreground/10"
        items={active}
        name={(c) => c.name}
        onReorder={(ids) => run(() => reorderCategories(ids))}
        renderItem={(c, { handle, index: i, dragging }) => (
          <div className={`flex items-center gap-2 py-2 pr-3 pl-1 ${dragging ? "rounded-lg bg-card" : ""}`}>
            {handle}
            <CategoryDot color={c.color} className="size-3" />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 truncate font-medium">
                {c.name}
                {showKind && c.kind === "work" && <span className="rounded bg-muted px-1.5 text-[11px] font-normal text-muted-foreground">Work</span>}
              </p>
              {c.goalMinutesPerWeek && (
                <p className="text-xs text-muted-foreground">
                  {c.goalType === "at_least" ? "At least" : "At most"} {formatDuration(c.goalMinutesPerWeek)} / week
                </p>
              )}
            </div>
            <div className="flex items-center">
              <Button variant="ghost" size="icon-sm" aria-label={`Move ${c.name} up`} disabled={i === 0 || pending} onClick={() => run(() => reorderCategories(moveBy(active.map((a) => a.id), c.id, -1)))}>
                <ArrowUp />
              </Button>
              <Button variant="ghost" size="icon-sm" aria-label={`Move ${c.name} down`} disabled={i === active.length - 1 || pending} onClick={() => run(() => reorderCategories(moveBy(active.map((a) => a.id), c.id, 1)))}>
                <ArrowDown />
              </Button>
              <Button variant="ghost" size="icon-sm" aria-label={`Edit ${c.name}`} onClick={() => setEditing(c)}>
                <Pencil />
              </Button>
              <Button variant="ghost" size="icon-sm" aria-label={`Archive ${c.name}`} disabled={pending} onClick={() => run(() => setCategoryArchived(c.id, true), "Archived")}>
                <Archive />
              </Button>
            </div>
          </div>
        )}
      />
      )}

      <div>
        <Button variant="outline" onClick={() => setEditing("new")}>
          <Plus />
          Add category
        </Button>
      </div>

      {archived.length > 0 && (
        <div className="grid gap-2">
          <p className="text-xs font-medium text-muted-foreground">Archived</p>
          <div className="flex flex-wrap gap-2">
            {archived.map((c) => (
              <Badge key={c.id} variant="outline" className="gap-1.5 pr-0.5">
                <CategoryDot color={c.color} className="size-2" />
                {c.name}
                <Button variant="ghost" size="icon-xs" aria-label={`Restore ${c.name}`} disabled={pending} onClick={() => run(() => setCategoryArchived(c.id, false))}>
                  <ArchiveRestore />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Delete ${c.name}`}
                  disabled={pending}
                  onClick={() => {
                    if (confirm(`Delete “${c.name}”? Items in it become uncategorized.`)) run(() => deleteCategory(c.id), "Deleted")
                  }}
                >
                  <Trash2 />
                </Button>
              </Badge>
            ))}
          </div>
        </div>
      )}

      <CategoryDialog key={editing === "new" ? "new" : editing?.id ?? "none"} editing={editing} showKind={showKind} onClose={() => setEditing(null)} />
    </div>
  )
}

function CategoryDialog({ editing, showKind, onClose }: { editing: Category | "new" | null; showKind: boolean; onClose: () => void }) {
  const existing = editing && editing !== "new" ? editing : undefined
  const [draft, setDraft] = useState<Draft>(() => toDraft(existing))
  const { pending, run } = useAction()

  async function save() {
    const hours = draft.goalHours.trim() ? Number(draft.goalHours) : null
    const payload = {
      name: draft.name,
      color: draft.color,
      goalMinutesPerWeek: hours && hours > 0 ? Math.round(hours * 60) : null,
      goalType: draft.goalType,
      // Only sent while the switch is shown; otherwise the category keeps its kind.
      ...(showKind ? { kind: draft.kind } : {}),
    }
    const ok = await run(() => (existing ? updateCategory(existing.id, payload) : createCategory(payload)))
    if (ok) onClose()
  }

  return (
    <Dialog open={editing !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{existing ? "Edit category" : "New category"}</DialogTitle>
        </DialogHeader>
        <form
          id="category-form"
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
        >
          <Field label="Name" htmlFor="cat-name">
            <Input id="cat-name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} autoFocus required />
          </Field>
          <Field label="Color">
            <div className="flex flex-wrap items-center gap-2">
              {PALETTE.map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={`Color ${color}`}
                  aria-pressed={draft.color === color}
                  onClick={() => setDraft({ ...draft, color })}
                  className="size-7 rounded-full ring-offset-2 ring-offset-background aria-pressed:ring-2 aria-pressed:ring-foreground"
                  style={{ backgroundColor: color }}
                />
              ))}
              <input
                type="color"
                aria-label="Custom color"
                value={draft.color}
                onChange={(e) => setDraft({ ...draft, color: e.target.value })}
                className="size-7 cursor-pointer rounded-full border-0 bg-transparent p-0"
              />
            </div>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Weekly goal (hours)" htmlFor="cat-goal" hint="Leave empty for none">
              <Input id="cat-goal" type="number" min={0} step={0.25} value={draft.goalHours} onChange={(e) => setDraft({ ...draft, goalHours: e.target.value })} />
            </Field>
            <Field label="Goal type" htmlFor="cat-type">
              <NativeSelect id="cat-type" className="w-full" value={draft.goalType} onChange={(e) => setDraft({ ...draft, goalType: e.target.value as GoalType })}>
                <NativeSelectOption value="at_least">At least</NativeSelectOption>
                <NativeSelectOption value="at_most">At most</NativeSelectOption>
              </NativeSelect>
            </Field>
          </div>
          {showKind && (
            <label className="flex items-start justify-between gap-4 text-sm">
              <span>
                Counts as work
                <span className="block text-xs text-muted-foreground">Its time is valued at your hourly rate. Leave off for rest, family and hobbies.</span>
              </span>
              <Switch checked={draft.kind === "work"} onCheckedChange={(on) => setDraft({ ...draft, kind: on ? "work" : "life" })} aria-label="Counts as work" />
            </label>
          )}
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="category-form" disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
