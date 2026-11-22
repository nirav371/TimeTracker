import { describe, expect, it } from "vitest"
import { moveBy } from "./order"

describe("moveBy", () => {
  const ids = ["a", "b", "c", "d"]
  it("moves an item up or down one place", () => {
    expect(moveBy(ids, "c", -1)).toEqual(["a", "c", "b", "d"])
    expect(moveBy(ids, "a", 1)).toEqual(["b", "a", "c", "d"])
  })
  it("stops at the ends and ignores unknown ids", () => {
    expect(moveBy(ids, "a", -1)).toEqual(ids)
    expect(moveBy(ids, "d", 3)).toEqual(ids)
    expect(moveBy(ids, "x", 1)).toEqual(ids)
  })
  it("never changes the list it was given", () => {
    const copy = [...ids]
    moveBy(ids, "b", 2)
    expect(ids).toEqual(copy)
  })
})
