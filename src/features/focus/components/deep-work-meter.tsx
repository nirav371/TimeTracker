import { WhyThisWorks } from "@/components/science/why-this-works"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { formatDuration } from "@/lib/time"
import { cn } from "@/lib/utils"
import { DEEP_WORK_DAY, DEEP_WORK_TEXT, deepWork } from "@/lib/wellbeing"

/** Today's focused time against a sustainable day of deep work (about four hours). */
export function DeepWorkMeter({ minutes }: { minutes: number }) {
  const d = deepWork(minutes)
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="text-sm">Deep work today</CardTitle>
        <CardDescription>
          {formatDuration(minutes)} of about {formatDuration(DEEP_WORK_DAY)}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-2">
        <div
          role="meter"
          aria-label="Deep work today"
          aria-valuemin={0}
          aria-valuemax={DEEP_WORK_DAY}
          aria-valuenow={Math.min(minutes, DEEP_WORK_DAY)}
          aria-valuetext={`${formatDuration(minutes)} of about ${formatDuration(DEEP_WORK_DAY)}`}
          className="h-2 overflow-hidden rounded-full bg-muted"
        >
          <div className={cn("h-full rounded-full", d.level === "full" ? "bg-emerald-500" : "bg-primary")} style={{ width: `${Math.max(d.pct, 2)}%` }} />
        </div>
        <p className="text-xs text-muted-foreground">{DEEP_WORK_TEXT[d.level]}</p>
        <WhyThisWorks ids={["ericsson-1993-deliberate-practice", "macnamara-maitra-2019-replication"]} label="Why four hours" />
      </CardContent>
    </Card>
  )
}
