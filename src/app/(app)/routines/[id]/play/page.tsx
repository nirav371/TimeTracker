import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { listHabits } from "@/features/habits/queries"
import { RoutinePlayer } from "@/features/routines/components/routine-player"
import { listRoutines } from "@/features/routines/queries"
import { getEnabledFeatures, getSettings, requireFeature } from "@/features/settings/queries"
import { today as todayIn } from "@/lib/time"

export const metadata: Metadata = { title: "Play routine" }

export default async function PlayRoutinePage({ params, searchParams }: PageProps<"/routines/[id]/play">) {
  await requireFeature("routine-player")
  const [{ id }, query] = await Promise.all([params, searchParams])
  const [settings, enabled, routines, habits] = await Promise.all([getSettings(), getEnabledFeatures(), listRoutines(), listHabits()])
  const routine = routines.find((r) => r.id === id)
  if (!routine || routine.items.length === 0) notFound()

  const habitById = new Map(habits.map((h) => [h.id, h]))
  // Only go back somewhere inside the app.
  const backHref = typeof query.from === "string" && query.from.startsWith("/") && !query.from.startsWith("//") ? query.from : "/routines"

  return (
    <RoutinePlayer
      routine={{ id: routine.id, name: routine.name }}
      steps={routine.items.map((item) => {
        const habit = item.habitId ? habitById.get(item.habitId) : undefined
        return {
          id: item.id,
          title: item.title,
          seconds: item.durationMin * 60,
          habitId: habit?.id ?? null,
          habitName: habit?.name ?? null,
          habitTarget: habit?.targetPerDay ?? 1,
        }
      })}
      today={todayIn(settings.timezone)}
      backHref={backHref}
      soundOn={enabled.includes("routine-sound")}
    />
  )
}
