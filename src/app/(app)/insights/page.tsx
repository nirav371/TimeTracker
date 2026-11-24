import type { Metadata } from "next"
import { CircleCheck, Download, TriangleAlert } from "lucide-react"
import { CategoryDot, PageHeader, StatTile } from "@/components/shared"
import { SegmentLinks } from "@/components/segment-links"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { DailyMeasureChart, DailyTimeChart } from "@/features/insights/components/insights-charts"
import { loadInsights } from "@/features/insights/queries"
import { getEnabledFeatures, getSettings, requireFeature } from "@/features/settings/queries"
import { formatMoney, workMinutes, workValue } from "@/lib/money"
import { BestHoursCard } from "@/features/insights/components/best-hours-card"
import { listFocusSamples } from "@/features/focus/queries"
import { listCheckins } from "@/features/checkins/queries"
import { bestHours } from "@/lib/wellbeing"
import { rangeBounds } from "@/lib/time"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { addDays, daysBetween, endOfMonth, formatDateLabel, formatDuration, isIsoDate, startOfMonth, startOfWeek, today as todayIn } from "@/lib/time"
import { PageQuote } from "@/components/quotes/page-quote"
import { WhyThisWorks } from "@/components/science/why-this-works"

export const metadata: Metadata = { title: "Insights" }

const MAX_SERIES = 7 // more categories than this fold into "Other"

function presets(today: string, weekStart: number) {
  const week = startOfWeek(today, weekStart)
  return {
    week: { label: "This week", from: week, to: addDays(week, 6) },
    "last-week": { label: "Last week", from: addDays(week, -7), to: addDays(week, -1) },
    month: { label: "This month", from: startOfMonth(today), to: endOfMonth(today) },
    "30d": { label: "Last 30 days", from: addDays(today, -29), to: today },
  }
}
type Preset = keyof ReturnType<typeof presets>

const pct = (n: number | null) => (n === null ? "–" : `${Math.round(n * 100)}%`)

export default async function InsightsPage({ searchParams }: PageProps<"/insights">) {
  await requireFeature("insights")
  const params = await searchParams
  const [settings, enabled] = await Promise.all([getSettings(), getEnabledFeatures()])
  const today = todayIn(settings.timezone)
  const logging = enabled.includes("timelog")
  const money = enabled.includes("hourly-rate") ? settings.prefs.money : null
  const all = presets(today, settings.weekStart)

  const named: Preset = typeof params.range === "string" && params.range in all ? (params.range as Preset) : "week"
  let preset: Preset | "custom" = named
  let { from, to } = all[named]
  if (isIsoDate(params.from) && isIsoDate(params.to) && params.from <= params.to && daysBetween(params.from, params.to) <= 366) {
    preset = "custom"
    from = params.from
    to = params.to
  }

  const r = await loadInsights(from, to)
  // Your best hours always look back 30 days, whatever range is shown.
  const best = enabled.includes("best-hours")
    ? await (async () => {
        const { start, end } = rangeBounds(addDays(today, -29), today, settings.timezone)
        const [samples, checkins] = await Promise.all([listFocusSamples(start, end), enabled.includes("checkin") ? listCheckins(start, end) : Promise.resolve([])])
        return bestHours(samples, checkins, settings.timezone, settings.dayStartHour, settings.dayEndHour)
      })()
    : null
  const work = money ? workMinutes(r.byCategory, r.categories) : 0

  // Stacked chart series: categories with tracked time, folded to "Other" past the cap.
  const tracked = r.byCategory.filter((c) => c.tracked > 0)
  const top = [...tracked].sort((a, b) => b.tracked - a.tracked).slice(0, MAX_SERIES)
  const keep = new Set(top.map((c) => c.id))
  const series = tracked.filter((c) => keep.has(c.id)).map((c) => ({ id: c.id, name: c.name, color: c.color }))
  const folded = tracked.filter((c) => !keep.has(c.id))
  const days = folded.length
    ? r.byDay.map((d) => ({ ...d, byCategory: { ...d.byCategory, other: folded.reduce((s, c) => s + (d.byCategory[c.id] ?? 0), 0) } }))
    : r.byDay
  if (folded.length) series.push({ id: "other", name: "Other", color: "#8a8a85" })

  const maxCategory = Math.max(1, ...r.byCategory.map((c) => Math.max(c.planned, c.tracked, c.goal?.target ?? 0)))
  const goals = r.byCategory.filter((c) => c.goal)
  const exportHref = (kind: string) => `/api/export?kind=${kind}&from=${from}&to=${to}`

  return (
    <>
      <PageHeader
        title="Insights"
        description={`${formatDateLabel(from, { day: "numeric", month: "short", year: "numeric" })} – ${formatDateLabel(to, { day: "numeric", month: "short", year: "numeric" })}`}
        actions={<WhyThisWorks ids={["harkin-2016-progress-monitoring", "parry-2021-logged-vs-self-report", "robinson-2011-overestimated-workweek"]} />}
      />

      <div className="mb-6 flex flex-wrap items-end gap-3">
        <SegmentLinks
          className="max-w-full overflow-x-auto"
          items={(Object.keys(all) as Preset[]).map((key) => ({ href: `/insights?range=${key}`, label: all[key].label, active: preset === key }))}
        />
        <form action="/insights" className="flex flex-wrap items-center gap-2">
          <Input type="date" name="from" defaultValue={from} aria-label="From" className="w-auto" required />
          <span className="text-muted-foreground">–</span>
          <Input type="date" name="to" defaultValue={to} aria-label="To" className="w-auto" required />
          <Button type="submit" variant={preset === "custom" ? "default" : "outline"}>
            Apply
          </Button>
        </form>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatTile label="Planned" value={formatDuration(r.totals.planned)} />
        <StatTile label="Tracked" value={formatDuration(r.totals.tracked)} hint={logging ? "Done blocks, focus and your time log" : "Done blocks + extra focus"} />
        <StatTile
          label="Plan completion"
          value={r.totals.completionPct === null ? "–" : `${r.totals.completionPct}%`}
          hint={r.totals.unreviewedBlocks ? `${r.totals.unreviewedBlocks} blocks not marked yet` : "of past planned time"}
        />
        <StatTile label="Focus" value={formatDuration(r.totals.focus)} />
        <StatTile label="Tasks done" value={r.totals.tasksDone} />
        <StatTile label="Habits" value={pct(r.totals.habitRate)} hint="of scheduled days met" />
      </div>

      {money && (
        <Card size="sm" className="mb-6">
          <CardContent className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-sm font-medium">Value of your work time</span>
            {money.hourlyRate ? (
              <>
                <span className="font-heading text-xl font-semibold tabular-nums">{formatMoney(workValue(work, money.hourlyRate), money.currency)}</span>
                <span className="text-sm text-muted-foreground">
                  {formatDuration(work)} of work at {formatMoney(money.hourlyRate, money.currency)}/h. Rest and family are never priced.
                </span>
              </>
            ) : (
              <span className="text-sm text-muted-foreground">
                <Link href="/settings#money" className="text-primary underline underline-offset-2">
                  Set your hourly rate
                </Link>{" "}
                to see it.
              </span>
            )}
          </CardContent>
        </Card>
      )}

      {best && (
        <div className="mb-6">
          <BestHoursCard data={best} />
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Tracked time per day</CardTitle>
            <CardDescription>By category. Hover a bar for the breakdown.</CardDescription>
          </CardHeader>
          <CardContent>
            {series.length ? <DailyTimeChart days={days} series={series} /> : <Empty text="No tracked time in this range yet. Mark blocks as done or finish focus sessions." />}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Planned vs tracked</CardTitle>
            <CardDescription>The faint bar is what you planned; the solid bar is what happened.</CardDescription>
          </CardHeader>
          <CardContent>
            {r.byCategory.length === 0 ? (
              <Empty text="Nothing planned or tracked in this range." />
            ) : (
              <ul className="grid gap-3">
                {r.byCategory.map((c) => (
                  <li key={c.id} className="grid gap-1">
                    <div className="flex items-center gap-2 text-sm">
                      <CategoryDot color={c.color} />
                      <span className="flex-1 truncate">{c.name}</span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        <span className="font-medium text-foreground">{formatDuration(c.tracked)}</span> / {formatDuration(c.planned)}
                      </span>
                    </div>
                    <div className="relative h-2.5 rounded-full bg-muted">
                      <div className="absolute inset-y-0 left-0 rounded-full opacity-30" style={{ width: `${(c.planned / maxCategory) * 100}%`, backgroundColor: c.color }} />
                      <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${(c.tracked / maxCategory) * 100}%`, backgroundColor: c.color }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Goals</CardTitle>
            <CardDescription>Weekly goals from Settings, scaled to {r.days} {r.days === 1 ? "day" : "days"}.</CardDescription>
          </CardHeader>
          <CardContent>
            {goals.length === 0 ? (
              <Empty text="Set a weekly goal on a category in Settings to see progress here." />
            ) : (
              <ul className="grid gap-3">
                {goals.map((c) => {
                  const g = c.goal!
                  const over = g.type === "at_most" && !g.onTrack
                  return (
                    <li key={c.id} className="grid gap-1">
                      <div className="flex items-center gap-2 text-sm">
                        <CategoryDot color={c.color} />
                        <span className="flex-1 truncate">{c.name}</span>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 text-xs font-medium",
                            g.onTrack ? "text-emerald-700 dark:text-emerald-400" : over ? "text-red-700 dark:text-red-400" : "text-amber-700 dark:text-amber-400",
                          )}
                        >
                          {g.onTrack ? <CircleCheck className="size-3.5" /> : <TriangleAlert className="size-3.5" />}
                          {g.onTrack ? (g.type === "at_most" ? "Within limit" : "Goal met") : over ? "Over limit" : "Behind"}
                        </span>
                      </div>
                      <div className="relative h-2.5 rounded-full bg-muted">
                        <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${Math.min(g.pct, 100)}%`, backgroundColor: c.color }} />
                      </div>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {formatDuration(c.tracked)} of {g.type === "at_most" ? "max " : ""}
                        {formatDuration(g.target)} · {g.pct}%
                      </p>
                    </li>
                  )
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Focus per day</CardTitle>
            <CardDescription>{formatDuration(r.totals.focus)} in total</CardDescription>
          </CardHeader>
          <CardContent>
            <DailyMeasureChart days={r.byDay} field="focus" label="Focus" unit="minutes" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tasks completed per day</CardTitle>
            <CardDescription>{r.totals.tasksDone} in total</CardDescription>
          </CardHeader>
          <CardContent>
            <DailyMeasureChart days={r.byDay} field="tasksDone" label="Tasks" unit="count" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Habits</CardTitle>
            <CardDescription>Scheduled days where the daily target was met.</CardDescription>
          </CardHeader>
          <CardContent>
            {r.habits.length === 0 ? (
              <Empty text="No habits yet." />
            ) : (
              <ul className="grid gap-3">
                {r.habits.map((h) => (
                  <li key={h.id} className="grid gap-1">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="flex-1 truncate">{h.name}</span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        <span className="font-medium text-foreground">{h.met}</span>/{h.scheduled} days · {pct(h.rate)}
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-muted">
                      <div className="h-full rounded-full" style={{ width: `${(h.rate ?? 0) * 100}%`, backgroundColor: h.color }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Estimates</CardTitle>
            <CardDescription>Finished tasks with an estimate, against the time you logged on them.</CardDescription>
          </CardHeader>
          <CardContent>
            {r.estimates.ratio === null ? (
              <Empty text="Give tasks an estimate and link blocks or focus sessions to them to see how accurate you are." />
            ) : (
              <div className="grid gap-4">
                <p className="text-sm">
                  Tasks took <span className="font-heading text-2xl font-semibold tabular-nums">{r.estimates.ratio.toFixed(1)}×</span> your estimate on average
                  <span className="text-muted-foreground"> ({formatDuration(r.estimates.actual)} vs {formatDuration(r.estimates.estimate)}, {r.estimates.compared} {r.estimates.compared === 1 ? "task" : "tasks"})</span>
                </p>
                {r.estimates.overruns.length > 0 && (
                  <ul className="grid gap-1 text-sm">
                    {r.estimates.overruns.map((o) => (
                      <li key={o.title} className="flex gap-2">
                        <span className="flex-1 truncate">{o.title}</span>
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {formatDuration(o.actual)} vs {formatDuration(o.estimate)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Daily table</CardTitle>
            <CardDescription>The numbers behind the charts.</CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-sm tabular-nums">
              <thead className="text-left text-xs text-muted-foreground">
                <tr className="border-b">
                  <th className="py-2 pr-4 font-medium">Day</th>
                  <th className="py-2 pr-4 text-right font-medium">Planned</th>
                  <th className="py-2 pr-4 text-right font-medium">Tracked</th>
                  <th className="py-2 pr-4 text-right font-medium">Focus</th>
                  <th className="py-2 text-right font-medium">Tasks done</th>
                </tr>
              </thead>
              <tbody>
                {r.byDay.map((d) => (
                  <tr key={d.date} className={cn("border-b last:border-0", d.date === r.today && "font-medium")}>
                    <td className="py-1.5 pr-4">{formatDateLabel(d.date)}</td>
                    <td className="py-1.5 pr-4 text-right">{d.planned ? formatDuration(d.planned) : "–"}</td>
                    <td className="py-1.5 pr-4 text-right">{d.tracked ? formatDuration(d.tracked) : "–"}</td>
                    <td className="py-1.5 pr-4 text-right">{d.focus ? formatDuration(d.focus) : "–"}</td>
                    <td className="py-1.5 text-right">{d.tasksDone || "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted-foreground">Export this range as CSV:</span>
        {[
          ["blocks", "Time blocks"],
          ["focus", "Focus sessions"],
          ...(logging ? [["timelog", "Time log"]] : []),
          ["tasks", "Completed tasks"],
          ["habits", "Habit logs"],
        ].map(([kind, label]) => (
          <Button key={kind} variant="outline" size="sm" nativeButton={false} render={<a href={exportHref(kind)} download />}>
            <Download />
            {label}
          </Button>
        ))}
      </div>
      <PageQuote context="insights" />
    </>
  )
}

function Empty({ text }: { text: string }) {
  return <p className="py-6 text-center text-sm text-muted-foreground">{text}</p>
}
