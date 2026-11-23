import type { Metadata } from "next"
import Link from "next/link"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { PageHeader } from "@/components/shared"
import { SegmentLinks } from "@/components/segment-links"
import { Button } from "@/components/ui/button"
import { PlannerBoard } from "@/features/planner/components/planner-board"
import { PlannerWeekList } from "@/features/planner/components/week-list"
import { getLayout } from "@/features/settings/appearance"
import { listBlocks } from "@/features/planner/queries"
import { getSettings, listCategories, requireFeature } from "@/features/settings/queries"
import { listOpenTasks, listUnscheduledTaskIds } from "@/features/tasks/queries"
import { addDays, datesInRange, formatDateLabel, isIsoDate, rangeBounds, startOfWeek, today as todayIn } from "@/lib/time"
import { PageQuote } from "@/components/quotes/page-quote"
import { WhyThisWorks } from "@/components/science/why-this-works"

export const metadata: Metadata = { title: "Planner" }

export default async function PlannerPage({ searchParams }: PageProps<"/planner">) {
  await requireFeature("planner")
  const params = await searchParams
  const settings = await getSettings()
  const phone = (await getLayout()) === "phone"
  const tz = settings.timezone
  const today = todayIn(tz)
  const view = params.view === "week" ? "week" : "day"
  const date = isIsoDate(params.date) ? params.date : today

  const first = view === "week" ? startOfWeek(date, settings.weekStart) : date
  const last = view === "week" ? addDays(first, 6) : date
  const dates = datesInRange(first, last)
  const { start, end } = rangeBounds(first, last, tz)
  const step = view === "week" ? 7 : 1

  const [blocks, categories, open, unscheduledIds] = await Promise.all([
    listBlocks(start, end),
    listCategories(),
    listOpenTasks(),
    listUnscheduledTaskIds(new Date()),
  ])

  const href = (d: string, v = view) => `/planner?view=${v}&date=${d}`
  const title =
    view === "week"
      ? `${formatDateLabel(first, { day: "numeric", month: "short" })} – ${formatDateLabel(last, { day: "numeric", month: "short", year: "numeric" })}`
      : formatDateLabel(date, { weekday: "long", day: "numeric", month: "long" })

  return (
    <>
      <PageHeader
        title="Planner"
        description={
          phone
            ? "Tap an empty slot to add a block. Long-press a block to move it. Swipe sideways to change day."
            : "Click an empty slot to add a block. Drag to move, drag the bottom edge to resize. Focus a block and use Alt + arrows to move it."
        }
        actions={
          <>
            <WhyThisWorks ids={["buehler-1994-planning-fallacy", "gollwitzer-sheeran-2006-ii-meta", "schmidt-2007-time-of-day"]} />
            <SegmentLinks
              items={[
                { href: href(date, "day"), label: "Day", active: view === "day" },
                { href: href(date, "week"), label: "Week", active: view === "week" },
              ]}
            />
          </>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button variant="outline" size="icon" aria-label={view === "week" ? "Previous week" : "Previous day"} nativeButton={false} render={<Link href={href(addDays(date, -step))} />}>
          <ChevronLeft />
        </Button>
        <Button variant="outline" size="icon" aria-label={view === "week" ? "Next week" : "Next day"} nativeButton={false} render={<Link href={href(addDays(date, step))} />}>
          <ChevronRight />
        </Button>
        <Button variant="outline" nativeButton={false} render={<Link href={href(today)} />}>
          Today
        </Button>
        <h2 className="ml-2 font-heading text-lg font-medium">{title}</h2>
      </div>
      {phone && view === "week" ? (
        <PlannerWeekList dates={dates} today={today} tz={tz} blocks={blocks} categories={categories} />
      ) : (
      <PlannerBoard
        swipe={phone && view === "day" ? { prev: href(addDays(date, -1)), next: href(addDays(date, 1)) } : undefined}
        view={view}
        dates={dates}
        today={today}
        tz={tz}
        dayStartHour={settings.dayStartHour}
        dayEndHour={settings.dayEndHour}
        blocks={blocks}
        categories={categories}
        tasks={open}
        unscheduled={open.filter((t) => unscheduledIds.has(t.id))}
      />
      )}
      <PageQuote context="planner" />
    </>
  )
}
