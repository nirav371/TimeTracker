"use client"

import { useEffect, useOptimistic, useState } from "react"
import Link from "next/link"
import { AlarmClock, Bell, BellRing, Check, ListTodo, Trash2 } from "lucide-react"
import { useLayout } from "@/components/layout/layout-context"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { useAction } from "@/hooks/use-action"
import { useNow } from "@/hooks/use-now"
import { describeReminder, reminderStatus, type Capture, type ReminderStatus } from "@/lib/captures"
import { addDays, today, zonedInstant } from "@/lib/time"
import { cn } from "@/lib/utils"
import { completeReminder, createCapture, deleteCapture, setReminder, snoozeReminder } from "../actions"
import { RemindMenu } from "./remind-menu"

const GROUPS: { id: ReminderStatus; label: string }[] = [
  { id: "due", label: "Due now" },
  { id: "today", label: "Later today" },
  { id: "later", label: "Coming up" },
]

/** Minutes from now until tomorrow 09:00 in your timezone. */
function untilTomorrowMorning(tz: string) {
  const at = zonedInstant(addDays(today(tz), 1), 9 * 60, tz)
  return Math.max(5, Math.round((at.getTime() - Date.now()) / 60_000))
}

/** Every reminder not done yet, grouped by when; finish, snooze or move each one. */
export function RemindersList({ reminders, tz, renderedAt }: { reminders: Capture[]; tz: string; renderedAt: Date }) {
  const [list, remove] = useOptimistic(reminders, (state: Capture[], id: string) => state.filter((r) => r.id !== id))
  const [text, setText] = useState("")
  const { run } = useAction()
  const now = useNow() ?? renderedAt
  const phone = useLayout() === "phone"
  const size = phone ? "icon" : "icon-sm"

  const done = (r: Capture) =>
    run(async () => {
      remove(r.id)
      return completeReminder(r.id)
    }, "Done")
  const snooze = (r: Capture, minutes: number, label: string) =>
    run(async () => {
      remove(r.id)
      return snoozeReminder(r.id, minutes)
    }, `Snoozed ${label}`)

  return (
    <div className="grid gap-5">
      <NotificationsCard />

      <form
        className="glass-surface flex flex-wrap items-center gap-2 rounded-xl bg-card p-2 ring-1 ring-foreground/10"
        onSubmit={(e) => e.preventDefault()}
      >
        <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Remind me to…" aria-label="Remind me to" maxLength={4000} className="min-w-0 flex-1 border-0 bg-transparent shadow-none focus-visible:ring-0" />
        <RemindMenu
          tz={tz}
          onPick={async (at) => {
            if (!at || !text.trim()) return
            const ok = await run(() => createCapture(text, "reminder", at.toISOString()), `Reminder set for ${describeReminder(at, new Date(), tz).toLowerCase()}`)
            if (ok) setText("")
          }}
          trigger={<Button disabled={!text.trim()} />}
        >
          <AlarmClock />
          When?
        </RemindMenu>
      </form>

      {list.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed px-6 py-12 text-center">
          <Bell className="size-6 text-muted-foreground" />
          <p className="font-medium">No reminders</p>
          <p className="max-w-sm text-sm text-muted-foreground">Write what to remember above and pick a time. You can also add a reminder to anything in your inbox, your notes or a task.</p>
        </div>
      ) : (
        GROUPS.map((g) => {
          const items = list.filter((r) => r.remindAt && reminderStatus(r.remindAt, now, tz) === g.id)
          if (items.length === 0) return null
          return (
            <section key={g.id} aria-labelledby={`rem-${g.id}`} className="grid gap-2">
              <h2 id={`rem-${g.id}`} className={cn("text-sm font-medium", g.id === "due" && "text-amber-700 dark:text-amber-400")}>
                {g.label} <span className="font-normal text-muted-foreground">· {items.length}</span>
              </h2>
              <ul className="divide-y overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
                {items.map((r) => (
                  <li key={r.id} className="flex items-center gap-3 px-4 py-3">
                    {g.id === "due" ? <BellRing className="size-4 shrink-0 text-amber-600 dark:text-amber-400" /> : <Bell className="size-4 shrink-0 text-muted-foreground" />}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm leading-snug whitespace-pre-line line-clamp-3">{r.text}</p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                        <span className="tabular-nums">{describeReminder(r.remindAt!, now, tz)}</span>
                        {r.taskId && (
                          <Link href="/tasks" className="inline-flex items-center gap-1 hover:text-foreground">
                            <ListTodo className="size-3" />
                            Task
                          </Link>
                        )}
                        {r.kind !== "reminder" && <span>{r.kind === "note" ? "Note" : "Inbox"}</span>}
                      </p>
                    </div>
                    <Button variant={g.id === "due" ? "default" : "ghost"} size={size} aria-label={`Done: ${r.text.slice(0, 40)}`} title="Done" onClick={() => done(r)}>
                      <Check />
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger render={<Button variant="ghost" size={size} aria-label="Snooze" title="Snooze" />}>
                        <AlarmClock />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="min-w-40">
                        <DropdownMenuItem onClick={() => snooze(r, 10, "for 10 minutes")}>10 minutes</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => snooze(r, 60, "for an hour")}>1 hour</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => snooze(r, untilTomorrowMorning(tz), "until tomorrow morning")}>Tomorrow morning</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <RemindMenu
                      tz={tz}
                      current={r.remindAt}
                      onPick={(at) => run(() => setReminder(r.id, at ? at.toISOString() : null), at ? "Reminder moved" : "Reminder removed")}
                      trigger={<Button variant="ghost" size={size} aria-label="Change time" title="Change time" />}
                    />
                    {r.kind === "reminder" && (
                      <Button
                        variant="ghost"
                        size={size}
                        aria-label="Delete reminder"
                        title="Delete"
                        onClick={() =>
                          run(async () => {
                            remove(r.id)
                            return deleteCapture(r.id)
                          }, "Reminder deleted")
                        }
                      >
                        <Trash2 />
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )
        })
      )}
    </div>
  )
}

type Permission = NotificationPermission | "unsupported" | null

/** Notifications are opt-in: we only ask when you press the button. */
function NotificationsCard() {
  const [permission, setPermission] = useState<Permission>(null)
  useEffect(() => {
    // Read the browser's permission after mounting (it doesn't exist on the server).
    const read = () => setPermission(typeof Notification === "undefined" ? "unsupported" : Notification.permission)
    read()
  }, [])
  if (permission === null || permission === "granted") {
    return permission === "granted" ? (
      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <BellRing className="size-3.5" />
        Notifications are on. Reminders also pop up as notifications while TimeTracker is open in a tab.
      </p>
    ) : null
  }
  return (
    <div className="glass-surface flex flex-wrap items-center gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10">
      <BellRing className="size-5 text-primary" />
      <p className="min-w-0 flex-1 text-sm">
        {permission === "denied"
          ? "Notifications are blocked for this site in your browser settings. Reminders will still show inside TimeTracker."
          : permission === "unsupported"
            ? "This browser can't show notifications. Reminders will still show inside TimeTracker."
            : "Reminders always show inside TimeTracker. Turn on notifications to also see them while you're in another tab."}
      </p>
      {permission === "default" && (
        <Button size="sm" onClick={async () => setPermission(await Notification.requestPermission())}>
          Turn on notifications
        </Button>
      )}
    </div>
  )
}
