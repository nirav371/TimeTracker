"use client"

import Link from "next/link"
import { categoryMap } from "@/components/shared"
import { useNow } from "@/hooks/use-now"
import { cn } from "@/lib/utils"
import { formatClock, formatDuration, minutesOfDay, zonedInstant, addDays } from "@/lib/time"
import type { BlockStatus, Category, TimeBlock } from "@/lib/types"
import { layoutColumn } from "@/features/planner/layout"

type Props = {
  blocks: TimeBlock[]
  categories: Category[]
  tz: string
  today: string
  dayStartHour: number
  dayEndHour: number
  /** Server time until the client clock takes over (keeps hydration stable). */
  renderedAt: Date
}

const STATUS_LABEL: Record<BlockStatus, string> = { planned: "planned", done: "done", partial: "partly done", skipped: "skipped" }

/** Black or white text, whichever reads better on a #rrggbb colour (WCAG luminance). */
function textOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return (l + 0.05) / 0.05 > 1.05 / (l + 0.05) ? "#111" : "#fff"
}

/**
 * Your whole day as one bar: every block in its category colour (filled when
 * done, tinted while planned, faint when skipped) and a line at the time now.
 * Calm, glanceable, and every block links to the planner.
 */
export function DayRibbon({ blocks, categories, tz, today, dayStartHour, dayEndHour, renderedAt }: Props) {
  const now = useNow() ?? renderedAt
  const cats = categoryMap(categories)
  const placed = layoutColumn(blocks, zonedInstant(today, 0, tz), zonedInstant(addDays(today, 1), 0, tz))

  // The visible range: your planner hours, widened to fit any block outside them.
  const start = Math.min(dayStartHour * 60, ...placed.map((p) => Math.floor(p.startMin / 60) * 60))
  const end = Math.max(dayEndHour * 60, ...placed.map((p) => Math.ceil(p.endMin / 60) * 60))
  const span = Math.max(60, end - start)
  const pct = (min: number) => `${((min - start) / span) * 100}%`
  const nowMin = minutesOfDay(now, tz)
  const hours = Array.from({ length: Math.floor(span / 60) + 1 }, (_, i) => start + i * 60)
  const labelEvery = span > 12 * 60 ? 3 : 2

  const done = blocks.filter((b) => b.status === "done" || b.status === "partial").length
  const plannedLeft = blocks.filter((b) => b.status === "planned" && b.endsAt > now).reduce((s, b) => s + (b.endsAt.getTime() - Math.max(b.startsAt.getTime(), now.getTime())) / 60_000, 0)

  return (
    <section aria-labelledby="ribbon-h" className="glass-surface rounded-xl bg-card p-4 ring-1 ring-foreground/10 md:px-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="ribbon-h" className="text-sm font-medium">
          Day at a glance
        </h2>
        <p className="text-xs text-muted-foreground">
          {blocks.length === 0
            ? "Nothing planned yet."
            : `${done} of ${blocks.length} ${blocks.length === 1 ? "block" : "blocks"} done${plannedLeft > 0 ? ` · ${formatDuration(plannedLeft)} still planned` : ""}`}
        </p>
      </div>

      <div className="relative mt-3 h-14 overflow-hidden rounded-lg bg-muted/60">
        {hours.slice(1, -1).map((h) => (
          <span key={h} aria-hidden className="absolute inset-y-0 w-px bg-border/70" style={{ left: pct(h) }} />
        ))}
        <ul aria-label="Today's blocks">
          {placed.map(({ block, startMin, endMin, lane, lanes }) => {
            const color = cats.get(block.categoryId ?? "")?.color ?? "#94a3b8"
            const label = `${block.title}, ${formatClock(minutesOfDay(block.startsAt, tz))} to ${formatClock(minutesOfDay(block.endsAt, tz))}, ${STATUS_LABEL[block.status]}`
            return (
              <li key={block.id} className="absolute" style={{ left: pct(startMin), width: `calc(${pct(endMin)} - ${pct(startMin)})`, top: `${(lane / lanes) * 100}%`, height: `${100 / lanes}%` }}>
                <Link
                  href="/planner"
                  aria-label={label}
                  title={label}
                  className={cn(
                    "block size-full overflow-hidden rounded-[5px] border-l-[3px] px-1.5 py-1 text-[11px] leading-tight font-medium outline-none ring-offset-1 ring-offset-card focus-visible:ring-2 focus-visible:ring-ring",
                    block.status === "skipped" && "opacity-35",
                  )}
                  style={{
                    borderColor: color,
                    // Partly done is drawn solid too, with a dashed edge, so its text stays readable.
                    backgroundColor: block.status === "done" || block.status === "partial" ? color : `${color}38`,
                    borderStyle: block.status === "partial" ? "dashed" : undefined,
                    color: block.status === "done" || block.status === "partial" ? textOn(color) : undefined,
                  }}
                >
                  <span className="block truncate">{block.title}</span>
                </Link>
              </li>
            )
          })}
        </ul>
        {nowMin >= start && nowMin <= end && (
          <span aria-hidden className="absolute inset-y-0 z-10 w-0.5 bg-red-500" style={{ left: pct(nowMin) }}>
            <span className="absolute -top-1 -left-[3px] size-2 rounded-full bg-red-500" />
          </span>
        )}
      </div>

      <div aria-hidden className="relative mt-1 h-4 text-[11px] text-muted-foreground tabular-nums">
        {hours
          .filter((h, i) => i % labelEvery === 0 && h < end)
          .map((h) => (
            <span key={h} className="absolute -translate-x-1/2 first:translate-x-0" style={{ left: pct(h) }}>
              {formatClock(h % (24 * 60))}
            </span>
          ))}
      </div>
    </section>
  )
}
