"use client"

import { useOptimistic } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Square } from "lucide-react"
import { toast } from "sonner"
import { useHaptics } from "@/components/layout/layout-context"
import { useShell } from "@/components/layout/shell"
import { useAction } from "@/hooks/use-action"
import { formatDuration } from "@/lib/time"
import { cn } from "@/lib/utils"
import { stopTimer } from "../actions"
import { Elapsed } from "./timer-card"

// The running timer, shown on every page so it's never forgotten. Hidden on
// the time log itself, which has the full timer.

function useRunningTimer() {
  const { running } = useShell()
  const [shown, hide] = useOptimistic(running)
  const { run, pending } = useAction()
  const buzz = useHaptics()
  const onLog = usePathname() === "/log"

  function stop() {
    buzz([12, 50, 20])
    run(async () => {
      hide(null)
      const result = await stopTimer()
      if (result.ok) toast.success(typeof result.data === "number" ? `Logged ${formatDuration(result.data)}` : "Under a minute, so it wasn't logged")
      return result
    })
  }

  return { entry: onLog ? null : shown, stop, pending }
}

function Dot() {
  return (
    <span aria-hidden className="relative flex size-2 shrink-0">
      <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60 motion-reduce:animate-none" />
      <span className="relative inline-flex size-2 rounded-full bg-primary" />
    </span>
  )
}

function StopButton({ onClick, disabled, title, className }: { onClick: () => void; disabled: boolean; title: string; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={`Stop the timer for ${title}`}
      className={cn(
        "flex shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground transition-transform outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-95 disabled:opacity-60",
        className,
      )}
    >
      <Square className="size-3.5 fill-current" />
    </button>
  )
}

/** Desktop: a small card in the sidebar, above Capture. */
export function SidebarTimer() {
  const { entry, stop, pending } = useRunningTimer()
  if (!entry) return null
  return (
    <div className="flex items-center gap-2 rounded-xl bg-primary/12 py-1.5 pr-1.5 pl-3 ring-1 ring-primary/25">
      <Dot />
      <Link href="/log" className="min-w-0 flex-1 rounded outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <span className="block truncate text-xs font-medium">{entry.title}</span>
        <Elapsed since={entry.startedAt} className="text-[11px] text-muted-foreground" />
      </Link>
      <StopButton onClick={stop} disabled={pending} title={entry.title} className="size-8" />
    </div>
  )
}

/** Phone: a slim bar above the tab bar, in thumb reach. */
export function PhoneTimerBar() {
  const { entry, stop, pending } = useRunningTimer()
  if (!entry) return null
  return (
    <>
      {/* Keeps the end of the page clear of the bar. */}
      <div aria-hidden className="h-14" />
      <div className="glass-surface fixed inset-x-3 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+4.75rem)] z-30 mx-auto flex max-w-lg items-center gap-3 rounded-2xl border border-sidebar-border bg-sidebar py-1.5 pr-1.5 pl-4 shadow-lg">
        <Dot />
        <Link href="/log" className="min-w-0 flex-1 rounded py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <span className="block truncate text-sm font-medium">{entry.title}</span>
        </Link>
        <Elapsed since={entry.startedAt} className="text-sm" />
        <StopButton onClick={stop} disabled={pending} title={entry.title} className="size-11" />
      </div>
    </>
  )
}
