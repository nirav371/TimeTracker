import { describe, expect, it } from "vitest"
import { zonedInstant } from "@/lib/time"
import type { TimeBlock } from "@/lib/types"
import { layoutColumn } from "./layout"

const tz = "Asia/Kolkata"
const day = "2026-10-03"
const at = (h: number, m = 0, date = day) => zonedInstant(date, h * 60 + m, tz)
const dayStart = at(0)
const dayEnd = at(0, 0, "2026-10-04")

function block(id: string, start: Date, end: Date): TimeBlock {
  return { id, startsAt: start, endsAt: end, title: id, categoryId: null, taskId: null, routineId: null, status: "planned", actualMinutes: null, notes: null }
}

describe("layoutColumn", () => {
  it("puts non-overlapping blocks in a single lane", () => {
    const placed = layoutColumn([block("a", at(9), at(10)), block("b", at(10), at(11))], dayStart, dayEnd)
    expect(placed.map((p) => [p.block.id, p.lane, p.lanes])).toEqual([
      ["a", 0, 1],
      ["b", 0, 1],
    ])
  })

  it("splits overlapping blocks into lanes and reuses freed lanes", () => {
    const placed = layoutColumn(
      [block("a", at(9), at(11)), block("b", at(9, 30), at(10)), block("c", at(10, 15), at(10, 45))],
      dayStart,
      dayEnd,
    )
    const byId = Object.fromEntries(placed.map((p) => [p.block.id, p]))
    expect(byId.a).toMatchObject({ lane: 0, lanes: 2 })
    expect(byId.b).toMatchObject({ lane: 1, lanes: 2 })
    expect(byId.c).toMatchObject({ lane: 1, lanes: 2 })
  })

  it("clips a block that started the previous evening", () => {
    const [p] = layoutColumn([block("late", at(23, 0, "2026-10-02"), at(1))], dayStart, dayEnd)
    expect([p.startMin, p.endMin]).toEqual([0, 60])
  })
})
