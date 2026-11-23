import Link from "next/link"
import { Check, ChevronRight, CircleDashed, CircleSlash } from "lucide-react"
import { categoryMap, CategoryDot } from "@/components/shared"
import { cn } from "@/lib/utils"
import { addDays, dateKey, formatClock, formatDateLabel, formatDuration, minutesBetween, minutesOfDay } from "@/lib/time"
import type { BlockStatus, Category, TimeBlock } from "@/lib/types"

const STATUS_ICON: Partial<Record<BlockStatus, typeof Check>> = { done: Check, partial: CircleDashed, skipped: CircleSlash }
const STATUS_LABEL: Record<BlockStatus, string> = { planned: "planned", done: "done", partial: "partly done", skipped: "skipped" }

/**
 * The week on a phone: seven short lists instead of seven squeezed columns.
 * Each day opens in the day planner.
 */
export function PlannerWeekList({ dates, today, tz, blocks, categories }: { dates: string[]; today: string; tz: string; blocks: TimeBlock[]; categories: Category[] }) {
  const cats = categoryMap(categories)
  return (
    <ol className="grid gap-3">
      {dates.map((date) => {
        const day = blocks.filter((b) => dateKey(b.startsAt, tz) === date).sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())
        const planned = day.reduce((s, b) => s + minutesBetween(b.startsAt, b.endsAt), 0)
        const isToday = date === today
        return (
          <li key={date} className={cn("glass-surface overflow-hidden rounded-xl bg-card ring-1", isToday ? "ring-primary/50" : "ring-foreground/10")}>
            <Link href={`/planner?view=day&date=${date}`} className="flex min-h-12 items-center gap-3 px-4 py-2.5 outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring">
              <span className="min-w-0 flex-1">
                <span className={cn("block font-medium", isToday && "text-primary")}>
                  {isToday ? "Today" : date === addDays(today, 1) ? "Tomorrow" : formatDateLabel(date, { weekday: "long" })}
                  <span className="font-normal text-muted-foreground"> · {formatDateLabel(date, { day: "numeric", month: "short" })}</span>
                </span>
                <span className="block text-xs text-muted-foreground">{day.length ? `${day.length} ${day.length === 1 ? "block" : "blocks"} · ${formatDuration(planned)}` : "Nothing planned"}</span>
              </span>
              <ChevronRight className="size-4 text-muted-foreground" />
            </Link>
            {day.length > 0 && (
              <ul className="grid gap-1 border-t border-border px-4 py-2.5">
                {day.map((b) => {
                  const Icon = STATUS_ICON[b.status]
                  const cat = cats.get(b.categoryId ?? "")
                  return (
                    <li key={b.id} className={cn("flex items-center gap-2.5 text-sm", b.status === "skipped" && "text-muted-foreground line-through")}>
                      <span className="w-[5.5rem] shrink-0 text-xs text-muted-foreground tabular-nums">
                        {formatClock(minutesOfDay(b.startsAt, tz))}–{formatClock(minutesOfDay(b.endsAt, tz))}
                      </span>
                      <CategoryDot color={cat?.color ?? "#94a3b8"} />
                      <span className="min-w-0 flex-1 truncate">{b.title}</span>
                      {Icon && <Icon aria-label={STATUS_LABEL[b.status]} className="size-3.5 shrink-0 text-muted-foreground" />}
                    </li>
                  )
                })}
              </ul>
            )}
          </li>
        )
      })}
    </ol>
  )
}
