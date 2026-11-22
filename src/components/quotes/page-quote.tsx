import { loadQuoteDeck } from "@/features/quotes/queries"
import type { QuoteContext } from "@/lib/quotes"
import { QuoteRotator } from "./quote-rotator"

/**
 * A quiet quote at the end of a page, matched to what the page is about.
 * Server component: only today's few quotes reach the browser. Hidden while
 * Quotes is off in Settings › Features.
 */
export async function PageQuote({ context }: { context: QuoteContext }) {
  const deck = await loadQuoteDeck(context)
  if (!deck) return null
  return <QuoteRotator deck={deck} variant="footer" />
}
