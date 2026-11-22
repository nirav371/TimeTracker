// Type-only imports: this module reaches the browser (via prefs), and the
// quote library itself must stay on the server.
import type { Quote, QuoteCollection, QuoteTag } from "@/content/quotes"
import type { PhotoBucket } from "@/content/photos"

// Quote rotation. Pure and deterministic, so the server and the browser agree
// and a page shows the same quote all day.
//
// Each page (or, on Today, each part of the day) has its own context. A
// context matches quotes by tag, has its own fixed shuffled order, and the
// date walks along that order, so every quote comes round once per cycle.
// Your own quotes come up twice as often as library quotes.

export type QuoteSource = QuoteCollection | "mine"
export const QUOTE_SOURCES = ["science", "philosophy", "indian", "mine"] as const satisfies readonly QuoteSource[]

export const SOURCE_LABEL: Record<QuoteSource, { label: string; hint: string }> = {
  science: { label: "Psychology & science", hint: "William James, Darwin, Kahneman, Annie Dillard and others" },
  philosophy: { label: "Classic philosophy", hint: "Seneca, Marcus Aurelius, Thoreau, Lao Tzu and others" },
  indian: { label: "Indian wisdom", hint: "The Gita, Tagore, Vivekananda, Kabir and the Tirukkural" },
  mine: { label: "Your quotes", hint: "Lines you add yourself" },
}

/** A quote ready to show: library and your own quotes in one shape. */
export type QuoteItem = {
  id: string
  text: string
  /** Null for your own words. */
  author: string | null
  /** Work, chapter or verse; for your quotes, the source you typed. */
  work: string | null
  year: number | null
  translator: string | null
  source: QuoteSource
  tags: readonly QuoteTag[]
  /** Where the text was checked. Null for your quotes. */
  url: string | null
}

export type MyQuote = { id: string; text: string; author: string | null; source: string | null; tags: string[] }

export function fromLibrary(q: Quote): QuoteItem {
  return { id: q.id, text: q.text, author: q.author, work: q.work, year: q.year, translator: q.translator, source: q.collection, tags: q.tags, url: q.source }
}

export function fromMine(q: MyQuote): QuoteItem {
  return {
    id: `mine-${q.id}`,
    text: q.text,
    author: q.author,
    work: q.source,
    year: null,
    translator: null,
    source: "mine",
    tags: q.tags as QuoteTag[],
    url: null,
  }
}

export const PAGE_CONTEXTS = ["planner", "tasks", "focus", "habits", "routines", "review", "insights"] as const
export type QuoteContext = PhotoBucket | (typeof PAGE_CONTEXTS)[number]

/** What each page (or part of the day, on Today) is about. */
export const CONTEXT_TAGS: Record<QuoteContext, readonly QuoteTag[]> = {
  dawn: ["fresh-start", "planning", "action"],
  day: ["focus", "action", "time"],
  dusk: ["reflection", "time"],
  night: ["rest", "reflection"],
  planner: ["planning", "time"],
  tasks: ["action", "planning"],
  focus: ["focus"],
  habits: ["habits"],
  routines: ["habits", "action"],
  review: ["reflection", "fresh-start"],
  insights: ["time", "reflection"],
}

/** Below this many matches a context falls back to every quote, so it never repeats daily. */
const MIN_MATCHES = 4

// FNV-1a: a small stable string hash.
function hash(text: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

// mulberry32: a small seeded random generator.
function random(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffled<T>(items: readonly T[], seed: number): T[] {
  const out = [...items]
  const next = random(seed)
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/**
 * Today's quote for a context, followed by the next ones for the shuffle
 * button. The first item is the quote of the day; ids are unique.
 */
export function quoteDeck({ pool, context, date, size = 8 }: { pool: readonly QuoteItem[]; context: QuoteContext; date: string; size?: number }): QuoteItem[] {
  if (pool.length === 0) return []
  const tags = CONTEXT_TAGS[context]
  const matching = pool.filter((q) => q.tags.length === 0 || q.tags.some((t) => tags.includes(t)))
  const base = matching.length >= MIN_MATCHES ? matching : pool
  // Ids sorted first so the order depends only on which quotes exist.
  const weighted = [...base].sort((a, b) => a.id.localeCompare(b.id)).flatMap((q) => (q.source === "mine" ? [q, q] : [q]))
  const order = shuffled(weighted, hash(context))
  const day = Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000)
  const start = ((day % order.length) + order.length) % order.length

  const deck: QuoteItem[] = []
  const seen = new Set<string>()
  for (let i = 0; i < order.length && deck.length < size; i++) {
    const q = order[(start + i) % order.length]
    if (seen.has(q.id)) continue
    seen.add(q.id)
    deck.push(q)
  }
  return deck
}

/** "Seneca · On the Shortness of Life, tr. John W. Basore" style attribution. */
export function attribution(q: Pick<QuoteItem, "author" | "work" | "translator" | "source">): { who: string; detail: string | null } {
  const who = q.author ?? (q.source === "mine" ? "You" : "Unknown")
  const parts = [q.work, q.translator && q.translator !== q.author ? `tr. ${q.translator}` : null].filter(Boolean)
  return { who, detail: parts.length ? parts.join(", ") : null }
}
