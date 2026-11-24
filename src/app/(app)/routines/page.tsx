import type { Metadata } from "next"
import { PageHeader } from "@/components/shared"
import { RoutineBoard } from "@/features/routines/components/routine-board"
import { listRoutines } from "@/features/routines/queries"
import { getEnabledFeatures, getSettings, listCategories, requireFeature } from "@/features/settings/queries"
import { listHabits } from "@/features/habits/queries"
import { today } from "@/lib/time"
import { PageQuote } from "@/components/quotes/page-quote"
import { WhyThisWorks } from "@/components/science/why-this-works"

export const metadata: Metadata = { title: "Routines" }

export default async function RoutinesPage() {
  await requireFeature("routines")
  const [settings, categories, routines, enabled] = await Promise.all([getSettings(), listCategories(), listRoutines(), getEnabledFeatures()])
  const habits = enabled.includes("habits") ? await listHabits() : []
  return (
    <>
      <PageHeader title="Routines" description="Reusable sequences of steps. Play one step by step, or apply it to a day to fill your planner." actions={<WhyThisWorks ids={["wood-runger-2016-psychology-of-habit", "judah-2013-anchoring", "gollwitzer-sheeran-2006-ii-meta"]} />} />
      <RoutineBoard routines={routines} categories={categories} today={today(settings.timezone)} weekStart={settings.weekStart} habits={habits} canPlay={enabled.includes("routine-player")} canRemind={enabled.includes("reminders")} />
      <PageQuote context="routines" />
    </>
  )
}
