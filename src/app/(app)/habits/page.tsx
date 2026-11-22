import type { Metadata } from "next"
import { PageHeader } from "@/components/shared"
import { HabitBoard, type HabitCardData } from "@/features/habits/components/habit-board"
import { listHabitLogs, listHabits } from "@/features/habits/queries"
import { getSettings, listCategories, requireFeature } from "@/features/settings/queries"
import { habitSince, habitStreaks, isScheduled } from "@/lib/streaks"
import { addDays, datesInRange, startOfWeek, today as todayIn } from "@/lib/time"
import { PageQuote } from "@/components/quotes/page-quote"
import { WhyThisWorks } from "@/components/science/why-this-works"

export const metadata: Metadata = { title: "Habits" }

const WEEKS = 12

export default async function HabitsPage() {
  await requireFeature("habits")
  const [settings, categories, habits, logs] = await Promise.all([getSettings(), listCategories(), listHabits(true), listHabitLogs()])
  const today = todayIn(settings.timezone)
  const gridStart = addDays(startOfWeek(today, settings.weekStart), -7 * (WEEKS - 1))
  const gridDates = datesInRange(gridStart, addDays(gridStart, 7 * WEEKS - 1))

  const countsByHabit = new Map<string, Map<string, number>>()
  for (const log of logs) {
    if (!countsByHabit.has(log.habitId)) countsByHabit.set(log.habitId, new Map())
    countsByHabit.get(log.habitId)!.set(log.date, log.count)
  }

  const items: HabitCardData[] = habits
    .filter((h) => !h.archived)
    .map((habit) => {
      const counts = countsByHabit.get(habit.id) ?? new Map<string, number>()
      const since = habitSince(habit.createdAt, counts, settings.timezone)
      const { current, best } = habitStreaks({ daysOfWeek: habit.daysOfWeek, targetPerDay: habit.targetPerDay, counts, since, today })
      return {
        habit,
        todayCount: counts.get(today) ?? 0,
        current,
        best,
        cells: gridDates.map((date) => ({
          date,
          count: counts.get(date) ?? 0,
          scheduled: isScheduled(habit.daysOfWeek, date),
          future: date > today,
        })),
      }
    })

  return (
    <>
      <PageHeader title="Habits" description="Small, repeated actions. Streaks only count the days a habit is scheduled." actions={<WhyThisWorks ids={["lally-2010-habit-formation", "judah-2013-anchoring", "breines-chen-2012-self-compassion", "silverman-barasch-2023-streaks"]} />} />
      <HabitBoard
        items={items}
        archived={habits.filter((h) => h.archived)}
        categories={categories}
        today={today}
        weekStart={settings.weekStart}
      />
      <PageQuote context="habits" />
    </>
  )
}
