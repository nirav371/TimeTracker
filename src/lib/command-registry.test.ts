import { describe, expect, it } from "vitest"
import { FEATURE_KEYS } from "@/content/features"
import { COMMANDS, describeCommands, getCommand } from "./command-registry"

describe("command registry", () => {
  it("has unique, dotted names", () => {
    const names = COMMANDS.map((c) => c.name)
    expect(new Set(names).size).toBe(names.length)
    for (const name of names) expect(name).toMatch(/^[a-z]+\.[a-zA-Z]+$/)
  })

  it("describes every command for people and for the assistant", () => {
    for (const c of COMMANDS) {
      expect(c.title.length, c.name).toBeGreaterThan(3)
      expect(c.description.length, c.name).toBeGreaterThan(20)
      if (c.feature) expect(FEATURE_KEYS, c.name).toContain(c.feature)
    }
  })

  it("marks every delete as destructive", () => {
    for (const c of COMMANDS) if (/delete/i.test(c.name)) expect(c.kind, c.name).toBe("destructive")
  })

  it("turns every input into a JSON Schema object (ready to become an AI tool)", () => {
    const tools = describeCommands()
    expect(tools).toHaveLength(COMMANDS.length)
    for (const t of tools) expect(t.inputSchema, t.name).toMatchObject({ type: "object" })
  })

  it("validates inputs the same way the UI does", () => {
    const create = getCommand("tasks.create")!
    expect(create.input.safeParse({ title: "Write report", priority: 2 }).success).toBe(true)
    expect(create.input.safeParse({ title: "   " }).success).toBe(false)
    const log = getCommand("habits.log")!
    expect(log.input.safeParse({ habitId: "not-a-uuid", date: "2026-11-22", count: 1 }).success).toBe(false)
  })
})
