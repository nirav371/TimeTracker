import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, Sparkles, Timer } from "lucide-react"
import { StatTile } from "@/components/shared"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { listFocusSessions } from "@/features/focus/queries"
import { HabitCheck } from "@/features/habits/components/habit-check"
import { listHabitLogs, listHabits } from "@/features/habits/queries"
import { listBlocks } from "@/features/planner/queries"
import { appliedRoutineIds, listRoutines } from "@/features/routines/queries"
import { getEnabledFeatures, getSettings, listCategories } from "@/features/settings/queries"
import { TaskList } from "@/features/tasks/components/task-list"
import { listOpenTasks } from "@/features/tasks/queries"
import { RoutineSuggestions } from "@/features/today/components/routine-suggestions"
import { TodayTimeline } from "@/features/today/components/today-timeline"
import { computeInsights } from "@/lib/insights"
import { isScheduled } from "@/lib/streaks"
import { formatDateLabel, formatDuration, minutesOfDay, rangeBounds, today as todayIn } from "@/lib/time"

export const metadata: Metadata = { title: "Today" }

function greeting(minutes: number) {
  if (minutes < 5 * 60) return "Still up"
  if (minutes < 12 * 60) return "Good morning"
  if (minutes < 17 * 60) return "Good afternoon"
  return "Good evening"
}

export default async function TodayPage() {
  const settings = await getSettings()
  const tz = settings.timezone
  const now = new Date()
  const today = todayIn(tz, now)
  const { start, end } = rangeBounds(today, today, tz)

  const [enabled, categories, blocks, open, habits, logs, focus, routines, applied] = await Promise.all([
    getEnabledFeatures(),
    listCategories(),
    listBlocks(start, end),
    listOpenTasks(),
    listHabits(),
    listHabitLogs(today, today),
    listFocusSessions(start, end),
    listRoutines(),
    appliedRoutineIds(start, end),
  ])

  const stats = computeInsights({
    from: today,
    to: today,
    today,
    tz,
    now,
    categories,
    blocks,
    focus,
    tasksDone: [],
    taskBlocks: [],
    taskFocus: [],
    habits: [],
    habitLogs: [],
  }).totals

  const has = (key: (typeof enabled)[number]) => enabled.includes(key)
  const todaysHabits = habits.filter((h) => isScheduled(h.daysOfWeek, today))
  const counts = new Map(logs.map((l) => [l.habitId, l.count]))
  const habitsMet = todaysHabits.filter((h) => (counts.get(h.id) ?? 0) >= h.targetPerDay).length
  const focusTasks = open.filter((t) => t.status === "doing" || (t.dueDate !== null && t.dueDate <= today)).slice(0, 8)
  const suggestedRoutines = !has("routines") ? [] : routines.filter((r) => r.items.length > 0 && isScheduled(r.daysOfWeek, today) && !applied.has(r.id))

  return (
    <>
      <header className="mb-7">
        <p className="text-sm font-medium text-muted-foreground">{formatDateLabel(today, { weekday: "long", day: "numeric", month: "long" })}</p>
        <h1 className="mt-1 font-heading text-3xl font-semibold tracking-tight md:text-4xl">{greeting(minutesOfDay(now, tz))}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {blocks.length ? `${blocks.length} ${blocks.length === 1 ? "block" : "blocks"} planned` : "Nothing planned yet"}
          {has("habits") && todaysHabits.length > 0 && ` · ${todaysHabits.length - habitsMet} ${todaysHabits.length - habitsMet === 1 ? "habit" : "habits"} to go`}
          {focusTasks.length > 0 && ` · ${focusTasks.length} ${focusTasks.length === 1 ? "task" : "tasks"} in focus`}
        </p>
      </header>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Planned" value={formatDuration(stats.planned)} hint={`${blocks.length} ${blocks.length === 1 ? "block" : "blocks"}`} />
        <StatTile label="Done so far" value={formatDuration(stats.tracked)} hint={stats.completionPct !== null ? `${stats.completionPct}% of past blocks` : "Mark blocks as you go"} />
        {has("focus") && <StatTile label="Focused" value={formatDuration(stats.focus)} hint={`${focus.filter((f) => f.kind === "focus").length} sessions`} />}
        {has("habits") && <StatTile label="Habits" value={`${habitsMet}/${todaysHabits.length}`} hint="done today" />}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Schedule</CardTitle>
              <CardDescription>Tick blocks off as the day goes. That is what fills your insights.</CardDescription>
              {has("planner") && (
                <CardAction>
                  <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/planner" />}>
                    Planner
                    <ArrowRight />
                  </Button>
                </CardAction>
              )}
            </CardHeader>
            <CardContent className="grid gap-4">
              <RoutineSuggestions routines={suggestedRoutines} today={today} />
              <TodayTimeline blocks={blocks} categories={categories} tasks={open} tz={tz} today={today} />
            </CardContent>
          </Card>
        </div>

        <div className="grid content-start gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Focus on</CardTitle>
              <CardDescription>In progress, due today and overdue.</CardDescription>
              <CardAction>
                <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/tasks" />}>
                  All tasks
                  <ArrowRight />
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent>
              <TaskList tasks={focusTasks} categories={categories} today={today} tz={tz} openTasks={open} quickAddDue={today} emptyText="Nothing due. Add a task above or pull one from your inbox." compact />
            </CardContent>
          </Card>

          {has("habits") && (
          <Card>
            <CardHeader>
              <CardTitle>Habits</CardTitle>
              <CardAction>
                <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/habits" />}>
                  Manage
                  <ArrowRight />
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent>
              {todaysHabits.length === 0 ? (
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Sparkles className="size-4" />
                  No habits scheduled today.
                </p>
              ) : (
                <ul className="grid gap-2">
                  {todaysHabits.map((h) => (
                    <li key={h.id} className="flex items-center gap-3">
                      <span className="min-w-0 flex-1 truncate text-sm">{h.name}</span>
                      <HabitCheck habit={h} date={today} count={counts.get(h.id) ?? 0} />
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
          )}

          {has("focus") && (
          <Button size="lg" className="h-11" nativeButton={false} render={<Link href="/focus" />}>
            <Timer />
            Start a focus session
          </Button>
          )}
        </div>
      </div>
    </>
  )
}
