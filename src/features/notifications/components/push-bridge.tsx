"use client"

import { useEffect, useEffectEvent } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Bell } from "lucide-react"
import { registerServiceWorker } from "../push-client"

type Nudge = { title: string; body: string; url: string; tag: string; kind: string }

/**
 * Connects the app to its service worker: registers it (which also makes the
 * app installable), shows a nudge as a quiet in-app note when it arrives
 * while you're already here, and opens the page a tapped notification points to.
 */
export function PushBridge() {
  const router = useRouter()

  const onMessage = useEffectEvent((event: MessageEvent) => {
    const data = event.data as { type?: string; nudge?: Nudge; url?: string } | null
    if (data?.type === "tt:open" && data.url) {
      const url = new URL(data.url, location.origin)
      if (url.origin === location.origin) router.push(url.pathname + url.search)
    }
    if (data?.type === "tt:nudge" && data.nudge) {
      const { nudge } = data
      // A reminder you set is also shown by the reminder watcher: the same id ("<capture>:<time>") keeps it to one note.
      toast(nudge.title, {
        id: nudge.tag.startsWith("reminder:") ? nudge.tag.slice("reminder:".length) : nudge.tag,
        description: nudge.body,
        icon: <Bell className="size-4" />,
        duration: 10_000,
        action: nudge.url.startsWith("/") ? { label: "Open", onClick: () => router.push(nudge.url) } : undefined,
      })
    }
  })

  useEffect(() => {
    const registration = registerServiceWorker()
    if (!registration) return
    registration.catch(() => {
      // Private windows and some embedded browsers refuse service workers; the app works without one.
    })
    const listener = (event: MessageEvent) => onMessage(event)
    navigator.serviceWorker.addEventListener("message", listener)
    return () => navigator.serviceWorker.removeEventListener("message", listener)
  }, [])

  return null
}
