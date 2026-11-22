import type { Metadata } from "next"
import { PageHeader } from "@/components/shared"
import { RoutineBoard } from "@/features/routines/components/routine-board"
import { listRoutines } from "@/features/routines/queries"
import { getSettings, listCategories, requireFeature } from "@/features/settings/queries"
import { today } from "@/lib/time"

export const metadata: Metadata = { title: "Routines" }

export default async function RoutinesPage() {
  await requireFeature("routines")
  const [settings, categories, routines] = await Promise.all([getSettings(), listCategories(), listRoutines()])
  return (
    <>
      <PageHeader title="Routines" description="Reusable sequences of steps. Apply one to a day to fill your planner in one go." />
      <RoutineBoard routines={routines} categories={categories} today={today(settings.timezone)} weekStart={settings.weekStart} />
    </>
  )
}
