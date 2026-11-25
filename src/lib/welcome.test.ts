import { describe, expect, it } from "vitest"
import { DEFAULT_WELCOME, parsePrefs } from "./prefs"

describe("first-visit welcome flag", () => {
  it("is not done for a new account", () => {
    expect(parsePrefs(undefined).welcome).toEqual(DEFAULT_WELCOME)
    expect(parsePrefs({}).welcome.done).toBe(false)
  })

  it("reads a finished welcome", () => {
    expect(parsePrefs({ welcome: { done: true } }).welcome.done).toBe(true)
  })

  it("falls back to not done for a broken value, without resetting other prefs", () => {
    const prefs = parsePrefs({ welcome: { done: "yes" }, appearance: { theme: "aurora" } })
    expect(prefs.welcome.done).toBe(false)
    expect(prefs.appearance.theme).toBe("aurora")
  })
})
