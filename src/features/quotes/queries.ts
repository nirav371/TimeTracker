import "server-only"
import { cache } from "react"
import { QUOTES } from "@/content/quotes"
import { readSql } from "@/lib/db"
import { fromLibrary, fromMine, quoteDeck, type MyQuote, type QuoteContext, type QuoteItem } from "@/lib/quotes"
import { today } from "@/lib/time"
import { getEnabledFeatures, getSettings } from "@/features/settings/queries"

/** Your own quotes, newest first. */
export const listMyQuotes = cache(async (): Promise<MyQuote[]> => {
  const sql = await readSql()
  return sql<MyQuote[]>`select id, text, author, source, tags from quotes order by created_at desc`
})

/** Every quote in the collections you chose to rotate. */
const quotePool = cache(async (): Promise<QuoteItem[]> => {
  const { collections } = (await getSettings()).prefs.quotes
  const library = QUOTES.filter((q) => collections.includes(q.collection)).map(fromLibrary)
  const mine = collections.includes("mine") ? (await listMyQuotes()).map(fromMine) : []
  return [...library, ...mine]
})

/** Today's quote for a page plus the next few for shuffling; null while Quotes is off. */
export async function loadQuoteDeck(context: QuoteContext): Promise<QuoteItem[] | null> {
  if (!(await getEnabledFeatures()).includes("quotes")) return null
  const settings = await getSettings()
  const deck = quoteDeck({ pool: await quotePool(), context, date: today(settings.timezone) })
  return deck.length ? deck : null
}
