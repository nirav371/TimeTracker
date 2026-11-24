import type { Metadata } from "next"
import { PageHeader } from "@/components/shared"
import { WhyThisWorks } from "@/components/science/why-this-works"
import { ShutdownFlow } from "@/features/reflections/components/shutdown-flow"
import { getReflection } from "@/features/reflections/queries"
import { getEnabledFeatures, getSettings, requireFeature } from "@/features/settings/queries"
import { listDoneTasks, listOpenTasks } from "@/features/tasks/queries"
import { listTop3 } from "@/features/top3/queries"
import { addDays, dateKey, today as todayIn } from "@/lib/time"

export const metadata: Metadata = { title: "Close the day" }

export default async function EveningPage() {
  await requireFeature("shutdown")
  const [settings, enabled, open, doneRecently] = await Promise.all([getSettings(), getEnabledFeatures(), listOpenTasks(), listDoneTasks(100)])
  const tz = settings.timezone
  const today = todayIn(tz)
  const tomorrow = addDays(today, 1)
  const gratitudeOn = enabled.includes("gratitude")
  const [top3, tomorrowTop3, shutdown, goodThings] = await Promise.all([
    enabled.includes("top3") ? listTop3(today) : Promise.resolve([]),
    enabled.includes("top3") ? listTop3(tomorrow) : Promise.resolve([]),
    getReflection("shutdown", today),
    gratitudeOn ? getReflection("gratitude", today) : Promise.resolve(null),
  ])
  const inTop3 = new Set(top3.map((t) => t.id))
  // What was meant for today and is still open.
  const stillOpen = open.filter((t) => t.status === "doing" || (t.dueDate !== null && t.dueDate <= today) || inTop3.has(t.id))

  return (
    <>
      <PageHeader
        title="Close the day"
        description="Give everything a place, pick tomorrow's Top 3, and let today rest."
        actions={<WhyThisWorks ids={["masicampo-baumeister-2011-plan-making", "wendsche-2017-detachment-meta", "emmons-mccullough-2003-counting-blessings", "wrosch-2003-goal-disengagement"]} />}
      />
      <ShutdownFlow
        today={today}
        tomorrow={tomorrow}
        done={doneRecently.filter((t) => t.completedAt && dateKey(t.completedAt, tz) === today)}
        top3={top3}
        stillOpen={stillOpen}
        open={open}
        tomorrowTop3={tomorrowTop3}
        gratitudeOn={gratitudeOn}
        goodThings={goodThings?.items ?? []}
        closedAt={shutdown?.closedAt ?? null}
      />
    </>
  )
}
