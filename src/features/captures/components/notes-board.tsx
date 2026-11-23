"use client"

import { useOptimistic, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Bell, Ellipsis, Inbox, ListTodo, NotebookPen, Pencil, Pin, PinOff, Search, Trash2 } from "lucide-react"
import { useLayout } from "@/components/layout/layout-context"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { useAction } from "@/hooks/use-action"
import { useNow } from "@/hooks/use-now"
import { ago, describeReminder, type Capture } from "@/lib/captures"
import { cn } from "@/lib/utils"
import { captureToTask, createCapture, deleteCapture, keepAsNote, setCapturePinned, setReminder, updateCapture } from "../actions"
import { CaptureBox } from "./capture-box"
import { EditText } from "./inbox-list"
import { RemindMenu } from "./remind-menu"

type Change = { id: string; remove?: boolean; pinned?: boolean }

/** Notes you keep: ideas, lists, things to remember. Pinned ones stay on top; search finds the rest. */
export function NotesBoard({ notes, tz, renderedAt, canRemind }: { notes: Capture[]; tz: string; renderedAt: Date; canRemind: boolean }) {
  const [list, change] = useOptimistic(notes, (state: Capture[], c: Change) =>
    c.remove ? state.filter((n) => n.id !== c.id) : state.map((n) => (n.id === c.id ? { ...n, pinned: c.pinned ?? n.pinned } : n)),
  )
  const [query, setQuery] = useState("")
  const [editing, setEditing] = useState<string | null>(null)
  const { run } = useAction()
  const router = useRouter()
  const phone = useLayout() === "phone"
  const now = useNow() ?? renderedAt

  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const shown = list.filter((n) => words.every((w) => n.text.toLowerCase().includes(w)))

  return (
    <div className="grid gap-5">
      <CaptureBox placeholder="Write a note…" label="Save note" onAdd={(text) => run(() => createCapture(text, "note"), "Note saved")} />

      {list.length > 3 && (
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search notes" aria-label="Search notes" className="pl-9" type="search" />
        </div>
      )}

      {list.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed px-6 py-12 text-center">
          <NotebookPen className="size-6 text-muted-foreground" />
          <p className="font-medium">No notes yet</p>
          <p className="max-w-sm text-sm text-muted-foreground">Ideas, lists, things you want to remember. Write them here, or keep anything from your inbox as a note.</p>
        </div>
      ) : shown.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">No notes match “{query}”.</p>
      ) : (
        <ul aria-label="Notes" className={cn("grid gap-3", !phone && "sm:grid-cols-2 xl:grid-cols-3")}>
          {shown.map((n) => (
            <li key={n.id} className={cn("glass-surface flex flex-col gap-2 rounded-xl bg-card p-4 ring-1", n.pinned ? "ring-primary/40" : "ring-foreground/10")}>
              {editing === n.id ? (
                <EditText
                  initial={n.text}
                  onCancel={() => setEditing(null)}
                  onSave={(text) => {
                    setEditing(null)
                    run(() => updateCapture(n.id, text))
                  }}
                />
              ) : (
                <button type="button" onClick={() => setEditing(n.id)} className="text-left text-sm leading-relaxed whitespace-pre-line outline-none line-clamp-[12] focus-visible:ring-2 focus-visible:ring-ring">
                  {n.text}
                </button>
              )}
              <div className="mt-auto flex items-center gap-1 pt-1 text-xs text-muted-foreground">
                <span className="flex-1">
                  {ago(n.createdAt, now)}
                  {n.remindAt && !n.doneAt && (
                    <span className="ml-2 inline-flex items-center gap-1">
                      <Bell className="size-3" />
                      {describeReminder(n.remindAt, now, tz)}
                    </span>
                  )}
                </span>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-pressed={n.pinned}
                  aria-label={n.pinned ? "Unpin note" : "Pin note"}
                  onClick={() =>
                    run(async () => {
                      change({ id: n.id, pinned: !n.pinned })
                      return setCapturePinned(n.id, !n.pinned)
                    })
                  }
                >
                  {n.pinned ? <PinOff /> : <Pin />}
                </Button>
                {canRemind && (
                  <RemindMenu
                    tz={tz}
                    current={n.doneAt ? null : n.remindAt}
                    onPick={(at) => run(() => setReminder(n.id, at ? at.toISOString() : null), at ? "Reminder set" : "Reminder removed")}
                    trigger={<Button variant="ghost" size="icon-sm" aria-label="Remind me" title="Remind me" />}
                  />
                )}
                <DropdownMenu>
                  <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label="More for this note" />}>
                    <Ellipsis />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="min-w-44">
                    <DropdownMenuItem onClick={() => setEditing(n.id)}>
                      <Pencil />
                      Edit
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() =>
                        run(async () => {
                          change({ id: n.id, remove: true })
                          const result = await captureToTask(n.id)
                          if (result.ok) toast.success("Turned into a task", { action: { label: "Open", onClick: () => router.push("/tasks?view=inbox") } })
                          return result
                        })
                      }
                    >
                      <ListTodo />
                      Make it a task
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() =>
                        run(async () => {
                          change({ id: n.id, remove: true })
                          return keepAsNote(n.id, true)
                        }, "Moved to the inbox")
                      }
                    >
                      <Inbox />
                      Move to inbox
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => {
                        if (confirm("Delete this note? This can't be undone."))
                          run(async () => {
                            change({ id: n.id, remove: true })
                            return deleteCapture(n.id)
                          }, "Note deleted")
                      }}
                    >
                      <Trash2 />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
