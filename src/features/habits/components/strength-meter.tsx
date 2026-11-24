import { STAGE_LABEL, type Strength } from "@/lib/habit-strength"
import { cn } from "@/lib/utils"

/**
 * How automatic a habit is becoming: a stage in words, a bar and how many done
 * days are still to go. An estimate from your check-ins (Lally 2010), so it is
 * worded as one.
 */
export function StrengthMeter({ name, strength, color, compact = false }: { name: string; strength: Strength; color: string; compact?: boolean }) {
  const pct = Math.round(strength.value * 100)
  const stage = STAGE_LABEL[strength.stage]
  return (
    <div className="grid gap-1.5">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className={cn("font-medium", compact && "truncate")}>{compact ? name : stage}</span>
        <span className="shrink-0 text-muted-foreground tabular-nums">{compact ? `${stage} · ${pct}%` : `${pct}%`}</span>
      </div>
      <div
        role="meter"
        aria-label={`${name} strength`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-valuetext={`${stage}, ${pct}%`}
        className="h-1.5 overflow-hidden rounded-full bg-muted"
      >
        <div className="h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${Math.max(pct, 2)}%`, backgroundColor: color }} />
      </div>
      {!compact && (
        <p className="text-xs text-muted-foreground">
          {strength.daysToGo > 0
            ? `About ${strength.daysToGo} more done ${strength.daysToGo === 1 ? "day" : "days"} until it runs by itself. Rest days don't count against it.`
            : "It runs by itself now. Keep it easy."}
        </p>
      )}
    </div>
  )
}
