"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { SendHorizontal } from "lucide-react"
import { useLayout } from "@/components/layout/layout-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

/** A one-line "ask or tell" box that hands the question to the assistant page. */
export function AskBox() {
  const [text, setText] = useState("")
  const router = useRouter()
  const phone = useLayout() === "phone"
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        if (text.trim()) router.push(`/assistant?q=${encodeURIComponent(text.trim())}`)
      }}
    >
      <Input aria-label="Ask or tell the assistant" placeholder="e.g. Move the report to tomorrow" value={text} onChange={(e) => setText(e.target.value)} className={cn(phone && "h-11")} maxLength={2000} />
      <Button type="submit" size="icon" className={cn("shrink-0", phone && "size-11")} aria-label="Ask" disabled={!text.trim()}>
        <SendHorizontal />
      </Button>
    </form>
  )
}
