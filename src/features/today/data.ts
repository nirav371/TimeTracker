import "server-only"
import type { FeatureKey } from "@/content/features"
import { bucketForMinutes, photoForMoment, type Photo } from "@/content/photos"
import { listFocusSessions } from "@/features/focus/queries"
import { listHabitLogs, listHabits } from "@/features/habits/queries"
import { loadInsights, type InsightsReport } from "@/features/insights/queries"
import { listBlocks } from "@/features/planner/queries"
import { loadQuoteDeck } from "@/features/quotes/queries"
import { inboxSummary, listCaptures, listOpenReminders } from "@/features/captures/queries"
import type { Capture } from "@/lib/captures"
import { getReview } from "@/features/review/queries"
import { appliedRoutineIds, listRoutines, playedRoutineIds } from "@/features/routines/queries"
import { dayPart, type DayPart } from "@/lib/routine-player"
import { getReflection, type GoodThings, type Shutdown } from "@/features/reflections/queries"
import { freshStart } from "@/lib/reflection"
import { listCheckins } from "@/features/checkins/queries"
import { plainRows } from "@/lib/db"
import { loadNudgesToday, type NudgesToday } from "@/features/notifications/queries"
import { loadPathViews } from "@/features/paths/queries"
import type { PathView } from "@/lib/paths"
import type { CheckIn } from "@/lib/wellbeing"
import { getEnabledFeatures, getSettings, listCategories, type AppSettings } from "@/features/settings/queries"
import { listDoneTasks, listOpenTasks, listUnscheduledTaskIds } from "@/features/tasks/queries"
import { listTop3 } from "@/features/top3/queries"
import { getRunningEntry, listEntries, recentActivities, type Activity } from "@/features/timelog/queries"
import { coveredIntervals, dayWindow, findGaps, untrackedMinutes } from "@/lib/timelog"
import { isImportant, isUrgent } from "@/lib/priorities"
import { guide, type Suggestion } from "@/lib/guide"
import { computeInsights, type Insights } from "@/lib/insights"
import { isScheduled } from "@/lib/streaks"
import { strengthFromLogs, type Strength } from "@/lib/habit-strength"
import type { QuoteItem } from "@/lib/quotes"
import { addDays, dateKey, minutesBetween, minutesOfDay, parseClock, rangeBounds, startOfWeek, today as todayIn } from "@/lib/time"
import type { Category, FocusSession, Habit, Routine, Task, TimeBlock, TimeEntry } from "@/lib/types"
import type { Layout } from "@/lib/layout"
import { visibleWidgets, type PlacedWidget, type WidgetId } from "@/lib/widgets"

// Everything the Today dashboard shows, loaded in one pass. Data only a
// hidden widget needs (the week, finished tasks) is skipped.

export type TodayData = {
  settings: AppSettings
  tz: string
  now: Date
  today: string
  enabled: FeatureKey[]
  /** Phone or desktop design. */
  layout: Layout
  widgets: PlacedWidget[]
  categories: Category[]
  blocks: TimeBlock[]
  open: Task[]
  focusTasks: Task[]
  doneToday: Task[]
  habits: Habit[]
  counts: Map<string, number>
  habitsMet: number
  focus: FocusSession[]
  focusMinutes: number
  routines: Routine[]
  totals: Insights["totals"]
  suggestions: Suggestion[]
  week: InsightsReport | null
  /** The time-of-day photo, while Nature photos is on and the Photo & quote widget shows. */
  photo: Photo | null
  /** Quote of the moment plus a few more for shuffling, while Quotes is on. */
  quotes: QuoteItem[] | null
  /** What's waiting in the inbox and since when (for the widget and the Guide). */
  inbox: { count: number; oldest: Date | null; latest: Capture[] }
  /** Open reminders due by the end of today. */
  reminders: Capture[]
  /** Today's Top 3, and yesterday's unfinished ones to carry over. */
  top3: Task[]
  top3CarryOver: Task[]
  /** Today's latest check-in (while Check-in is on). */
  lastCheckin: CheckIn | null
  /** Tonight's shutdown, once the day is closed, and today's three good things. */
  shutdown: Shutdown | null
  goodThings: GoodThings | null
  /** The part of the day now: what an adaptive Today shows. */
  part: DayPart
  /** The routine for this part of the day (or the next one today), not yet played. */
  routineNow: { routine: Routine; part: DayPart; later: boolean } | null
  /** How automatic each active habit is becoming, strongest first (while Habit strength is on). */
  strengths: { habit: Habit; strength: Strength }[]
  /** Today's nudges and the daily limit (while Reminders is on and the widget shows). */
  nudges: NudgesToday | null
  /** Every path and where you are on it (while Paths and Habits are on and the widget shows). */
  paths: PathView[] | null
  /** Time log: the running timer, recent activities to restart, and untracked minutes so far today. */
  timelog: { running: TimeEntry | null; recent: Activity[]; untracked: number; entries: TimeEntry[] }
}

export async function loadToday(layout: Layout): Promise<TodayData> {
  const settings = await getSettings()
  const tz = settings.timezone
  const now = new Date()
  const today = todayIn(tz, now)
  const yesterday = addDays(today, -1)
  const { start, end } = rangeBounds(today, today, tz)
  const enabled = await getEnabledFeatures()
  const has = (key: FeatureKey) => enabled.includes(key)
  const widgets = visibleWidgets(settings.prefs.dashboard[layout], enabled, layout)
  const shows = (id: WidgetId) => widgets.some((w) => w.id === id)
  const weekStart = startOfWeek(today, settings.weekStart)
  const bucket = bucketForMinutes(minutesOfDay(now, tz))

  const logging = has("timelog")
  const playing = has("routines") && has("routine-player") && shows("routine")
  const [categories, blocks, open, allHabits, logs, focus, routines, applied, review, done, week, quotes, inboxInfo, latestInbox, openReminders, top3, top3Yesterday, unscheduledIds, entries, running, recent] = await Promise.all([
    listCategories(),
    listBlocks(start, end),
    listOpenTasks(),
    listHabits(),
    listHabitLogs(yesterday, today),
    listFocusSessions(start, end),
    has("routines") ? listRoutines() : Promise.resolve([]),
    has("routines") ? appliedRoutineIds(start, end) : Promise.resolve(new Set<string>()),
    has("review") && shows("guide") ? getReview("day", today) : Promise.resolve(null),
    shows("wins") ? listDoneTasks(50) : Promise.resolve([]),
    shows("week") ? loadInsights(weekStart, addDays(weekStart, 6)) : Promise.resolve(null),
    shows("moment") ? loadQuoteDeck(bucket) : Promise.resolve(null),
    has("capture") ? inboxSummary() : Promise.resolve({ count: 0, oldest: null }),
    has("capture") && shows("inbox") ? listCaptures("inbox") : Promise.resolve([]),
    has("reminders") ? listOpenReminders() : Promise.resolve([]),
    has("top3") ? listTop3(today) : Promise.resolve([]),
    has("top3") ? listTop3(yesterday) : Promise.resolve([]),
    has("matrix") ? listUnscheduledTaskIds(now) : Promise.resolve(new Set<string>()),
    logging ? listEntries(start, end) : Promise.resolve([]),
    logging ? getRunningEntry() : Promise.resolve(null),
    logging && shows("timelog") ? recentActivities(4) : Promise.resolve([]),
  ])
  const played = playing ? await playedRoutineIds(start, end) : new Set<string>()
  const [shutdown, goodThings, checkins, nudges, paths] = await Promise.all([
    has("shutdown") ? getReflection("shutdown", today) : Promise.resolve(null),
    has("gratitude") ? getReflection("gratitude", today) : Promise.resolve(null),
    has("checkin") && shows("checkin") ? listCheckins(start, end) : Promise.resolve([]),
    has("reminders") && shows("nudges") ? loadNudgesToday(now, settings, enabled) : Promise.resolve(null),
    has("paths") && has("habits") && shows("path") ? loadPathViews(today) : Promise.resolve(null),
  ])

  const gaps = logging ? findGaps(dayWindow(today, tz, settings, now), coveredIntervals({ blocks, focus, entries, now })) : []

  const totals = computeInsights({
    from: today,
    to: today,
    today,
    tz,
    now,
    categories,
    blocks,
    focus,
    tasksDone: [],
    taskBlocks: [],
    taskFocus: [],
    habits: [],
    habitLogs: [],
    entries,
  }).totals

  const count = (date: string) => new Map(logs.filter((l) => l.date === date).map((l) => [l.habitId, l.count]))
  const counts = count(today)
  const before = count(yesterday)
  // Rest days: the habit isn't expected that day, and it never counts against it.
  const restOn = (date: string) => new Set(logs.filter((l) => l.date === date && l.excused).map((l) => l.habitId))
  const restToday = restOn(today)
  const restYesterday = restOn(yesterday)
  const habits = has("habits") ? allHabits.filter((h) => isScheduled(h.daysOfWeek, today) && !restToday.has(h.id)) : []

  // Habit strength needs each habit's whole history; only loaded when something shows it.
  const strengthOn = has("habits") && has("habit-strength") && (shows("habit-strength") || shows("guide"))
  const history = strengthOn ? await listHabitLogs() : []
  const strengths = allHabits
    .filter(() => strengthOn)
    .map((habit) => ({ habit, strength: strengthFromLogs(habit, history, tz, today) }))
    .sort((a, b) => b.strength.value - a.strength.value)
  const strengthOf = new Map(strengths.map((s) => [s.habit.id, s.strength.value]))
  const met = (h: Habit, c: Map<string, number>) => (c.get(h.id) ?? 0) >= h.targetPerDay
  const focusSessions = focus.filter((f) => f.kind === "focus")
  const focusMinutes = focusSessions.reduce((sum, f) => sum + minutesBetween(f.startedAt, f.endedAt), 0)

  const suggestions = guide({
    now,
    tz,
    dayEndHour: settings.dayEndHour,
    enabled,
    blocks,
    tasks: open,
    today,
    habits: habits.map((h) => ({
      name: h.name,
      scheduledToday: true,
      doneToday: met(h, counts),
      missedYesterday: isScheduled(h.daysOfWeek, yesterday) && !restYesterday.has(h.id) && dateKey(h.createdAt, tz) <= yesterday && !met(h, before),
      tinyVersion: h.tinyVersion,
      strength: strengthOf.get(h.id),
    })),
    focusMinutesToday: focusMinutes,
    hasDailyReview: review !== null,
    inbox: { count: inboxInfo.count, oldestDays: inboxInfo.oldest ? Math.floor((now.getTime() - inboxInfo.oldest.getTime()) / 86_400_000) : null },
    remindersDue: openReminders.filter((r) => r.remindAt && r.remindAt <= now).length,
    top3: { picked: top3.length, done: top3.filter((t) => t.status === "done").length },
    importantUnscheduled: open.filter((t) => isImportant(t) && !isUrgent(t, today) && unscheduledIds.has(t.id)).length,
    timer: running ? { title: running.title, minutes: minutesBetween(running.startedAt, now) } : null,
    shutdownDone: shutdown !== null,
    freshStart: has("fresh-start") ? freshStart(today, settings.weekStart) : null,
    untrackedMinutes: logging ? untrackedMinutes(gaps) : undefined,
  })

  // Plain arrays only: this object is spread into every widget (see plainRows).
  return plainRows({
    settings,
    tz,
    now,
    today,
    enabled,
    layout,
    widgets,
    categories,
    blocks,
    open,
    focusTasks: open.filter((t) => t.status === "doing" || (t.dueDate !== null && t.dueDate <= today)).slice(0, 8),
    doneToday: done.filter((t) => t.completedAt && dateKey(t.completedAt, tz) === today),
    habits,
    counts,
    habitsMet: habits.filter((h) => met(h, counts)).length,
    focus: focusSessions,
    focusMinutes,
    routines: routines.filter((r) => r.items.length > 0 && isScheduled(r.daysOfWeek, today) && !applied.has(r.id)),
    totals,
    suggestions,
    week,
    photo: shows("moment") && has("photos") ? photoForMoment(today, minutesOfDay(now, tz)) : null,
    quotes,
    inbox: { ...inboxInfo, latest: latestInbox.slice(0, 3) },
    reminders: openReminders.filter((r) => r.remindAt && dateKey(r.remindAt, tz) <= today),
    top3,
    top3CarryOver: top3Yesterday.filter((t) => t.status !== "done" && !top3.some((p) => p.id === t.id)),
    timelog: { running, recent, untracked: untrackedMinutes(gaps), entries },
    strengths,
    shutdown,
    goodThings,
    lastCheckin: checkins.at(-1) ?? null,
    nudges,
    paths,
    part: dayPart(minutesOfDay(now, tz)),
    routineNow: playing ? pickRoutine(routines, today, minutesOfDay(now, tz), played) : null,
  })
}

/**
 * The routine to bring forward: one for this part of the day (morning before
 * noon, afternoon until five, evening after) that isn't played yet, or else
 * the next one later today.
 */
function pickRoutine(routines: Routine[], today: string, minute: number, played: Set<string>): TodayData["routineNow"] {
  const part = dayPart(minute)
  const open = routines
    .filter((r) => r.items.length > 0 && isScheduled(r.daysOfWeek, today) && !played.has(r.id))
    .map((r) => ({ routine: r, start: parseClock(r.defaultStart) }))
    .sort((a, b) => a.start - b.start)
  const now = open.find((r) => dayPart(r.start) === part)
  if (now) return { routine: now.routine, part, later: false }
  const next = open.find((r) => r.start > minute)
  return next ? { routine: next.routine, part: dayPart(next.start), later: true } : null
}
