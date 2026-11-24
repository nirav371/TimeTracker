import type { Metadata } from "next"
import Link from "next/link"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { PageQuote } from "@/components/quotes/page-quote"
import { WhyThisWorks } from "@/components/science/why-this-works"
import { CategoryDot, PageHeader, StatTile } from "@/components/shared"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { listFocusSessions } from "@/features/focus/queries"
import { listBlocks } from "@/features/planner/queries"
import { getLayout } from "@/features/settings/appearance"
import { getEnabledFeatures, getSettings, listCategories, requireFeature } from "@/features/settings/queries"
import { listOpenTasks } from "@/features/tasks/queries"
import { LogDay } from "@/features/timelog/components/log-day"
import { TimerCard } from "@/features/timelog/components/timer-card"
import { getRunningEntry, listEntries, recentActivities } from "@/features/timelog/queries"
import { computeInsights } from "@/lib/insights"
import { formatMoney, workMinutes, workValue } from "@/lib/money"
import { coveredIntervals, dayLog, dayWindow, findGaps, untrackedMinutes } from "@/lib/timelog"
import { addDays, formatDateLabel, formatDuration, isIsoDate, rangeBounds, today as todayIn } from "@/lib/time"

export const metadata: Metadata = { title: "Time log" }

export default async function TimeLogPage({ searchParams }: PageProps<"/log">) {
  await requireFeature("timelog")
  const params = await searchParams
  const [settings, enabled, categories, layout] = await Promise.all([getSettings(), getEnabledFeatures(), listCategories(), getLayout()])
  const phone = layout === "phone"
  const tz = settings.timezone
  const now = new Date()
  const today = todayIn(tz, now)
  // Days still to come have nothing to log yet.
  const date = isIsoDate(params.date) && params.date <= today ? params.date : today
  const isToday = date === today
  const { start, end } = rangeBounds(date, date, tz)

  const [entries, blocks, focus, running, recent, open] = await Promise.all([
    listEntries(start, end),
    listBlocks(start, end),
    listFocusSessions(start, end),
    getRunningEntry(),
    recentActivities(12),
    listOpenTasks(),
  ])

  const gaps = findGaps(dayWindow(date, tz, settings, now), coveredIntervals({ blocks, focus, entries, now }), blocks)
  const items = dayLog({ entries, blocks, focus, gaps })
  const report = computeInsights({ from: date, to: date, today, tz, now, categories, blocks, focus, entries, tasksDone: [], taskBlocks: [], taskFocus: [], habits: [], habitLogs: [] })
  const tracked = report.byCategory.filter((c) => c.tracked > 0).sort((a, b) => b.tracked - a.tracked)
  const total = report.totals.tracked
  const untracked = untrackedMinutes(gaps)

  // The value of time: work categories only, and only once you've set a rate.
  const money = enabled.includes("hourly-rate") ? settings.prefs.money : null
  const work = money ? workMinutes(report.byCategory, categories) : 0
  const plannedNow = isToday ? blocks.find((b) => b.status === "planned" && b.startsAt <= now && b.endsAt > now) : undefined

  const href = (d: string) => (d === today ? "/log" : `/log?date=${d}`)
  const label = isToday ? `Today, ${formatDateLabel(date)}` : date === addDays(today, -1) ? `Yesterday, ${formatDateLabel(date)}` : formatDateLabel(date, { weekday: "long", day: "numeric", month: "long" })

  // The same pieces, arranged per design: on the phone the timer comes first, in thumb reach.
  const timer = isToday ? (
    <Card>
      <CardHeader>
        <CardTitle>{running ? "Running now" : "Start the timer"}</CardTitle>
        <CardDescription>{running ? "It keeps running if you close the app. Stop it when you switch." : "Name what you're starting. One timer runs at a time."}</CardDescription>
      </CardHeader>
      <CardContent>
        <TimerCard
          running={running}
          recent={recent}
          categories={categories}
          planned={plannedNow ? { title: plannedNow.title, categoryId: plannedNow.categoryId, taskId: plannedNow.taskId } : null}
        />
      </CardContent>
    </Card>
  ) : null

  const log = (
    <LogDay
      items={items}
      date={date}
      tz={tz}
      categories={categories}
      tasks={open.map((t) => ({ id: t.id, title: t.title, categoryId: t.categoryId }))}
      suggestions={[...new Set(recent.map((r) => r.title))]}
    />
  )

  const tiles = (
    <div className="grid grid-cols-2 gap-3">
      <StatTile label="Tracked" value={formatDuration(total)} hint={report.totals.planned ? `of ${formatDuration(report.totals.planned)} planned` : undefined} />
      <StatTile label="Not logged" value={formatDuration(untracked)} hint={gaps.length ? `in ${gaps.length} ${gaps.length === 1 ? "gap" : "gaps"}` : "No gaps"} />
    </div>
  )

  const breakdown =
    tracked.length > 0 ? (
      <Card size="sm">
        <CardHeader>
          <CardTitle className="text-sm">Where it went</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3">
          <div className="flex h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden>
            {tracked.map((c) => (
              <span key={c.id} style={{ width: `${(c.tracked / total) * 100}%`, backgroundColor: c.color }} />
            ))}
          </div>
          <ul className="grid gap-1.5 text-sm">
            {tracked.map((c) => (
              <li key={c.id} className="flex items-center gap-2">
                <CategoryDot color={c.color} />
                <span className="min-w-0 flex-1 truncate">{c.name}</span>
                <span className="text-muted-foreground tabular-nums">{formatDuration(c.tracked)}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    ) : null

  const value = money ? (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="text-sm">Value of your work time</CardTitle>
        <CardDescription>Work categories only. Rest, family and play are never priced.</CardDescription>
      </CardHeader>
      <CardContent>
        {money.hourlyRate ? (
          <p className="text-sm">
            <span className="font-heading text-xl font-semibold tabular-nums">{formatMoney(workValue(work, money.hourlyRate), money.currency)}</span>
            <span className="text-muted-foreground">
              {" "}
              for {formatDuration(work)} at {formatMoney(money.hourlyRate, money.currency)}/h
            </span>
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            <Link href="/settings#money" className="text-primary underline underline-offset-2">
              Set your hourly rate
            </Link>{" "}
            to see what your work time is worth.
          </p>
        )}
      </CardContent>
    </Card>
  ) : null

  return (
    <>
      <PageHeader
        title="Time log"
        description="What really happened, minute by minute. Time it as you go, or fill it in later while you still remember."
        actions={<WhyThisWorks ids={["parry-2021-logged-vs-self-report", "harkin-2016-progress-monitoring", "kahneman-2004-day-reconstruction"]} />}
      />

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Button variant="outline" size="icon" aria-label="Previous day" nativeButton={false} render={<Link href={href(addDays(date, -1))} />}>
          <ChevronLeft />
        </Button>
        <Button variant="outline" size="icon" aria-label="Next day" disabled={isToday} nativeButton={false} render={<Link href={href(addDays(date, 1))} aria-disabled={isToday} />}>
          <ChevronRight />
        </Button>
        <h2 className="ml-1 font-heading text-lg font-medium">{label}</h2>
        {!isToday && (
          <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/log" />}>
            Back to today
          </Button>
        )}
      </div>

      {phone ? (
        <div className="grid gap-6">
          {timer}
          {tiles}
          {log}
          {breakdown}
          {value}
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <div className="grid content-start gap-6">
            {timer}
            {log}
          </div>
          <aside aria-label="Summary" className="grid content-start gap-4">
            {tiles}
            {breakdown}
            {value}
          </aside>
        </div>
      )}

      <PageQuote context="insights" />
    </>
  )
}
