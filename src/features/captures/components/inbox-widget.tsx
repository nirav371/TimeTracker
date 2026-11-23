"use client"

import { useOptimistic } from "react"
import Link from "next/link"
import { ArrowRight, Bell, BellRing, Check, Inbox, ListTodo } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useAction } from "@/hooks/use-action"
import { useNow } from "@/hooks/use-now"
import { ago, describeReminder, type Capture } from "@/lib/captures"
import { captureToTask, completeReminder } from "../actions"

/** Today's reminders and what's waiting in the inbox, with one-tap actions. */
export function InboxWidget({
  reminders,
  inbox,
  inboxCount,
  tz,
  renderedAt,
  showReminders,
}: {
  reminders: Capture[]
  inbox: Capture[]
  inboxCount: number
  tz: string
  renderedAt: Date
  showReminders: boolean
}) {
  const [rems, doneRem] = useOptimistic(reminders, (s: Capture[], id: string) => s.filter((r) => r.id !== id))
  const [items, sorted] = useOptimistic(inbox, (s: Capture[], id: string) => s.filter((c) => c.id !== id))
  const { run } = useAction()
  const now = useNow() ?? renderedAt
  const empty = rems.length === 0 && items.length === 0

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>{showReminders ? "Inbox & reminders" : "Inbox"}</CardTitle>
        <CardDescription>
          {inboxCount > 0 ? `${inboxCount} waiting to be sorted` : "Inbox zero."}
          {showReminders && rems.length > 0 && ` · ${rems.length} ${rems.length === 1 ? "reminder" : "reminders"} today`}
        </CardDescription>
        <CardAction>
          <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/inbox" />}>
            Open
            <ArrowRight />
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="grid gap-3">
        {empty && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Inbox className="size-4" />
            Nothing waiting. Capture anything with the + button.
          </p>
        )}
        {showReminders && rems.length > 0 && (
          <ul aria-label="Reminders today" className="grid gap-1.5">
            {rems.map((r) => {
              const due = r.remindAt! <= now
              return (
                <li key={r.id} className="flex items-center gap-2 text-sm">
                  {due ? <BellRing className="size-4 shrink-0 text-amber-600 dark:text-amber-400" /> : <Bell className="size-4 shrink-0 text-muted-foreground" />}
                  <span className="min-w-0 flex-1 truncate">{r.text}</span>
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{describeReminder(r.remindAt!, now, tz).replace("Today ", "")}</span>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Done: ${r.text.slice(0, 40)}`}
                    onClick={() =>
                      run(async () => {
                        doneRem(r.id)
                        return completeReminder(r.id)
                      })
                    }
                  >
                    <Check />
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
        {items.length > 0 && (
          <ul aria-label="Inbox" className="grid gap-1.5 border-t border-border pt-3 first:border-0 first:pt-0">
            {items.map((c) => (
              <li key={c.id} className="flex items-center gap-2 text-sm">
                <span className="min-w-0 flex-1 truncate">{c.text.split("\n")[0]}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{ago(c.createdAt, now)}</span>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Make a task: ${c.text.slice(0, 40)}`}
                  title="Make it a task"
                  onClick={() =>
                    run(async () => {
                      sorted(c.id)
                      return captureToTask(c.id)
                    }, "Turned into a task")
                  }
                >
                  <ListTodo />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
