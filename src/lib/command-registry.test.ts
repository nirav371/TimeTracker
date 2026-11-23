import { describe, expect, it } from "vitest"
import { FEATURE_KEYS } from "@/content/features"
import { COMMANDS, describeCommands, getCommand } from "./command-registry"

describe("command registry", () => {
  it("has unique, dotted names", () => {
    const names = COMMANDS.map((c) => c.name)
    expect(new Set(names).size).toBe(names.length)
    // feature.verb, e.g. tasks.create or top3.set
    for (const name of names) expect(name).toMatch(/^[a-z][a-z0-9]*\.[a-zA-Z]+$/)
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

  it("reorders with a full list of ids, each once", () => {
    const [a, b] = ["11111111-1111-4111-8111-111111111111", "22222222-2222-4222-8222-222222222222"]
    for (const name of ["habits.reorder", "categories.reorder"]) {
      const cmd = getCommand(name)!
      expect(cmd.input.safeParse({ ids: [a, b] }).success, name).toBe(true)
      expect(cmd.input.safeParse({ ids: [a, a] }).success, name).toBe(false)
      expect(cmd.input.safeParse({ ids: [] }).success, name).toBe(false)
    }
    expect(getCommand("routines.reorderSteps")!.input.safeParse({ routineId: a, ids: [b] }).success).toBe(true)
  })

  it("updates one device's dashboard at a time", () => {
    const cmd = getCommand("settings.updateDashboard")!
    expect(cmd.input.safeParse({ device: "phone", order: ["guide"], hidden: [] }).success).toBe(true)
    expect(cmd.input.safeParse({ device: "desktop", order: ["guide"], hidden: [], sizes: { now: "full" } }).success).toBe(true)
    expect(cmd.input.safeParse({ device: "tablet", order: [], hidden: [] }).success).toBe(false)
    expect(cmd.input.safeParse({ device: "desktop", order: [], hidden: [], sizes: { week: "giant" } }).success).toBe(false)
  })
})
