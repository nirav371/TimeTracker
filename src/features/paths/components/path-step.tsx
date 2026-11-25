import Link from "next/link"
import { Inbox, Sparkles } from "lucide-react"
import { WhyThisWorks } from "@/components/science/why-this-works"
import type { PathStep } from "@/content/paths"
import { cn } from "@/lib/utils"

/** A step's lesson, its one setup action and this week's goal. */
export function PathStepBody({
  step,
  days,
  showGoal,
  captureOn,
  habitMissing = false,
}: {
  step: PathStep
  /** Days done toward the goal this week. */
  days: number
  /** False for a preview before the path starts. */
  showGoal: boolean
  captureOn: boolean
  habitMissing?: boolean
}) {
  const met = days >= step.goal
  return (
    <div className="grid gap-5">
      <p className="max-w-prose text-[15px] leading-relaxed">{step.lesson}</p>
      <WhyThisWorks ids={step.science} label="The studies behind this" />

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid content-start gap-1 rounded-xl bg-muted/50 p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase">
            <Inbox className="size-3.5" />
            Set up once
          </p>
          <p className="text-sm">{step.setup}</p>
          {showGoal && captureOn && <p className="text-xs text-muted-foreground">It&apos;s waiting in your inbox.</p>}
        </div>
        <div className="grid content-start gap-1 rounded-xl bg-muted/50 p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase">
            <Sparkles className="size-3.5" />
            Small habit
          </p>
          <p className="text-sm">
            <Link href="/habits" className="font-medium underline-offset-4 hover:underline">
              {step.habit.name}
            </Link>
            {step.habit.tiny && <span className="text-muted-foreground"> · on a busy day: {step.habit.tiny.toLowerCase()}</span>}
          </p>
          <p className="text-xs text-muted-foreground">
            Goal: {step.goal} {step.goal === 1 ? "day" : "days"} this week opens the next step.
          </p>
        </div>
      </div>

      {showGoal && (
        <div className="grid gap-1.5">
          <div
            role="meter"
            aria-label="This week"
            aria-valuemin={0}
            aria-valuemax={step.goal}
            aria-valuenow={Math.min(days, step.goal)}
            aria-valuetext={`${days} of ${step.goal} days this week`}
            className="flex gap-1.5"
          >
            {Array.from({ length: step.goal }, (_, i) => (
              <span key={i} className={cn("h-2 flex-1 rounded-full", i < days ? "bg-primary" : "bg-muted")} />
            ))}
          </div>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {habitMissing
              ? "This step's habit was deleted. Skip ahead, or leave and start the path again."
              : met
                ? "Goal met. The next step is open whenever you're ready."
                : `${days} of ${step.goal} days this week. Tick it off on Habits or Today.`}
          </p>
        </div>
      )}
    </div>
  )
}
