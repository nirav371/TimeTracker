"use client"

import { useOptimistic, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Bell, Ellipsis, Inbox, ListTodo, NotebookPen, Pencil, Trash2 } from "lucide-react"
import { useLayout } from "@/components/layout/layout-context"
import { SwipeRow } from "@/components/swipe-row"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useAction } from "@/hooks/use-action"
import { useNow } from "@/hooks/use-now"
import { ago, describeReminder, type Capture } from "@/lib/captures"
import { cn } from "@/lib/utils"
import { captureToTask, createCapture, deleteCapture, keepAsNote, setReminder, updateCapture } from "../actions"
import { CaptureBox } from "./capture-box"
import { RemindMenu } from "./remind-menu"

/**
 * The inbox: everything you wrote down and haven't sorted yet. Sort each item
 * in one step: make it a task, keep it as a note, set a reminder, or let it go.
 */
export function InboxList({ items, tz, renderedAt, canRemind }: { items: Capture[]; tz: string; renderedAt: Date; canRemind: boolean }) {
  const [list, remove] = useOptimistic(items, (state: Capture[], id: string) => state.filter((c) => c.id !== id))
  const [editing, setEditing] = useState<string | null>(null)
  const { run } = useAction()
  const router = useRouter()
  const phone = useLayout() === "phone"
  const now = useNow() ?? renderedAt

  function toTask(c: Capture) {
    run(async () => {
      remove(c.id)
      const result = await captureToTask(c.id)
      if (result.ok) toast.success("Turned into a task", { action: { label: "Open", onClick: () => router.push("/tasks?view=inbox") } })
      return result
    })
  }
  const toNote = (c: Capture) =>
    run(async () => {
      remove(c.id)
      return keepAsNote(c.id)
    }, "Kept as a note")
  const drop = (c: Capture) =>
    run(async () => {
      remove(c.id)
      return deleteCapture(c.id)
    }, "Deleted")
  const remind = (c: Capture, at: Date | null) => run(() => setReminder(c.id, at ? at.toISOString() : null), at ? `Reminder set for ${describeReminder(at, new Date(), tz).toLowerCase()}` : "Reminder removed")

  return (
    <div className="grid gap-5">
      <CaptureBox placeholder="What's on your mind? Write it down, sort it later." label="Add to inbox" onAdd={(text) => run(() => createCapture(text, "inbox"))} />

      {list.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed px-6 py-12 text-center">
          <Inbox className="size-6 text-muted-foreground" />
          <p className="font-medium">Inbox zero</p>
          <p className="max-w-sm text-sm text-muted-foreground">Nothing waiting to be sorted. When something crosses your mind, write it down here and get back to what you were doing.</p>
        </div>
      ) : (
        <ul aria-label="Inbox" className="divide-y overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
          {list.map((c) => (
            <SwipeRow
              key={c.id}
              enabled={phone && editing !== c.id}
              className="flex items-start gap-3 px-4 py-3"
              left={{ label: "Task", icon: ListTodo, color: "oklch(0.52 0.15 265)", onCommit: () => toTask(c) }}
              right={{ label: "Note", icon: NotebookPen, color: "oklch(0.55 0.12 160)", onCommit: () => toNote(c) }}
            >
              <div className="min-w-0 flex-1">
                {editing === c.id ? (
                  <EditText
                    initial={c.text}
                    onCancel={() => setEditing(null)}
                    onSave={(text) => {
                      setEditing(null)
                      run(() => updateCapture(c.id, text))
                    }}
                  />
                ) : (
                  <p className="text-sm leading-relaxed whitespace-pre-line line-clamp-5">{c.text}</p>
                )}
                <p className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                  <span>{ago(c.createdAt, now)}</span>
                  {c.remindAt && !c.doneAt && (
                    <span className={cn("inline-flex items-center gap-1", c.remindAt <= now && "text-amber-600 dark:text-amber-400")}>
                      <Bell className="size-3" />
                      {describeReminder(c.remindAt, now, tz)}
                    </span>
                  )}
                </p>
              </div>
              {!phone && (
                <div className="flex shrink-0 items-center gap-1">
                  <Button variant="outline" size="sm" onClick={() => toTask(c)}>
                    <ListTodo />
                    Task
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => toNote(c)}>
                    <NotebookPen />
                    Note
                  </Button>
                </div>
              )}
              {canRemind && (
                <RemindMenu
                  tz={tz}
                  current={c.doneAt ? null : c.remindAt}
                  onPick={(at) => remind(c, at)}
                  trigger={<Button variant="ghost" size="icon-sm" className={cn(phone && "size-11")} aria-label="Remind me" title="Remind me" />}
                />
              )}
              <DropdownMenu>
                <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" className={cn(phone && "size-11")} aria-label={`More for “${c.text.slice(0, 40)}”`} />}>
                  <Ellipsis />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-44">
                  {phone && (
                    <>
                      <DropdownMenuItem onClick={() => toTask(c)}>
                        <ListTodo />
                        Make it a task
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => toNote(c)}>
                        <NotebookPen />
                        Keep as a note
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuItem onClick={() => setEditing(c.id)}>
                    <Pencil />
                    Edit
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onClick={() => drop(c)}>
                    <Trash2 />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </SwipeRow>
          ))}
        </ul>
      )}
      {phone && list.length > 0 && <p className="text-center text-xs text-muted-foreground">Swipe right to make a task, left to keep as a note.</p>}
    </div>
  )
}

/** Inline editor: Ctrl/⌘+Enter saves, Escape cancels. */
export function EditText({ initial, onSave, onCancel }: { initial: string; onSave: (text: string) => void; onCancel: () => void }) {
  const [text, setText] = useState(initial)
  return (
    <form
      className="grid gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        if (text.trim()) onSave(text)
      }}
    >
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") onCancel()
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && text.trim()) onSave(text)
        }}
        rows={Math.min(10, Math.max(3, text.split("\n").length + 1))}
        aria-label="Edit text"
        autoFocus
        className="w-full resize-y rounded-lg border border-input bg-background/40 px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={!text.trim()}>
          Save
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
