"use client"

import { useState } from "react"
import { Check, Inbox, NotebookPen, Sun, Sunrise } from "lucide-react"
import { useHaptics } from "@/components/layout/layout-context"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useAction } from "@/hooks/use-action"
import { addDays, today } from "@/lib/time"
import { cn } from "@/lib/utils"
import { createTask } from "@/features/tasks/actions"
import { createCapture } from "@/features/captures/actions"

type When = "inbox" | "note" | "today" | "tomorrow"
const WHEN: { id: When; label: string; icon: typeof Inbox }[] = [
  { id: "inbox", label: "Inbox", icon: Inbox },
  { id: "note", label: "Note", icon: NotebookPen },
  { id: "today", label: "Today", icon: Sun },
  { id: "tomorrow", label: "Tomorrow", icon: Sunrise },
]

/**
 * Capture on the phone: a sheet with one big box. Add a task, pick when it is
 * due, and keep going; the sheet stays open for the next one. Voice and the
 * assistant will live here later.
 */
export function CaptureSheet({ open, onOpenChange, tz, toInbox }: { open: boolean; onOpenChange: (open: boolean) => void; tz: string; /** The capture inbox is on: Inbox and Note save captures. */ toInbox: boolean }) {
  const [text, setText] = useState("")
  const [when, setWhen] = useState<When>("inbox")
  const [added, setAdded] = useState<string[]>([])
  const { pending, run } = useAction()
  const buzz = useHaptics()

  async function add() {
    const title = text.trim()
    if (!title) return
    const day = today(tz)
    const dueDate = when === "today" ? day : when === "tomorrow" ? addDays(day, 1) : null
    // Inbox and Note are captures to sort later; Today and Tomorrow are tasks straight away.
    const ok = await run(() =>
      toInbox && (when === "inbox" || when === "note") ? createCapture(text, when) : createTask({ title, dueDate }),
    )
    if (ok) {
      buzz(10)
      setAdded((list) => [title, ...list].slice(0, 3))
      setText("")
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next)
        if (!next) setAdded([])
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Capture</DialogTitle>
          <DialogDescription>Write it down now, sort it later.</DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            add()
          }}
        >
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault()
                add()
              }
            }}
            rows={2}
            maxLength={200}
            autoFocus
            aria-label="What do you need to do?"
            placeholder="What do you need to do?"
            enterKeyHint="done"
            className="w-full resize-none rounded-xl border border-input bg-background/40 px-4 py-3 text-lg outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
          />
          <div role="radiogroup" aria-label="Where should it go?" className={cn("grid gap-2", toInbox ? "grid-cols-4" : "grid-cols-3")}>
            {WHEN.filter((w) => toInbox || w.id !== "note").map((w) => (
              <button
                key={w.id}
                type="button"
                role="radio"
                aria-checked={when === w.id}
                onClick={() => setWhen(w.id)}
                className={cn(
                  "flex h-12 flex-col items-center justify-center gap-0.5 rounded-xl border text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  when === w.id ? "border-primary bg-primary/15 text-foreground" : "border-border text-muted-foreground",
                )}
              >
                <w.icon className="size-4" />
                {w.label}
              </button>
            ))}
          </div>
          <Button type="submit" className="h-12 text-base" disabled={pending || !text.trim()}>
            {toInbox && when === "inbox" ? "Add to inbox" : toInbox && when === "note" ? "Save note" : "Add task"}
          </Button>
        </form>
        {added.length > 0 && (
          <ul aria-live="polite" className="grid gap-1 border-t border-border pt-3 text-sm text-muted-foreground">
            {added.map((t, i) => (
              <li key={`${t}-${i}`} className="flex items-center gap-2">
                <Check className="size-4 text-emerald-600 dark:text-emerald-400" />
                <span className="truncate">Added “{t}”</span>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  )
}
