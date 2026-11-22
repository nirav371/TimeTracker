import type { Metadata } from "next"
import { categoryMap, CategoryDot, PageHeader } from "@/components/shared"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { FocusTimerLoader } from "@/features/focus/components/focus-timer-loader"
import { listFocusSessions } from "@/features/focus/queries"
import { getSettings, listCategories, requireFeature } from "@/features/settings/queries"
import { listOpenTasks } from "@/features/tasks/queries"
import { formatDuration, formatTime, minutesBetween, rangeBounds, today } from "@/lib/time"
import { PageQuote } from "@/components/quotes/page-quote"
import { WhyThisWorks } from "@/components/science/why-this-works"

export const metadata: Metadata = { title: "Focus" }

export default async function FocusPage() {
  await requireFeature("focus")
  const settings = await getSettings()
  const tz = settings.timezone
  const day = today(tz)
  const { start, end } = rangeBounds(day, day, tz)
  const [tasks, categories, sessions] = await Promise.all([listOpenTasks(), listCategories(), listFocusSessions(start, end)])
  const cats = categoryMap(categories)
  const taskTitles = new Map(tasks.map((t) => [t.id, t.title]))
  const focusSessions = sessions.filter((s) => s.kind === "focus")
  const totalMinutes = focusSessions.reduce((sum, s) => sum + minutesBetween(s.startedAt, s.endedAt), 0)

  return (
    <>
      <PageHeader title="Focus" description="Pomodoro sessions. Finished sessions count towards your tracked time." actions={<WhyThisWorks ids={["rubinstein-2001-switch-costs", "leroy-2009-attention-residue", "albulescu-2022-micro-breaks", "myth-pomodoro-25"]} />} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card>
          <CardContent className="py-4">
            <FocusTimerLoader
              durations={{ focus: settings.focusMinutes, short: settings.shortBreak, long: settings.longBreak }}
              tasks={tasks}
              categories={categories}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Today</CardTitle>
            <CardDescription>
              {focusSessions.length} {focusSessions.length === 1 ? "session" : "sessions"} · {formatDuration(totalMinutes)} focused
            </CardDescription>
          </CardHeader>
          <CardContent>
            {focusSessions.length === 0 ? (
              <p className="text-sm text-muted-foreground">No focus sessions yet today.</p>
            ) : (
              <ul className="grid gap-2">
                {focusSessions.map((s) => {
                  const cat = cats.get(s.categoryId ?? "")
                  return (
                    <li key={s.id} className="flex items-center gap-3 text-sm">
                      <span className="w-24 shrink-0 text-xs text-muted-foreground tabular-nums">
                        {formatTime(s.startedAt, tz)}–{formatTime(s.endedAt, tz)}
                      </span>
                      <CategoryDot color={cat?.color ?? "#94a3b8"} />
                      <span className="min-w-0 flex-1 truncate">{(s.taskId && taskTitles.get(s.taskId)) || cat?.name || "Focus"}</span>
                      <span className="text-xs tabular-nums">
                        {formatDuration(minutesBetween(s.startedAt, s.endedAt))}
                        {!s.completed && <span className="text-muted-foreground"> · early</span>}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
      <PageQuote context="focus" />
    </>
  )
}
