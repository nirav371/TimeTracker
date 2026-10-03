"use client"

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, type ChartConfig } from "@/components/ui/chart"
import { formatDateLabel, formatDuration } from "@/lib/time"
import type { DayStats } from "@/lib/insights"

type Series = { id: string; name: string; color: string }

type TooltipRow = { dataKey?: string | number; name?: string | number; value?: number | string; color?: string }

function TooltipBox({ active, payload, label, format }: { active?: boolean; payload?: readonly TooltipRow[]; label?: string | number; format: (n: number) => string }) {
  const rows = (payload ?? []).filter((p) => Number(p.value) > 0)
  if (!active || rows.length === 0) return null
  const total = rows.reduce((s, r) => s + Number(r.value), 0)
  return (
    <div className="grid min-w-36 gap-1.5 rounded-lg bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-md ring-1 ring-foreground/10">
      <p className="font-medium">{typeof label === "string" ? formatDateLabel(label) : label}</p>
      {[...rows].reverse().map((r) => (
        <div key={String(r.dataKey)} className="flex items-center gap-2">
          <span className="size-2.5 shrink-0 rounded-[3px]" style={{ backgroundColor: r.color }} />
          <span className="flex-1 text-muted-foreground">{r.name}</span>
          <span className="font-mono font-medium tabular-nums">{format(Number(r.value))}</span>
        </div>
      ))}
      {rows.length > 1 && (
        <div className="flex justify-between border-t pt-1 font-medium">
          <span>Total</span>
          <span className="font-mono tabular-nums">{format(total)}</span>
        </div>
      )}
    </div>
  )
}

const durationTick = (m: number) => (m === 0 ? "0" : m < 60 ? `${m}m` : `${+(m / 60).toFixed(1)}h`)
const dayTick = (d: string, many: boolean) => formatDateLabel(d, many ? { day: "numeric" } : { weekday: "short", day: "numeric" })

/** Tracked minutes per day, stacked by category. */
export function DailyTimeChart({ days, series }: { days: DayStats[]; series: Series[] }) {
  // Keys are positional so category ids never end up in CSS variable names.
  const config: ChartConfig = Object.fromEntries(series.map((s, i) => [`c${i}`, { label: s.name, color: s.color }]))
  const data = days.map((d) => ({ date: d.date, ...Object.fromEntries(series.map((s, i) => [`c${i}`, d.byCategory[s.id] ?? 0])) }))
  const many = days.length > 10
  return (
    <ChartContainer config={config} className="aspect-auto h-72 w-full">
      <BarChart data={data} margin={{ left: 0, right: 8, top: 8 }} barCategoryGap={many ? 2 : "20%"}>
        <CartesianGrid vertical={false} strokeDasharray="0" />
        <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} tickFormatter={(d: string) => dayTick(d, many)} minTickGap={8} />
        <YAxis tickLine={false} axisLine={false} width={40} tickFormatter={durationTick} allowDecimals={false} />
        <ChartTooltip cursor={{ fillOpacity: 0.4 }} content={(p) => <TooltipBox {...(p as object)} format={formatDuration} />} />
        <ChartLegend content={<ChartLegendContent className="flex-wrap" />} />
        {series.map((s, i) => (
          <Bar
            key={s.id}
            dataKey={`c${i}`}
            name={s.name}
            stackId="day"
            fill={`var(--color-c${i})`}
            stroke="var(--card)"
            strokeWidth={2}
            radius={i === series.length - 1 ? [4, 4, 0, 0] : 0}
          />
        ))}
      </BarChart>
    </ChartContainer>
  )
}

/** One measure per day, e.g. focus minutes or tasks completed. */
export function DailyMeasureChart({ days, field, label, unit }: { days: DayStats[]; field: "focus" | "tasksDone"; label: string; unit: "minutes" | "count" }) {
  const config: ChartConfig = { v: { label, color: "var(--primary)" } }
  const data = days.map((d) => ({ date: d.date, v: d[field] }))
  const many = days.length > 10
  const format = unit === "minutes" ? formatDuration : (n: number) => String(n)
  return (
    <ChartContainer config={config} className="aspect-auto h-48 w-full">
      <BarChart data={data} margin={{ left: 0, right: 8, top: 8 }} barCategoryGap={many ? 2 : "25%"}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} tickFormatter={(d: string) => dayTick(d, many)} minTickGap={8} />
        <YAxis tickLine={false} axisLine={false} width={40} tickFormatter={unit === "minutes" ? durationTick : undefined} allowDecimals={false} />
        <ChartTooltip cursor={{ fillOpacity: 0.4 }} content={(p) => <TooltipBox {...(p as object)} format={format} />} />
        <Bar dataKey="v" name={label} fill="var(--color-v)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartContainer>
  )
}
