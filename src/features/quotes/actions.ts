"use server"

// Server actions for the UI: thin wrappers over ./commands.ts.

import { runCommand } from "@/lib/commands"
import type { QuoteSource } from "@/lib/quotes"
import * as commands from "./commands"
import type { QuoteInput } from "./commands"

export async function createQuote(input: QuoteInput) {
  return runCommand(commands.createQuote, input)
}

export async function updateQuote(quoteId: string, input: QuoteInput) {
  return runCommand(commands.updateQuote, { ...input, id: quoteId })
}

export async function deleteQuote(quoteId: string) {
  return runCommand(commands.deleteQuote, { id: quoteId })
}

export async function setQuoteCollections(collections: QuoteSource[]) {
  return runCommand(commands.setQuoteCollections, { collections })
}
