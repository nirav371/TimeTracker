import { describe, expect, it } from "vitest"
import { calibrate, estimateNudge, isUrgent, moveToQuadrant, quadrantOf, QUADRANTS, quadrantStep, type EstimateSample } from "./priorities"

const today = "2026-11-23"
const t = (priority: number, dueDate: string | null) => ({ priority, dueDate })

describe("the matrix", () => {
  it("puts tasks in quadrants by priority and real due dates", () => {
    expect(quadrantOf(t(1, today), today)).toBe("do")
    expect(quadrantOf(t(2, "2026-11-24"), today)).toBe("do") // tomorrow is still urgent
    expect(quadrantOf(t(2, "2026-11-20"), today)).toBe("do") // overdue too
    expect(quadrantOf(t(2, "2026-11-25"), today)).toBe("schedule")
    expect(quadrantOf(t(2, null), today)).toBe("schedule")
    expect(quadrantOf(t(3, today), today)).toBe("limit")
    expect(quadrantOf(t(4, null), today)).toBe("later")
  })

  it("never invents urgency: no due date is never urgent", () => {
    expect(isUrgent({ dueDate: null }, today)).toBe(false)
  })

  it("changes only what a move needs", () => {
    expect(moveToQuadrant(t(3, null), "schedule", today)).toEqual({ priority: 2 })
    expect(moveToQuadrant(t(2, null), "do", today)).toEqual({ dueDate: today })
    expect(moveToQuadrant(t(2, today), "later", today)).toEqual({ priority: 3, dueDate: null })
    expect(moveToQuadrant(t(1, "2026-11-24"), "do", today)).toEqual({})
    // Every move lands where it was sent.
    for (const from of [t(1, today), t(2, null), t(3, "2026-11-24"), t(4, null)])
      for (const q of QUADRANTS) expect(quadrantOf({ ...from, ...moveToQuadrant(from, q.id, today) }, today)).toBe(q.id)
  })

  it("steps between quadrants with the arrow keys", () => {
    // Grid: left = due by tomorrow, up = important.
    expect(quadrantStep("later", "ArrowUp", false)).toBe("schedule")
    expect(quadrantStep("later", "ArrowLeft", false)).toBe("limit")
    expect(quadrantStep("do", "ArrowRight", false)).toBe("schedule")
    expect(quadrantStep("do", "ArrowDown", false)).toBe("limit")
    expect(quadrantStep("do", "ArrowUp", false)).toBeNull()
    expect(quadrantStep("do", "Tab", false)).toBeNull()
    // Stacked: list order, stopping at the ends.
    expect(quadrantStep("schedule", "ArrowDown", true)).toBe("limit")
    expect(quadrantStep("schedule", "ArrowLeft", true)).toBe("do")
    expect(quadrantStep("do", "ArrowUp", true)).toBeNull()
    expect(quadrantStep("later", "ArrowDown", true)).toBeNull()
  })
})

describe("estimate nudges", () => {
  const samples: EstimateSample[] = [
    ...Array.from({ length: 5 }, () => ({ categoryId: "work", estimate: 60, actual: 90 })),
    ...Array.from({ length: 3 }, () => ({ categoryId: "home", estimate: 30, actual: 30 })),
  ]

  it("uses the category's own history when it has enough, else everything", () => {
    expect(calibrate(samples, "work")).toEqual({ ratio: 1.5, samples: 5, scope: "category" })
    const home = calibrate(samples, "home")!
    expect(home.scope).toBe("all")
    expect(home.samples).toBe(8)
    expect(calibrate(samples.slice(0, 2), null)).toBeNull()
  })

  it("suggests a rounded, longer estimate when tasks overrun", () => {
    const n = estimateNudge(30, calibrate(samples, "work"))
    expect(n?.suggested).toBe(45)
    expect(n?.text).toContain("1.5×")
  })

  it("stays quiet when estimates are about right", () => {
    expect(estimateNudge(30, { ratio: 1.1, samples: 9, scope: "all" })).toBeNull()
    expect(estimateNudge(30, null)).toBeNull()
  })

  it("can suggest shorter estimates too", () => {
    expect(estimateNudge(60, { ratio: 0.5, samples: 6, scope: "all" })?.suggested).toBe(30)
  })
})
