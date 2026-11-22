import { describe, expect, it } from "vitest"
import { QUOTE_COLLECTIONS, QUOTES } from "@/content/quotes"
import { addDays } from "./time"
import { attribution, CONTEXT_TAGS, fromLibrary, fromMine, QUOTE_SOURCES, quoteDeck, type QuoteContext } from "./quotes"

const library = QUOTES.map(fromLibrary)
const mine = fromMine({ id: "11111111-1111-1111-1111-111111111111", text: "Small steps, every day.", author: null, source: null, tags: [] })
const contexts = Object.keys(CONTEXT_TAGS) as QuoteContext[]

describe("quote rotation", () => {
  it("is stable for a day and different the next day", () => {
    const a = quoteDeck({ pool: library, context: "habits", date: "2026-11-23" })
    const b = quoteDeck({ pool: library, context: "habits", date: "2026-11-23" })
    const c = quoteDeck({ pool: library, context: "habits", date: "2026-11-24" })
    expect(a.map((q) => q.id)).toEqual(b.map((q) => q.id))
    expect(c[0].id).not.toBe(a[0].id)
  })

  it("matches the page and returns unique quotes", () => {
    for (const context of contexts) {
      const deck = quoteDeck({ pool: library, context, date: "2026-11-23" })
      expect(deck.length, context).toBeGreaterThan(3)
      expect(new Set(deck.map((q) => q.id)).size).toBe(deck.length)
      for (const q of deck) expect(q.tags.some((t) => CONTEXT_TAGS[context].includes(t)), `${context}: ${q.id}`).toBe(true)
    }
  })

  it("walks through every matching quote before repeating one", () => {
    const matching = library.filter((q) => q.tags.includes("focus"))
    const days = Array.from({ length: matching.length }, (_, i) => quoteDeck({ pool: library, context: "focus", date: addDays("2026-11-01", i) })[0].id)
    expect(new Set(days).size).toBe(matching.length)
  })

  it("shows untagged quotes of your own everywhere, about twice as often", () => {
    const pool = [...library, mine]
    let hits = 0
    for (let i = 0; i < 400; i++) if (quoteDeck({ pool, context: "day", date: addDays("2026-01-01", i) })[0].id === mine.id) hits++
    const matching = pool.filter((q) => q.tags.length === 0 || q.tags.some((t) => CONTEXT_TAGS.day.includes(t))).length
    expect(hits).toBeGreaterThan(0)
    expect(hits / 400).toBeCloseTo(2 / (matching + 1), 1)
  })

  it("falls back to every quote when too few match, and handles an empty pool", () => {
    expect(quoteDeck({ pool: [mine, ...library.slice(0, 2)], context: "habits", date: "2026-11-23" }).length).toBe(3)
    expect(quoteDeck({ pool: [], context: "habits", date: "2026-11-23" })).toEqual([])
  })

  it("lists every library collection as a source", () => {
    for (const c of QUOTE_COLLECTIONS) expect(QUOTE_SOURCES).toContain(c)
  })

  it("credits translators and your own words", () => {
    const gita = library.find((q) => q.translator && q.translator !== q.author)!
    expect(attribution(gita).detail).toContain(`tr. ${gita.translator}`)
    expect(attribution(mine)).toEqual({ who: "You", detail: null })
  })
})
