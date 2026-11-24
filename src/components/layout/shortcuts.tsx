"use client"

import { useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { visibleNav } from "./nav"
import { toggleRail } from "./now-rail"

// Desktop keyboard shortcuts. Single keys only work when you are not typing
// and no dialog is open, and the whole set can be switched off in
// Settings › Appearance (WCAG 2.1.4: they can clash with screen readers and
// voice control). Ctrl/⌘ + K always works.

/** "g" then a key goes to a page. */
const GO: Record<string, string> = { t: "/today", p: "/planner", k: "/tasks", l: "/log", f: "/focus", h: "/habits", o: "/routines", r: "/review", i: "/insights", s: "/settings" }

export const SHORTCUTS: { keys: string[]; label: string }[] = [
  { keys: ["Ctrl", "K"], label: "Search, go anywhere or add a task" },
  { keys: ["/"], label: "Search" },
  { keys: ["C"], label: "Capture a task" },
  { keys: ["G", "T"], label: "Go to Today (then P planner, K tasks, L time log, F focus, H habits, O routines, R review, I insights, S settings)" },
  { keys: ["["], label: "Show or hide the Now panel" },
  { keys: ["?"], label: "Show these shortcuts" },
]

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null
  if (!el) return false
  return el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) || el.closest("[role=dialog], [role=menu], [role=listbox]") !== null
}

export function useShortcuts({ active, enabled, openPalette, openHelp }: { active: boolean; enabled: readonly string[]; openPalette: (mode: "search" | "capture") => void; openHelp: () => void }) {
  const router = useRouter()
  useEffect(() => {
    if (!active) return
    const pages = new Set(["/settings", ...visibleNav(enabled).map((n) => n.href)])
    let awaitingGo: ReturnType<typeof setTimeout> | null = null

    function onKey(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented || isTyping(e.target)) return
      const key = e.key
      if (awaitingGo) {
        clearTimeout(awaitingGo)
        awaitingGo = null
        const href = GO[key.toLowerCase()]
        if (href && pages.has(href)) {
          e.preventDefault()
          router.push(href)
        }
        return
      }
      if (key === "/" && !e.shiftKey) openPalette("search")
      else if (key === "c" || key === "C") openPalette("capture")
      else if (key === "[") toggleRail()
      else if (key === "?" || (key === "/" && e.shiftKey)) openHelp()
      else if (key === "g" || key === "G") awaitingGo = setTimeout(() => (awaitingGo = null), 1500)
      else return
      e.preventDefault()
    }

    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("keydown", onKey)
      if (awaitingGo) clearTimeout(awaitingGo)
    }
  }, [active, enabled, openPalette, openHelp, router])
}

export function ShortcutsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <DialogDescription>
            They work when you are not typing. Turn single-key shortcuts off in{" "}
            <Link href="/settings?tab=appearance" onClick={() => onOpenChange(false)}>
              Settings › Appearance
            </Link>
            .
          </DialogDescription>
        </DialogHeader>
        <dl className="grid gap-2.5">
          {SHORTCUTS.map((s) => (
            <div key={s.label} className="flex items-start gap-3">
              <dt className="flex w-24 shrink-0 gap-1">
                {s.keys.map((k) => (
                  <kbd key={k} className="min-w-6 rounded-md border border-border bg-muted px-1.5 py-0.5 text-center font-sans text-xs">
                    {k}
                  </kbd>
                ))}
              </dt>
              <dd className="text-sm text-muted-foreground">{s.label}</dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  )
}
