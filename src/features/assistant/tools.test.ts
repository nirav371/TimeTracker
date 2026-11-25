import { describe, expect, it } from "vitest"
import { FEATURE_KEYS } from "@/content/features"
import { HIDDEN_COMMANDS, toolNameFor } from "@/lib/assistant"
import { COMMANDS } from "@/lib/command-registry"
import { toolsFor } from "./tools"

describe("assistant tools", () => {
  const { tools, commands, reads } = toolsFor([...FEATURE_KEYS])

  it("offers every command except the hidden ones, plus the read tools", () => {
    expect(commands.size).toBe(COMMANDS.filter((c) => !HIDDEN_COMMANDS.has(c.name)).length)
    expect(tools.length).toBe(commands.size + reads.size)
    for (const name of HIDDEN_COMMANDS) expect(commands.has(toolNameFor(name)), name).toBe(false)
  })

  it("gives each tool a valid name and an object schema", () => {
    const names = tools.map((t) => t.name)
    expect(new Set(names).size).toBe(names.length)
    for (const tool of tools) {
      expect(tool.name, tool.name).toMatch(/^[a-zA-Z0-9_-]{1,64}$/)
      expect(tool.input_schema.type, tool.name).toBe("object")
    }
  })

  it("asks for a plain-words summary on every change", () => {
    for (const tool of tools) {
      if (!tool.name.includes("__")) continue
      expect(tool.input_schema.required, tool.name).toContain("summary")
    }
  })

  it("leaves out commands whose feature is off", () => {
    const off = toolsFor(FEATURE_KEYS.filter((k) => k !== "paths"))
    expect([...off.commands.keys()].some((n) => n.startsWith("paths__"))).toBe(false)
    expect(off.reads.has("list_paths")).toBe(false)
  })
})
