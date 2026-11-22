import type { Metadata } from "next"
import { PageHeader } from "@/components/shared"
import { RoutineBoard } from "@/features/routines/components/routine-board"
import { listRoutines } from "@/features/routines/queries"
import { getSettings, listCategories, requireFeature } from "@/features/settings/queries"
import { today } from "@/lib/time"
import { PageQuote } from "@/components/quotes/page-quote"
import { WhyThisWorks } from "@/components/science/why-this-works"

export const metadata: Metadata = { title: "Routines" }

export default async function RoutinesPage() {
  await requireFeature("routines")
  const [settings, categories, routines] = await Promise.all([getSettings(), listCategories(), listRoutines()])
  return (
    <>
      <PageHeader title="Routines" description="Reusable sequences of steps. Apply one to a day to fill your planner in one go." actions={<WhyThisWorks ids={["wood-runger-2016-psychology-of-habit", "judah-2013-anchoring", "gollwitzer-sheeran-2006-ii-meta"]} />} />
      <RoutineBoard routines={routines} categories={categories} today={today(settings.timezone)} weekStart={settings.weekStart} />
      <PageQuote context="routines" />
    </>
  )
}
