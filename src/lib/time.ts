import { TZDate } from "@date-fns/tz"

// Calendar dates travel as "yyyy-MM-dd" strings. Date-string arithmetic is done
// on UTC midnights so it never depends on the server's or browser's timezone.
// Instants are real Dates; turning one into a calendar day needs a timezone.

const MS_PER_DAY = 86_400_000
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

export const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const

export function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !ISO_DATE.test(value)) return false
  const d = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value
}

function utc(date: string): number {
  return Date.parse(`${date}T00:00:00Z`)
}

function fromUtc(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10)
}

export function addDays(date: string, days: number): string {
  return fromUtc(utc(date) + days * MS_PER_DAY)
}

/** Whole days from `from` to `to` (negative when `to` is earlier). */
export function daysBetween(from: string, to: string): number {
  return Math.round((utc(to) - utc(from)) / MS_PER_DAY)
}

/** 0 = Sunday … 6 = Saturday. */
export function dayOfWeek(date: string): number {
  return new Date(utc(date)).getUTCDay()
}

/** Inclusive list of dates from `from` to `to`. */
export function datesInRange(from: string, to: string): string[] {
  const out: string[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d)
  return out
}

export function startOfWeek(date: string, weekStart: number): string {
  const back = (dayOfWeek(date) - weekStart + 7) % 7
  return addDays(date, -back)
}

export function startOfMonth(date: string): string {
  return `${date.slice(0, 8)}01`
}

export function endOfMonth(date: string): string {
  const [y, m] = date.split("-").map(Number)
  return fromUtc(Date.UTC(y, m, 0)) // day 0 of next month = last day of this one
}

/** The calendar date of an instant in `tz`. */
export function dateKey(instant: Date, tz: string): string {
  const z = new TZDate(instant.getTime(), tz)
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${z.getFullYear()}-${pad(z.getMonth() + 1)}-${pad(z.getDate())}`
}

export function today(tz: string, now: Date = new Date()): string {
  return dateKey(now, tz)
}

/** Minutes since local midnight of an instant in `tz`. */
export function minutesOfDay(instant: Date, tz: string): number {
  const z = new TZDate(instant.getTime(), tz)
  return z.getHours() * 60 + z.getMinutes()
}

/** The instant at `minutes` past local midnight of `date` in `tz` (minutes may exceed 1440). */
export function zonedInstant(date: string, minutes: number, tz: string): Date {
  const [y, m, d] = date.split("-").map(Number)
  const z = new TZDate(y, m - 1, d, 0, minutes, tz)
  return new Date(z.getTime())
}

/** [start, end) instants bounding the calendar dates `from`..`to` (inclusive) in `tz`. */
export function rangeBounds(from: string, to: string, tz: string): { start: Date; end: Date } {
  return { start: zonedInstant(from, 0, tz), end: zonedInstant(addDays(to, 1), 0, tz) }
}

export function minutesBetween(start: Date, end: Date): number {
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / 60_000))
}

/** "HH:MM" (or "HH:MM:SS") → minutes since midnight. */
export function parseClock(value: string): number {
  const [h, m] = value.split(":").map(Number)
  return h * 60 + (m || 0)
}

export function formatClock(minutes: number): string {
  const m = ((minutes % 1440) + 1440) % 1440
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`
}

/** Splits [start, end) into per-calendar-day minute counts in `tz`. */
export function splitByDay(start: Date, end: Date, tz: string): { date: string; minutes: number }[] {
  const out: { date: string; minutes: number }[] = []
  let cursor = start
  while (cursor < end) {
    const date = dateKey(cursor, tz)
    const nextMidnight = zonedInstant(addDays(date, 1), 0, tz)
    const sliceEnd = nextMidnight < end ? nextMidnight : end
    const minutes = minutesBetween(cursor, sliceEnd)
    if (minutes > 0) out.push({ date, minutes })
    cursor = sliceEnd
  }
  return out
}

export function formatDuration(totalMinutes: number): string {
  const m = Math.round(totalMinutes)
  if (m < 60) return `${m}m`
  const h = Math.floor(m / 60)
  const rest = m % 60
  return rest ? `${h}h ${rest}m` : `${h}h`
}

/** "Sat, 3 Oct" style label for a calendar date (timezone independent). */
export function formatDateLabel(date: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }): string {
  return new Intl.DateTimeFormat("en-GB", { ...opts, timeZone: "UTC" }).format(new Date(utc(date)))
}

export function formatTime(instant: Date, tz: string): string {
  return formatClock(minutesOfDay(instant, tz))
}

/** "Every day", "Weekdays" or a list like "Mon, Wed". */
export function describeDays(days: number[]): string {
  const set = new Set(days)
  if (set.size === 7) return "Every day"
  if (set.size === 5 && [1, 2, 3, 4, 5].every((d) => set.has(d))) return "Weekdays"
  if (set.size === 2 && set.has(0) && set.has(6)) return "Weekends"
  return [...set].sort().map((d) => WEEKDAY_SHORT[d]).join(", ")
}

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz })
    return true
  } catch {
    return false
  }
}

/**
 * IANA zones for a picker. ICU lists some zones only under their old names
 * (e.g. Asia/Calcutta), so modern aliases and the current choice are added.
 */
export function timeZoneOptions(current: string): string[] {
  const zones = new Set([...Intl.supportedValuesOf("timeZone"), "UTC", "Asia/Kolkata", "Asia/Kathmandu", "Asia/Ho_Chi_Minh", "Europe/Kyiv", current])
  return [...zones].sort()
}
