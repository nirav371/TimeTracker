"use client"

import { useEffect, useEffectEvent, useRef } from "react"
import { toast } from "sonner"
import { BellRing } from "lucide-react"
import { useHaptics } from "@/components/layout/layout-context"
import { useAction } from "@/hooks/use-action"
import { describeReminder, remindersToShow, type Capture } from "@/lib/captures"
import { completeReminder, markReminderShown, snoozeReminder } from "../actions"

/**
 * Shows each reminder once, at its time, while TimeTracker is open in a tab:
 * a toast that waits for you (Done or Snooze 10 min), an OS notification if
 * you allowed them and are in another tab, and a light vibration on the
 * phone. Reminders when the app is closed come with real push (Subplan 10).
 */
export function ReminderWatcher({ reminders, tz }: { reminders: Capture[]; tz: string }) {
  const { run } = useAction()
  const buzz = useHaptics()
  // Shown this session (id + time), so a re-render never shows one twice.
  const shown = useRef(new Set<string>())

  // An effect event: always sees the latest run/buzz without re-running the timers.
  const show = useEffectEvent((r: Capture) => {
    const key = `${r.id}:${r.remindAt!.getTime()}`
    if (shown.current.has(key)) return
    shown.current.add(key)
    buzz([20, 60, 20])
    toast(r.text, {
      id: key,
      duration: Infinity,
      icon: <BellRing className="size-4" />,
      description: `Reminder · ${describeReminder(r.remindAt!, new Date(), tz)}`,
      action: { label: "Done", onClick: () => run(() => completeReminder(r.id)) },
      cancel: { label: "Snooze 10 min", onClick: () => run(() => snoozeReminder(r.id, 10)) },
    })
    if (typeof Notification !== "undefined" && Notification.permission === "granted" && document.visibilityState !== "visible") {
      try {
        new Notification("Reminder", { body: r.text, tag: r.id })
      } catch {
        // Some mobile browsers only allow notifications from a service worker.
      }
    }
    // Remember it was shown, so a reload doesn't show it again.
    void markReminderShown(r.id)
  })

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = []
    const now = new Date()
    for (const r of remindersToShow(reminders, now)) show(r)
    for (const r of reminders) {
      if (!r.remindAt || r.doneAt || r.remindAt <= now) continue
      timers.push(setTimeout(() => show(r), r.remindAt.getTime() - now.getTime()))
    }
    return () => timers.forEach(clearTimeout)
  }, [reminders])

  return null
}
