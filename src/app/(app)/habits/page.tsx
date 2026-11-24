import type { Metadata } from "next"
import { PageHeader } from "@/components/shared"
import { HabitBoard, type HabitCardData } from "@/features/habits/components/habit-board"
import { HabitWeek, type WeekRow } from "@/features/habits/components/habit-week"
import { listHabitLogs, listHabits } from "@/features/habits/queries"
import { getEnabledFeatures, getSettings, listCategories, requireFeature } from "@/features/settings/queries"
import { habitStrength } from "@/lib/habit-strength"
import { habitSince, habitStreaks, isScheduled } from "@/lib/streaks"
import { addDays, datesInRange, formatDateLabel, isIsoDate, startOfWeek, today as todayIn } from "@/lib/time"
import { PageQuote } from "@/components/quotes/page-quote"
import { WhyThisWorks } from "@/components/science/why-this-works"

export const metadata: Metadata = { title: "Habits" }

const WEEKS = 12

export default async function HabitsPage({ searchParams }: PageProps<"/habits">) {
  await requireFeature("habits")
  const params = await searchParams
  const [settings, enabled, categories, habits, logs] = await Promise.all([getSettings(), getEnabledFeatures(), listCategories(), listHabits(true), listHabitLogs()])
  const tz = settings.timezone
  const today = todayIn(tz)
  const thisWeek = startOfWeek(today, settings.weekStart)
  const gridStart = addDays(thisWeek, -7 * (WEEKS - 1))
  const gridDates = datesInRange(gridStart, addDays(gridStart, 7 * WEEKS - 1))
  const strengthOn = enabled.includes("habit-strength")

  // The week shown in the grid: this one, or an earlier one (?week=yyyy-MM-dd).
  const week = isIsoDate(params.week) && params.week <= today ? startOfWeek(params.week, settings.weekStart) : thisWeek
  const weekDates = datesInRange(week, addDays(week, 6))

  const countsByHabit = new Map<string, Map<string, number>>()
  const restByHabit = new Map<string, Set<string>>()
  for (const log of logs) {
    if (!countsByHabit.has(log.habitId)) countsByHabit.set(log.habitId, new Map())
    countsByHabit.get(log.habitId)!.set(log.date, log.count)
    if (log.excused) {
      if (!restByHabit.has(log.habitId)) restByHabit.set(log.habitId, new Set())
      restByHabit.get(log.habitId)!.add(log.date)
    }
  }

  const active = habits.filter((h) => !h.archived)
  const names = new Map(habits.map((h) => [h.id, h.name]))
  const items: HabitCardData[] = active.map((habit) => {
    const counts = countsByHabit.get(habit.id) ?? new Map<string, number>()
    const rest = restByHabit.get(habit.id) ?? new Set<string>()
    const since = habitSince(habit.createdAt, counts, tz)
    const input = { daysOfWeek: habit.daysOfWeek, targetPerDay: habit.targetPerDay, counts, since, today, rest }
    const { current, best } = habitStreaks(input)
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
      strength: strengthOn ? habitStrength(input) : null,
      anchorName: habit.anchorHabitId ? (names.get(habit.anchorHabitId) ?? null) : null,
      dueToday: isScheduled(habit.daysOfWeek, today) && !rest.has(today),
    }
  })

  const rows: WeekRow[] = active.map((habit) => ({
    habit,
    cells: weekDates.map((date) => ({
      date,
      count: countsByHabit.get(habit.id)?.get(date) ?? 0,
      rest: restByHabit.get(habit.id)?.has(date) ?? false,
      scheduled: isScheduled(habit.daysOfWeek, date),
      future: date > today,
    })),
  }))
  const weekLabel = week === thisWeek ? "This week" : week === addDays(thisWeek, -7) ? "Last week" : `Week of ${formatDateLabel(week, { day: "numeric", month: "short" })}`
  const weekHref = (d: string) => (d === thisWeek ? "/habits" : `/habits?week=${d}`)

  return (
    <>
      <PageHeader
        title="Habits"
        description="Small, repeated actions, tied to something you already do. Rest days and unscheduled days never count against you."
        actions={<WhyThisWorks ids={["lally-2010-habit-formation", "judah-2013-anchoring", "gollwitzer-sheeran-2006-ii-meta", "breines-chen-2012-self-compassion", "silverman-barasch-2023-streaks"]} />}
      />
      {active.length > 0 && (
        <div className="mb-6">
          <HabitWeek rows={rows} dates={weekDates} today={today} label={weekLabel} prevHref={weekHref(addDays(week, -7))} nextHref={week < thisWeek ? weekHref(addDays(week, 7)) : null} />
        </div>
      )}
      <HabitBoard items={items} archived={habits.filter((h) => h.archived)} categories={categories} today={today} weekStart={settings.weekStart} cuesOn={enabled.includes("habit-cues")} nudgesOn={enabled.includes("reminders")} />
      <PageQuote context="habits" />
    </>
  )
}
