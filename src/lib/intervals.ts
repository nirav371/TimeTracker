// Time intervals as epoch milliseconds, for counting minutes without
// counting any of them twice.

export type Interval = { start: number; end: number }

export const toInterval = (start: Date, end: Date): Interval => ({ start: start.getTime(), end: end.getTime() })

/** Sorted, non-overlapping union of the intervals. */
export function mergeIntervals(intervals: Interval[]): Interval[] {
  const sorted = intervals.filter((iv) => iv.end > iv.start).sort((a, b) => a.start - b.start)
  const out: Interval[] = []
  for (const iv of sorted) {
    const last = out[out.length - 1]
    if (last && iv.start <= last.end) last.end = Math.max(last.end, iv.end)
    else out.push({ ...iv })
  }
  return out
}

/** How much of `iv` the merged intervals cover, in ms. */
export function overlapMs(iv: Interval, merged: Interval[]): number {
  let total = 0
  for (const m of merged) {
    const s = Math.max(iv.start, m.start)
    const e = Math.min(iv.end, m.end)
    if (e > s) total += e - s
  }
  return total
}

/** The parts of `iv` that the merged intervals don't cover. */
export function subtractIntervals(iv: Interval, merged: Interval[]): Interval[] {
  const out: Interval[] = []
  let cursor = iv.start
  for (const m of merged) {
    if (m.end <= cursor) continue
    if (m.start >= iv.end) break
    if (m.start > cursor) out.push({ start: cursor, end: Math.min(m.start, iv.end) })
    cursor = Math.max(cursor, m.end)
    if (cursor >= iv.end) break
  }
  if (cursor < iv.end) out.push({ start: cursor, end: iv.end })
  return out
}
