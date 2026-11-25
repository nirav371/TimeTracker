import "server-only"
import { z } from "zod"
import type { FeatureKey } from "@/content/features"
import { listCaptures, listOpenReminders } from "@/features/captures/queries"
import { listHabitLogs, listHabits } from "@/features/habits/queries"
import { loadInsights } from "@/features/insights/queries"
import { loadPathViews } from "@/features/paths/queries"
import { listBlocks } from "@/features/planner/queries"
import { listRoutines } from "@/features/routines/queries"
import type { AppSettings } from "@/features/settings/queries"
import { listCategories } from "@/features/settings/queries"
import { getRunningEntry } from "@/features/timelog/queries"
import { listTop3 } from "@/features/top3/queries"
import { readSql } from "@/lib/db"
import { pathStatusLabel } from "@/lib/paths"
import { isScheduled } from "@/lib/streaks"
import { dateKey, describeDays, formatDateLabel, formatTime, isIsoDate, rangeBounds, today as todayIn } from "@/lib/time"

// What the assistant can look up before it acts. Reads run straight away;
// only changes (the app's commands) wait for your confirmation. Each returns
// compact JSON with the ids the commands need.

export type ReadContext = { settings: AppSettings; enabled: FeatureKey[]; now: Date }

export type ReadTool = {
  name: string
  description: string
  input: z.ZodType
  /** Needs this feature (or any of these) to be on. */
  feature?: FeatureKey | FeatureKey[]
  run: (input: never, ctx: ReadContext) => Promise<unknown>
}

const at = (d: Date | null, tz: string) => (d ? `${dateKey(d, tz)} ${formatTime(d, tz)}` : null)
const date = z.string().refine(isIsoDate, { message: "Use a date like 2026-11-25." })

function defineRead<S extends z.ZodType>(tool: { name: string; description: string; input: S; feature?: FeatureKey | FeatureKey[]; run: (input: z.output<S>, ctx: ReadContext) => Promise<unknown> }): ReadTool {
  return tool as unknown as ReadTool
}

export const READ_TOOLS: ReadTool[] = [
  defineRead({
    name: "get_today",
    description:
      "Today at a glance: the date and time now, today's Top 3, planned time blocks, habits (done or not), reminders due, routines scheduled today and any running timer, with their ids. Call this first for anything about today, or to find something you'll change.",
    input: z.object({}),
    run: async (_input, { settings, enabled, now }) => {
      const tz = settings.timezone
      const today = todayIn(tz, now)
      const { start, end } = rangeBounds(today, today, tz)
      const has = (k: FeatureKey) => enabled.includes(k)
      const [top3, blocks, habits, logs, reminders, routines, running] = await Promise.all([
        has("top3") ? listTop3(today) : Promise.resolve([]),
        listBlocks(start, end),
        has("habits") ? listHabits() : Promise.resolve([]),
        has("habits") ? listHabitLogs(today, today) : Promise.resolve([]),
        has("reminders") ? listOpenReminders(24) : Promise.resolve([]),
        has("routines") ? listRoutines() : Promise.resolve([]),
        has("timelog") ? getRunningEntry() : Promise.resolve(null),
      ])
      const count = new Map(logs.map((l) => [l.habitId, l]))
      return {
        now: `${formatDateLabel(today, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}, ${formatTime(now, tz)}`,
        date: today,
        timezone: tz,
        dayHours: `${settings.dayStartHour}:00–${settings.dayEndHour}:00`,
        top3: top3.map((t) => ({ taskId: t.id, title: t.title, status: t.status })),
        blocks: blocks.map((b) => ({ id: b.id, title: b.title, starts: at(b.startsAt, tz), ends: at(b.endsAt, tz), status: b.status, taskId: b.taskId })),
        habits: habits
          .filter((h) => isScheduled(h.daysOfWeek, today))
          .map((h) => ({ id: h.id, name: h.name, done: (count.get(h.id)?.count ?? 0) >= h.targetPerDay, restDay: count.get(h.id)?.excused ?? false, target: h.targetPerDay })),
        reminders: reminders.map((r) => ({ id: r.id, text: r.text, at: at(r.remindAt, tz) })),
        routinesToday: routines.filter((r) => isScheduled(r.daysOfWeek, today)).map((r) => ({ id: r.id, name: r.name, starts: r.defaultStart.slice(0, 5) })),
        runningTimer: running ? { id: running.id, title: running.title, since: at(running.startedAt, tz) } : null,
      }
    },
  }),
  defineRead({
    name: "find_tasks",
    description: "Finds tasks by words in their title (or lists open ones when query is empty). Returns ids, status, due date, priority (1 highest to 4) and estimate. Use it before changing a task.",
    input: z.object({
      query: z.string().max(100).optional().describe("Words in the title; leave out to list open tasks."),
      includeDone: z.boolean().optional().describe("Also return finished tasks."),
    }),
    run: async ({ query, includeDone }) => {
      const sql = await readSql()
      const words = query?.trim() ? `%${query.trim().replace(/[\\%_]/g, (c) => `\\${c}`)}%` : null
      const rows = await sql<{ id: string; title: string; status: string; dueDate: string | null; priority: number; estimateMinutes: number | null }[]>`
        select id, title, status, due_date, priority, estimate_minutes from tasks
        where let_go_at is null
          and (${words}::text is null or title ilike ${words})
          and (${includeDone ?? false} or status <> 'done')
        order by status = 'done', due_date nulls last, priority, created_at desc
        limit 30`
      return [...rows]
    },
  }),
  defineRead({
    name: "list_habits",
    description: "Every active habit with its id, schedule, when–then cue and smallest version.",
    feature: "habits",
    input: z.object({}),
    run: async () => {
      const habits = await listHabits()
      return habits.map((h) => ({ id: h.id, name: h.name, days: describeDays(h.daysOfWeek), target: h.targetPerDay, cue: h.cue, cueTime: h.cueTime?.slice(0, 5) ?? null, tiny: h.tinyVersion }))
    },
  }),
  defineRead({
    name: "list_routines",
    description: "Every routine with its id, days, start time, whether it reminds you, and its steps (with step ids).",
    feature: "routines",
    input: z.object({}),
    run: async () => {
      const routines = await listRoutines()
      return routines.map((r) => ({
        id: r.id,
        name: r.name,
        days: describeDays(r.daysOfWeek),
        starts: r.defaultStart.slice(0, 5),
        remind: r.remind,
        steps: r.items.map((i) => ({ id: i.id, title: i.title, minutes: i.durationMin })),
      }))
    },
  }),
  defineRead({
    name: "list_categories",
    description: "Every category with its id, kind (work or life) and weekly goal in minutes.",
    input: z.object({}),
    run: async () => (await listCategories()).map((c) => ({ id: c.id, name: c.name, kind: c.kind, goalMinutesPerWeek: c.goalMinutesPerWeek, goalType: c.goalType })),
  }),
  defineRead({
    name: "list_inbox",
    description: "What's in the inbox, the notes, or the open reminders, with ids.",
    feature: ["capture", "reminders"],
    input: z.object({ kind: z.enum(["inbox", "note", "reminder"]).describe("Which list.") }),
    run: async ({ kind }, { settings }) => {
      const items = kind === "reminder" ? await listOpenReminders() : await listCaptures(kind)
      return items.slice(0, 40).map((c) => ({ id: c.id, text: c.text, remindAt: at(c.remindAt, settings.timezone), taskId: c.taskId }))
    },
  }),
  defineRead({
    name: "list_paths",
    description: "The guided paths (ids calm-morning, deep-work, winding-down), where you are on each, and this week's progress on the current step.",
    feature: "paths",
    input: z.object({}),
    run: async (_input, { settings, now }) =>
      (await loadPathViews(todayIn(settings.timezone, now))).map((v) => ({
        id: v.path.id,
        title: v.path.title,
        status: pathStatusLabel(v),
        currentStep: v.current?.title ?? null,
        daysThisWeek: v.current ? `${v.days} of ${v.current.goal}` : null,
        nextStepOpen: v.met,
      })),
  }),
  defineRead({
    name: "get_time_summary",
    description:
      "How time was spent between two dates (inclusive): planned and tracked minutes, focus minutes, tasks done, habit rate, and tracked minutes per category against weekly goals. Use for questions like \"how much did I focus this week?\".",
    feature: "insights",
    input: z.object({ from: date, to: date }),
    run: async ({ from, to }) => {
      const r = await loadInsights(from, to)
      return {
        from: r.from,
        to: r.to,
        totals: r.totals,
        byCategory: r.byCategory.map((c) => ({ name: c.name, tracked: c.tracked, planned: c.planned, goal: c.goal })),
        habits: r.habits.map((h) => ({ name: h.name, met: h.met, scheduled: h.scheduled })),
      }
    },
  }),
]

export function readsFor(enabled: FeatureKey[]): ReadTool[] {
  return READ_TOOLS.filter((r) => !r.feature || (Array.isArray(r.feature) ? r.feature.some((f) => enabled.includes(f)) : enabled.includes(r.feature)))
}
