import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { DashboardBoard, type BoardSlot } from "@/features/today/components/dashboard-board"
import { getLayout } from "@/features/settings/appearance"
import { getSettings } from "@/features/settings/queries"
import { loadToday } from "@/features/today/data"
import { WIDGET_RENDERERS } from "@/features/today/widgets"
import { featureLabel } from "@/lib/features"
import { formatDateLabel, minutesOfDay } from "@/lib/time"
import { DEFAULT_DASHBOARD } from "@/lib/prefs"
import { arrangeWidgets, restingWidgets, widgetFeatures } from "@/lib/widgets"

export const metadata: Metadata = { title: "Today" }

function greeting(minutes: number) {
  if (minutes < 5 * 60) return "Still up"
  if (minutes < 12 * 60) return "Good morning"
  if (minutes < 17 * 60) return "Good afternoon"
  return "Good evening"
}

const plural = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`
const PART_WORDS = { morning: "this morning", afternoon: "this afternoon", evening: "this evening" } as const

/**
 * A component, not inline JSX: a plain element with several children passed
 * straight into the (client) board drew React's "unique key" warning in
 * development; a server component's output doesn't.
 */
function TodayHeader({ date, greeting, summary }: { date: string; greeting: string; summary: string }) {
  return (
    <div>
      <p className="text-sm font-medium text-muted-foreground">{date}</p>
      <h1 className="mt-1 font-heading text-3xl font-semibold tracking-tight md:text-4xl">{greeting}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{summary}</p>
    </div>
  )
}

export default async function TodayPage({ searchParams }: PageProps<"/today">) {
  const params = await searchParams
  // A first visit goes through the welcome once; it never opens again after that.
  if (!(await getSettings()).prefs.welcome.done) redirect("/welcome")
  const layout = await getLayout()
  const data = await loadToday(layout)
  const { blocks, habits, habitsMet, focusTasks, widgets, enabled, settings, now, tz, today } = data
  const habitsLeft = habits.length - habitsMet

  const summary = [
    blocks.length ? `${plural(blocks.length, "block")} planned` : "Nothing planned yet",
    habits.length > 0 && (habitsLeft === 0 ? "habits done" : `${plural(habitsLeft, "habit")} to go`),
    focusTasks.length > 0 && `${plural(focusTasks.length, "task")} in focus`,
  ].filter(Boolean)

  const slots: BoardSlot[] = arrangeWidgets(settings.prefs.dashboard[layout], enabled, layout).map(({ widget, size, hidden, available }) => ({
    id: widget.id,
    label: widget.label,
    description: widget.description,
    size,
    defaultSize: layout === "phone" ? "full" : widget.size,
    hidden,
    available,
    featureLabel: widgetFeatures(widget).map(featureLabel).join(" or "),
  }))
  const nodes = Object.fromEntries(
    widgets.map((w) => {
      const Widget = WIDGET_RENDERERS[w.id]
      return [w.id, <Widget key={w.id} {...data} />]
    }),
  )

  return (
    <DashboardBoard
      // Remount when the palette opens edit mode with ?customize=1.
      key={params.customize === "1" ? "edit" : "view"}
      device={layout}
      startEditing={params.customize === "1"}
      slots={slots}
      nodes={nodes}
      defaults={arrangeWidgets(DEFAULT_DASHBOARD, enabled, layout).map((s) => s.widget.id)}
      resting={
        enabled.includes("adaptive-today")
          ? { ids: restingWidgets(widgets.map((w) => w.id), data.part), part: PART_WORDS[data.part], showingAll: params.all === "1" }
          : undefined
      }
      header={<TodayHeader date={formatDateLabel(today, { weekday: "long", day: "numeric", month: "long" })} greeting={greeting(minutesOfDay(now, tz))} summary={summary.join(" · ")} />}
    />
  )
}
