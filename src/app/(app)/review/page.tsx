import type { Metadata } from "next"
import Link from "next/link"
import { ChevronLeft, ChevronRight, Star } from "lucide-react"
import { CategoryDot, PageHeader, StatTile } from "@/components/shared"
import { SegmentLinks } from "@/components/segment-links"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { loadInsights } from "@/features/insights/queries"
import { ReviewForm } from "@/features/review/components/review-form"
import { getReview, listReviews } from "@/features/review/queries"
import { getEnabledFeatures, getSettings, requireFeature } from "@/features/settings/queries"
import { getReflection } from "@/features/reflections/queries"
import { SweepCard, WoopCard } from "@/features/reflections/components/week-rituals"
import { listStaleTasks } from "@/features/tasks/queries"
import { addDays, formatDateLabel, formatDuration, isIsoDate, startOfWeek, today as todayIn } from "@/lib/time"
import type { ReviewPeriod } from "@/lib/types"
import { PageQuote } from "@/components/quotes/page-quote"
import { WhyThisWorks } from "@/components/science/why-this-works"

export const metadata: Metadata = { title: "Review" }

export default async function ReviewPage({ searchParams }: PageProps<"/review">) {
  await requireFeature("review")
  const params = await searchParams
  const [settings, enabled] = await Promise.all([getSettings(), getEnabledFeatures()])
  const today = todayIn(settings.timezone)
  const period: ReviewPeriod = params.period === "day" ? "day" : "week"
  const date = isIsoDate(params.date) ? params.date : today
  const start = period === "week" ? startOfWeek(date, settings.weekStart) : date
  const end = period === "week" ? addDays(start, 6) : start
  const step = period === "week" ? 7 : 1

  const [review, history, r] = await Promise.all([getReview(period, start), listReviews(), loadInsights(start, end)])
  // Weekly rituals: the WOOP plan, and (this week only) the let-it-go sweep.
  const thisWeek = period === "week" && start === startOfWeek(today, settings.weekStart)
  const woopOn = period === "week" && enabled.includes("woop")
  const sweepOn = thisWeek && enabled.includes("let-go")
  const [woop, sweep] = await Promise.all([woopOn ? getReflection("woop", start) : Promise.resolve(null), sweepOn ? getReflection("sweep", start) : Promise.resolve(null)])
  const stale = sweepOn ? await listStaleTasks(21, sweep?.kept ?? []) : []
  const href = (p: ReviewPeriod, d: string) => `/review?period=${p}&date=${d}`
  const label =
    period === "week"
      ? `Week of ${formatDateLabel(start, { day: "numeric", month: "long" })}`
      : formatDateLabel(start, { weekday: "long", day: "numeric", month: "long" })
  const topCategories = [...r.byCategory].filter((c) => c.tracked > 0).sort((a, b) => b.tracked - a.tracked).slice(0, 5)

  return (
    <>
      <PageHeader
        title="Review"
        description="A few minutes of reflection turns tracked time into better plans."
        actions={
          <>
            <WhyThisWorks ids={["di-stefano-reflection", "seligman-2005-three-good-things", "macan-1994-process-model"]} />
            <SegmentLinks
              items={[
                { href: href("day", date), label: "Daily", active: period === "day" },
                { href: href("week", date), label: "Weekly", active: period === "week" },
              ]}
            />
          </>
        }
      />
      <div className="mb-4 flex items-center gap-2">
        <Button variant="outline" size="icon" aria-label="Previous" nativeButton={false} render={<Link href={href(period, addDays(start, -step))} />}>
          <ChevronLeft />
        </Button>
        <Button variant="outline" size="icon" aria-label="Next" disabled={addDays(start, step) > today} nativeButton={false} render={<Link href={href(period, addDays(start, step))} />}>
          <ChevronRight />
        </Button>
        <h2 className="ml-2 font-heading text-lg font-medium">{label}</h2>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="grid content-start gap-4">
          <div className="grid grid-cols-2 gap-3">
            <StatTile label="Tracked" value={formatDuration(r.totals.tracked)} hint={`of ${formatDuration(r.totals.planned)} planned`} />
            <StatTile label="Plan completion" value={r.totals.completionPct === null ? "–" : `${r.totals.completionPct}%`} />
            <StatTile label="Focus" value={formatDuration(r.totals.focus)} />
            <StatTile label="Tasks done" value={r.totals.tasksDone} hint={r.totals.habitRate === null ? undefined : `Habits ${Math.round(r.totals.habitRate * 100)}%`} />
          </div>
          {topCategories.length > 0 && (
            <Card size="sm">
              <CardHeader>
                <CardTitle>Where the time went</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="grid gap-1.5 text-sm">
                  {topCategories.map((c) => (
                    <li key={c.id} className="flex items-center gap-2">
                      <CategoryDot color={c.color} />
                      <span className="flex-1">{c.name}</span>
                      <span className="tabular-nums">{formatDuration(c.tracked)}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
          {history.length > 0 && (
            <Card size="sm">
              <CardHeader>
                <CardTitle>Past reviews</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="grid gap-1 text-sm">
                  {history.map((h) => (
                    <li key={h.id}>
                      <Link href={href(h.period, h.periodStart)} className="flex items-center gap-2 rounded-md px-1 py-1 hover:bg-muted">
                        <span className="w-14 text-xs text-muted-foreground">{h.period === "week" ? "Week" : "Day"}</span>
                        <span className="flex-1">{formatDateLabel(h.periodStart, { day: "numeric", month: "short", year: "numeric" })}</span>
                        {h.rating && (
                          <span className="inline-flex items-center gap-0.5 text-xs tabular-nums">
                            {h.rating}
                            <Star className="size-3 fill-amber-400 text-amber-400" />
                          </span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>
        <Card>
          <CardHeader>
            <CardTitle>{period === "week" ? "Weekly reflection" : "Daily reflection"}</CardTitle>
            <CardDescription>{review ? "Saved. Edit any time." : "Not written yet."}</CardDescription>
          </CardHeader>
          <CardContent>
            <ReviewForm key={`${period}-${start}`} period={period} periodStart={start} review={review} />
          </CardContent>
        </Card>
      </div>

      {(woopOn || sweepOn) && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          {woopOn && <WoopCard key={start} weekStart={start} woop={woop} />}
          {sweepOn && <SweepCard key={start} weekStart={start} tasks={stale} today={today} tz={settings.timezone} />}
        </div>
      )}
      <PageQuote context="review" />
    </>
  )
}
