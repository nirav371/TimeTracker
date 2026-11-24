import { getSql } from "@/lib/db"
import { blockActualMinutes } from "@/lib/insights"
import { dateKey, daysBetween, formatTime, isIsoDate, minutesBetween, rangeBounds } from "@/lib/time"
import type { BlockStatus } from "@/lib/types"

// CSV downloads for a date range. The proxy already requires the passcode cookie for /api/*.

type Cell = string | number | null | undefined

function csv(rows: Cell[][]): string {
  const escape = (v: Cell) => {
    if (v === null || v === undefined) return ""
    let s = String(v)
    // Neutralise spreadsheet formula injection from free-text fields.
    if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return rows.map((r) => r.map(escape).join(",")).join("\r\n") + "\r\n"
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const kind = url.searchParams.get("kind")
  const from = url.searchParams.get("from")
  const to = url.searchParams.get("to")
  if (!isIsoDate(from) || !isIsoDate(to) || from > to || daysBetween(from, to) > 3660) {
    return Response.json({ error: "Pass from and to as yyyy-MM-dd." }, { status: 400 })
  }

  const sql = getSql()
  const [{ timezone: tz }] = await sql<{ timezone: string }[]>`select timezone from settings where id = 1`
  const { start, end } = rangeBounds(from, to, tz)
  let rows: Cell[][]

  switch (kind) {
    case "blocks": {
      const data = await sql<
        { startsAt: Date; endsAt: Date; title: string; category: string | null; task: string | null; status: BlockStatus; actualMinutes: number | null; notes: string | null }[]
      >`
        select b.starts_at, b.ends_at, b.title, c.name as category, t.title as task, b.status, b.actual_minutes, b.notes
        from time_blocks b
        left join categories c on c.id = b.category_id
        left join tasks t on t.id = b.task_id
        where b.starts_at >= ${start} and b.starts_at < ${end}
        order by b.starts_at`
      rows = [
        ["date", "start", "end", "title", "category", "task", "status", "planned_minutes", "actual_minutes", "notes"],
        ...data.map((b) => [
          dateKey(b.startsAt, tz),
          formatTime(b.startsAt, tz),
          formatTime(b.endsAt, tz),
          b.title,
          b.category,
          b.task,
          b.status,
          minutesBetween(b.startsAt, b.endsAt),
          blockActualMinutes(b),
          b.notes,
        ]),
      ]
      break
    }
    case "focus": {
      const data = await sql<{ startedAt: Date; endedAt: Date; category: string | null; task: string | null; plannedMinutes: number; completed: boolean }[]>`
        select f.started_at, f.ended_at, c.name as category, t.title as task, f.planned_minutes, f.completed
        from focus_sessions f
        left join categories c on c.id = f.category_id
        left join tasks t on t.id = f.task_id
        where f.kind = 'focus' and f.started_at >= ${start} and f.started_at < ${end}
        order by f.started_at`
      rows = [
        ["date", "start", "end", "minutes", "planned_minutes", "completed", "category", "task"],
        ...data.map((f) => [
          dateKey(f.startedAt, tz),
          formatTime(f.startedAt, tz),
          formatTime(f.endedAt, tz),
          minutesBetween(f.startedAt, f.endedAt),
          f.plannedMinutes,
          f.completed ? "yes" : "no",
          f.category,
          f.task,
        ]),
      ]
      break
    }
    case "timelog": {
      const data = await sql<{ startedAt: Date; endedAt: Date | null; title: string; category: string | null; task: string | null; source: string; note: string | null }[]>`
        select e.started_at, e.ended_at, e.title, c.name as category, t.title as task, e.source, e.note
        from time_entries e
        left join categories c on c.id = e.category_id
        left join tasks t on t.id = e.task_id
        where e.started_at >= ${start} and e.started_at < ${end}
        order by e.started_at`
      rows = [
        ["date", "start", "end", "minutes", "what", "category", "task", "source", "note"],
        ...data.map((e) => [
          dateKey(e.startedAt, tz),
          formatTime(e.startedAt, tz),
          e.endedAt ? formatTime(e.endedAt, tz) : "running",
          minutesBetween(e.startedAt, e.endedAt ?? new Date()),
          e.title,
          e.category,
          e.task,
          e.source,
          e.note,
        ]),
      ]
      break
    }
    case "tasks": {
      const data = await sql<{ completedAt: Date; title: string; category: string | null; priority: number; dueDate: string | null; estimateMinutes: number | null }[]>`
        select t.completed_at, t.title, c.name as category, t.priority, t.due_date, t.estimate_minutes
        from tasks t left join categories c on c.id = t.category_id
        where t.status = 'done' and t.completed_at >= ${start} and t.completed_at < ${end}
        order by t.completed_at`
      rows = [
        ["completed_date", "completed_time", "title", "category", "priority", "due_date", "estimate_minutes"],
        ...data.map((t) => [dateKey(t.completedAt, tz), formatTime(t.completedAt, tz), t.title, t.category, t.priority, t.dueDate, t.estimateMinutes]),
      ]
      break
    }
    case "habits": {
      const data = await sql<{ date: string; habit: string; count: number; target: number; unit: string | null }[]>`
        select l.date, h.name as habit, l.count, h.target_per_day as target, h.unit
        from habit_logs l join habits h on h.id = l.habit_id
        where l.date between ${from}::date and ${to}::date
        order by l.date, h.name`
      rows = [["date", "habit", "count", "target", "unit", "met"], ...data.map((l) => [l.date, l.habit, l.count, l.target, l.unit, l.count >= l.target ? "yes" : "no"])]
      break
    }
    default:
      return Response.json({ error: "kind must be blocks, focus, timelog, tasks or habits." }, { status: 400 })
  }

  return new Response(csv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="timetracker-${kind}-${from}-to-${to}.csv"`,
      "Cache-Control": "no-store",
    },
  })
}
