import type { Metadata } from "next"
import { LayoutGrid } from "lucide-react"
import { EmptyState } from "@/components/shared"
import { DashboardCustomizer } from "@/features/today/components/dashboard-customizer"
import { getLayout } from "@/features/settings/appearance"
import { loadToday } from "@/features/today/data"
import { WIDGET_RENDERERS } from "@/features/today/widgets"
import { featureLabel } from "@/lib/features"
import { cn } from "@/lib/utils"
import { formatDateLabel, minutesOfDay } from "@/lib/time"
import { arrangeWidgets, WIDGET_IDS, widgetFeatures, widgetSpans } from "@/lib/widgets"

export const metadata: Metadata = { title: "Today" }

function greeting(minutes: number) {
  if (minutes < 5 * 60) return "Still up"
  if (minutes < 12 * 60) return "Good morning"
  if (minutes < 17 * 60) return "Good afternoon"
  return "Good evening"
}

const plural = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`

export default async function TodayPage({ searchParams }: PageProps<"/today">) {
  const params = await searchParams
  const layout = await getLayout()
  const data = await loadToday(layout)
  const { blocks, habits, habitsMet, focusTasks, widgets, enabled, settings, now, tz, today } = data
  const wide = widgetSpans(widgets)
  const habitsLeft = habits.length - habitsMet
  const openFromUrl = params.customize === "1"

  const summary = [
    blocks.length ? `${plural(blocks.length, "block")} planned` : "Nothing planned yet",
    habits.length > 0 && (habitsLeft === 0 ? "habits done" : `${plural(habitsLeft, "habit")} to go`),
    focusTasks.length > 0 && `${plural(focusTasks.length, "task")} in focus`,
  ].filter(Boolean)

  const dashboard = settings.prefs.dashboard[layout]
  const slots = arrangeWidgets(dashboard, enabled, layout).map(({ widget, hidden, available }) => ({
    id: widget.id,
    label: widget.label,
    description: widget.description,
    hidden,
    available,
    featureLabel: widgetFeatures(widget).map(featureLabel).join(" or "),
  }))

  return (
    <>
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{formatDateLabel(today, { weekday: "long", day: "numeric", month: "long" })}</p>
          <h1 className="mt-1 font-heading text-3xl font-semibold tracking-tight md:text-4xl">{greeting(minutesOfDay(now, tz))}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{summary.join(" · ")}</p>
        </div>
        {/* The key remounts the dialog when the palette links here with ?customize=1. */}
        <DashboardCustomizer key={openFromUrl ? "url" : "page"} device={layout} sizes={dashboard.sizes} slots={slots} defaults={slots.map((s) => s.id).sort((a, b) => WIDGET_IDS.indexOf(a) - WIDGET_IDS.indexOf(b))} openFromUrl={openFromUrl} />
      </header>

      {widgets.length === 0 ? (
        <EmptyState icon={LayoutGrid} title="Your dashboard is empty">
          Use Customize to choose the widgets you want to see here.
        </EmptyState>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {widgets.map((w, i) => {
            const Widget = WIDGET_RENDERERS[w.id]
            return (
              <div key={w.id} className={cn("min-w-0", wide[i] && "lg:col-span-2")}>
                <Widget {...data} />
              </div>
            )
          })}
        </div>
      )}
    </>
  )
}
