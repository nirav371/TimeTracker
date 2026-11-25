import { describe, expect, it } from "vitest"
import { answerFor, collectAnswers, commandFor, readableInput, toolNameFor } from "./assistant"

describe("tool names", () => {
  it("turns command names into tool names and back", () => {
    expect(toolNameFor("tasks.create")).toBe("tasks__create")
    expect(commandFor("tasks__create")).toBe("tasks.create")
    expect(commandFor("get_today")).toBeNull()
  })
})

describe("tool results", () => {
  const pending = { order: ["a", "b", "c"], answers: [{ toolUseId: "b", content: "read result" }] }

  it("waits until every proposed change has an answer", () => {
    expect(collectAnswers(pending, [{ toolUseId: "a", content: "done" }])).toBeNull()
  })

  it("sends them all back in the order the tools were called", () => {
    const all = collectAnswers(pending, [
      { toolUseId: "c", content: "declined" },
      { toolUseId: "a", content: "done" },
    ])
    expect(all?.map((a) => a.toolUseId)).toEqual(["a", "b", "c"])
  })

  it("tells the model plainly what happened", () => {
    expect(answerFor("declined", {}).content).toMatch(/declined/)
    expect(answerFor("failed", { error: "No such task." })).toMatchObject({ isError: true })
    expect(JSON.parse(answerFor("done", { result: "id-1" }).content)).toEqual({ done: true, result: "id-1" })
  })
})

describe("proposal details", () => {
  it("shows the inputs a person can read and leaves ids out", () => {
    expect(readableInput({ id: "6f0c0c1e-7a7e-4c6f-9a55-0f8a1e2b3c4d", title: "Call the bank", dueDate: "2026-11-26", categoryId: null, summary: "x" })).toBe(
      "title: Call the bank · due date: 2026-11-26",
    )
  })
})
