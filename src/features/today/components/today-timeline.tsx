"use client"

import { useOptimistic, useState } from "react"
import { Check, CircleDashed, CircleSlash, Plus, Undo2 } from "lucide-react"
import { categoryMap, CategoryTag } from "@/components/shared"
import { Button } from "@/components/ui/button"
import { useAction } from "@/hooks/use-action"
import { useNow } from "@/hooks/use-now"
import { cn } from "@/lib/utils"
import { formatDuration, formatTime, minutesBetween, minutesOfDay } from "@/lib/time"
import type { BlockStatus, Category, TimeBlock } from "@/lib/types"
import { setBlockStatus } from "@/features/planner/actions"
import { BlockDialog, type BlockSeed, type TaskOption } from "@/features/planner/components/block-dialog"

type Props = { blocks: TimeBlock[]; categories: Category[]; tasks: TaskOption[]; tz: string; today: string }

export function TodayTimeline({ blocks, categories, tasks, tz, today }: Props) {
  const [optimistic, setOptimisticStatus] = useOptimistic(blocks, (state: TimeBlock[], u: { id: string; status: BlockStatus }) =>
    state.map((b) => (b.id === u.id ? { ...b, status: u.status, actualMinutes: null } : b)),
  )
  const [seed, setSeed] = useState<BlockSeed | null>(null)
  const { run } = useAction()
  const now = useNow()
  const cats = categoryMap(categories)

  function mark(block: TimeBlock, status: BlockStatus) {
    run(async () => {
      setOptimisticStatus({ id: block.id, status })
      return setBlockStatus(block.id, status)
    })
  }

  function addBlock() {
    const m = now ? Math.ceil(minutesOfDay(now, tz) / 15) * 15 : 9 * 60
    const startMin = Math.min(m, 23 * 60)
    setSeed({ date: today, startMin, endMin: startMin + 60 })
  }

  return (
    <div className="grid gap-3">
      {optimistic.length === 0 ? (
        <div className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
          Nothing planned yet. Block out time for what matters today.
        </div>
      ) : (
        <ol className="relative grid gap-2">
          {optimistic.map((block) => {
            const isNow = now !== null && block.startsAt <= now && block.endsAt > now
            const isPast = now !== null && block.endsAt <= now
            const cat = cats.get(block.categoryId ?? "")
            const color = cat?.color ?? "#94a3b8"
            const needsReview = isPast && block.status === "planned"
            return (
              <li
                key={block.id}
                className={cn(
                  "flex items-center gap-3 rounded-lg border-l-[3px] px-3 py-2 ring-1 ring-foreground/10 transition-colors",
                  isNow && "ring-2 ring-primary/60",
                  block.status === "skipped" && "opacity-60",
                )}
                style={{ borderLeftColor: color, backgroundColor: `color-mix(in oklch, ${color} 7%, var(--card))` }}
              >
                <div className="w-[5.5rem] shrink-0 text-xs text-muted-foreground tabular-nums">
                  {formatTime(block.startsAt, tz)}–{formatTime(block.endsAt, tz)}
                  <span className="block">{formatDuration(minutesBetween(block.startsAt, block.endsAt))}</span>
                </div>
                <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setSeed({ block })}>
                  <p className={cn("truncate font-medium", block.status === "skipped" && "line-through")}>
                    {block.title}
                    {isNow && <span className="ml-2 rounded bg-primary px-1.5 py-0.5 align-middle text-[10px] font-semibold text-primary-foreground">NOW</span>}
                  </p>
                  <div className="flex items-center gap-2">
                    <CategoryTag category={cat} />
                    {needsReview && <span className="text-xs text-amber-600 dark:text-amber-400">How did it go?</span>}
                  </div>
                </button>
                {block.status === "planned" ? (
                  <div className="flex shrink-0 gap-0.5">
                    <Button variant="ghost" size="icon-sm" aria-label={`Mark ${block.title} done`} title="Done" onClick={() => mark(block, "done")}>
                      <Check />
                    </Button>
                    <Button variant="ghost" size="icon-sm" aria-label={`Mark ${block.title} partly done`} title="Partly done" onClick={() => mark(block, "partial")}>
                      <CircleDashed />
                    </Button>
                    <Button variant="ghost" size="icon-sm" aria-label={`Skip ${block.title}`} title="Skipped" onClick={() => mark(block, "skipped")}>
                      <CircleSlash />
                    </Button>
                  </div>
                ) : (
                  <Button variant="ghost" size="sm" className="shrink-0 text-xs text-muted-foreground" onClick={() => mark(block, "planned")} aria-label={`Undo status for ${block.title}`}>
                    <Undo2 />
                    {block.status === "done" ? "Done" : block.status === "partial" ? "Partial" : "Skipped"}
                  </Button>
                )}
              </li>
            )
          })}
        </ol>
      )}
      <div>
        <Button variant="outline" size="sm" onClick={addBlock}>
          <Plus />
          Add time block
        </Button>
      </div>
      <BlockDialog seed={seed} onClose={() => setSeed(null)} tz={tz} categories={categories} tasks={tasks} blocks={optimistic} />
    </div>
  )
}
