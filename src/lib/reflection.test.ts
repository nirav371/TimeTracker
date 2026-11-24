import { describe, expect, it } from "vitest"
import { freshStart } from "./reflection"

describe("fresh starts", () => {
  it("finds the biggest new beginning a day starts", () => {
    expect(freshStart("2027-01-01", 1)).toBe("year")
    expect(freshStart("2026-12-01", 1)).toBe("month")
    expect(freshStart("2026-11-23", 1)).toBe("week") // a Monday, weeks starting Monday
    expect(freshStart("2026-11-22", 0)).toBe("week") // a Sunday, weeks starting Sunday
    expect(freshStart("2026-11-24", 1)).toBeNull()
  })
})
