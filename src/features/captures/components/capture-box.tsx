"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"

/**
 * A box for writing things down fast. Enter adds it; Shift+Enter starts a new
 * line (the first line becomes the title if it turns into a task).
 */
export function CaptureBox({ placeholder, label, onAdd }: { placeholder: string; label: string; onAdd: (text: string) => Promise<boolean> }) {
  const [text, setText] = useState("")
  const [busy, setBusy] = useState(false)

  async function add() {
    const value = text.trim()
    if (!value || busy) return
    setBusy(true)
    const ok = await onAdd(value)
    setBusy(false)
    if (ok) setText("")
  }

  return (
    <form
      className="glass-surface flex items-end gap-2 rounded-xl bg-card p-2 ring-1 ring-foreground/10 focus-within:ring-2 focus-within:ring-ring"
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
        rows={Math.min(6, Math.max(1, text.split("\n").length))}
        maxLength={4000}
        placeholder={placeholder}
        aria-label={placeholder}
        className="min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-[15px] outline-none placeholder:text-muted-foreground"
      />
      <Button type="submit" disabled={busy || !text.trim()} className="h-10">
        <Plus />
        <span className="max-sm:sr-only">{label}</span>
      </Button>
    </form>
  )
}
