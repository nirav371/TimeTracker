import { describe, expect, it } from "vitest"
import { FEATURE_KEYS, FEATURE_PRESETS, FEATURES } from "./features"
import { PHOTO_BUCKETS, PHOTOS } from "./photos"
import { QUOTE_COLLECTIONS, QUOTE_TAGS, QUOTES } from "./quotes"
import { SCIENCE } from "./science"

function duplicates(values: readonly string[]): string[] {
  return values.filter((v, i) => values.indexOf(v) !== i)
}

describe("feature catalogue", () => {
  it("has unique keys", () => {
    expect(duplicates(FEATURES.map((f) => f.key))).toEqual([])
  })

  it("only locks features that start on", () => {
    for (const f of FEATURES) if ("locked" in f && f.locked) expect(f.defaultOn).toBe(true)
  })

  it("keeps locked features in every preset", () => {
    const locked = FEATURES.filter((f) => "locked" in f && f.locked).map((f) => f.key)
    for (const [name, keys] of Object.entries(FEATURE_PRESETS)) {
      for (const key of locked) expect(keys as readonly string[], `${name} → ${key}`).toContain(key)
    }
  })
})

describe("science library", () => {
  it("has unique ids", () => {
    expect(duplicates(SCIENCE.map((s) => s.id))).toEqual([])
  })

  it("gives every entry a source link, a grade and a plausible year", () => {
    for (const s of SCIENCE) {
      expect(s.url, s.id).toMatch(/^https:\/\//)
      expect(["A", "B", "C"], s.id).toContain(s.evidence)
      expect(s.year, s.id).toBeGreaterThan(1880)
      expect(s.year, s.id).toBeLessThanOrEqual(new Date().getFullYear())
      expect(s.finding.length, s.id).toBeGreaterThan(20)
    }
  })

  it("only points at features that exist", () => {
    for (const s of SCIENCE) for (const key of s.appliesTo) expect(FEATURE_KEYS, `${s.id} → ${key}`).toContain(key)
  })

  it("backs every feature that claims an effect with at least one entry", () => {
    const covered = new Set(SCIENCE.flatMap((s) => s.appliesTo))
    const uncovered = FEATURES.filter((f) => !covered.has(f.key)).map((f) => f.key)
    // Plain utilities and ambient touches make no research claim of their own.
    expect(uncovered.filter((k) => !["tasks", "dashboard", "routines", "quotes"].includes(k))).toEqual([])
  })
})

describe("quotes", () => {
  it("has unique ids", () => {
    expect(duplicates(QUOTES.map((q) => q.id))).toEqual([])
  })

  it("names a work and source for every quote and keeps them short", () => {
    for (const q of QUOTES) {
      expect(q.text.length, q.id).toBeLessThanOrEqual(220)
      expect(q.work.length, q.id).toBeGreaterThan(0)
      expect(q.source, q.id).toMatch(/^https:\/\//)
      expect(QUOTE_COLLECTIONS, q.id).toContain(q.collection)
      expect(q.tags.length, q.id).toBeGreaterThan(0)
      for (const t of q.tags) expect(QUOTE_TAGS, q.id).toContain(t)
    }
  })

  it("has quotes in every collection and for every tag", () => {
    for (const c of QUOTE_COLLECTIONS) expect(QUOTES.some((q) => q.collection === c), c).toBe(true)
    for (const t of QUOTE_TAGS) expect(QUOTES.some((q) => q.tags.includes(t)), t).toBe(true)
  })
})

describe("photos", () => {
  it("has unique ids", () => {
    expect(duplicates(PHOTOS.map((p) => p.id))).toEqual([])
  })

  it("credits every photo and describes it for screen readers", () => {
    for (const p of PHOTOS) {
      expect(p.src, p.id).toMatch(/^https:\/\/images\.unsplash\.com\/photo-/)
      expect(p.photographer.length, p.id).toBeGreaterThan(0)
      expect(p.profile, p.id).toMatch(/^https:\/\/unsplash\.com\/@/)
      expect(p.alt.length, p.id).toBeGreaterThan(10)
      expect(p.width, p.id).toBeGreaterThan(p.height)
    }
  })

  it("has at least three photos for every time of day", () => {
    for (const b of PHOTO_BUCKETS) expect(PHOTOS.filter((p) => p.bucket === b).length, b).toBeGreaterThanOrEqual(3)
  })
})
