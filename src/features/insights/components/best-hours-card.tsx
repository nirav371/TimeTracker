import { WhyThisWorks } from "@/components/science/why-this-works"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { formatClock, formatDuration } from "@/lib/time"
import { cn } from "@/lib/utils"
import { BEST_HOURS_MIN_SESSIONS, type BestHours } from "@/lib/wellbeing"

/**
 * When focus goes best for you, from the last 30 days: focused minutes by hour
 * of the day, weighted by how focused they felt, with the best two hours
 * marked. People differ in when they think best (Schmidt et al. 2007).
 */
export function BestHoursCard({ data }: { data: BestHours }) {
  const top = Math.max(1, ...data.hours.map((h) => h.score))
  const inBest = (hour: number) => data.best !== null && hour >= data.best.start && hour < data.best.end
  return (
    <Card>
      <CardHeader>
        <CardTitle>Your best hours</CardTitle>
        <CardDescription>
          {data.best
            ? `Focus goes best for you ${formatClock(data.best.start * 60)}–${formatClock(data.best.end * 60)}. Give your most important work that slot when you can.`
            : `After ${BEST_HOURS_MIN_SESSIONS} focus sessions (${data.sessions} so far), this shows when focus goes best for you.`}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        <div className="flex h-32 items-end gap-1" aria-hidden>
          {data.hours.map((h) => (
            <div key={h.hour} className="flex flex-1 flex-col items-center gap-1">
              <div
                className={cn("w-full rounded-t-sm", inBest(h.hour) ? "bg-primary" : "bg-primary/30")}
                style={{ height: `${Math.max(h.score > 0 ? 4 : 1, (h.score / top) * 100)}%` }}
              />
              <span className="text-[10px] text-muted-foreground tabular-nums">{h.hour % 3 === 0 ? h.hour : ""}</span>
            </div>
          ))}
        </div>
        <table className="sr-only">
          <caption>Focused minutes by hour of the day, last 30 days</caption>
          <thead>
            <tr>
              <th scope="col">Hour</th>
              <th scope="col">Focused</th>
              <th scope="col">Energy</th>
            </tr>
          </thead>
          <tbody>
            {data.hours
              .filter((h) => h.minutes > 0 || h.energy !== null)
              .map((h) => (
                <tr key={h.hour}>
                  <td>{formatClock(h.hour * 60)}</td>
                  <td>{formatDuration(h.minutes)}</td>
                  <td>{h.energy === null ? "no check-ins" : h.energy.toFixed(1)}</td>
                </tr>
              ))}
          </tbody>
        </table>
        <WhyThisWorks ids={["schmidt-2007-time-of-day", "may-1993-synchrony"]} label="Why hours differ" />
      </CardContent>
    </Card>
  )
}
