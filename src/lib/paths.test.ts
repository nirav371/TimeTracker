import { describe, expect, it } from "vitest"
import { PATHS } from "@/content/paths"
import { pathStatusLabel, pathView, stepDays, type PathProgress } from "./paths"

const today = "2026-11-25"
const log = (date: string, count = 1) => ({ date, count })
const path = PATHS[0]
const progress = (over: Partial<PathProgress> = {}): PathProgress => ({
  pathId: path.id,
  step: 1,
  status: "active",
  habitId: "h1",
  stepStartedOn: "2026-11-20",
  startedAt: new Date("2026-11-13T08:00:00Z"),
  ...over,
})

describe("a step's week", () => {
  it("counts done days in the last seven days", () => {
    expect(stepDays([log("2026-11-19"), log("2026-11-20"), log("2026-11-24"), log("2026-11-25")], 1, "2026-11-01", today)).toBe(4)
  })

  it("ignores days before the step began", () => {
    expect(stepDays([log("2026-11-21"), log("2026-11-23"), log("2026-11-24")], 1, "2026-11-23", today)).toBe(2)
  })

  it("only counts days that met the habit's target", () => {
    expect(stepDays([log("2026-11-24", 1), log("2026-11-25", 2)], 2, "2026-11-01", today)).toBe(1)
  })
})

describe("where a path stands", () => {
  it("opens the next step once the goal is met", () => {
    const view = pathView(path, progress(), path.steps[1].goal)
    expect(view.current?.id).toBe(path.steps[1].id)
    expect(view.met).toBe(true)
    expect(pathView(path, progress(), path.steps[1].goal - 1).met).toBe(false)
  })

  it("has no current step before starting or once finished", () => {
    expect(pathView(path, null, 0).current).toBeNull()
    expect(pathView(path, progress({ status: "done", step: 3 }), 5)).toMatchObject({ current: null, met: false })
  })

  it("notices when the step's habit is gone", () => {
    expect(pathView(path, progress({ habitId: null }), 0).habitMissing).toBe(true)
  })

  it("labels the status in plain words", () => {
    expect(pathStatusLabel({ path, progress: null })).toBe("Not started")
    expect(pathStatusLabel({ path, progress: progress() })).toBe(`Step 2 of ${path.steps.length}`)
    expect(pathStatusLabel({ path, progress: progress({ status: "paused" }) })).toBe(`Paused at step 2 of ${path.steps.length}`)
    expect(pathStatusLabel({ path, progress: progress({ status: "done" }) })).toBe("Finished")
  })
})
