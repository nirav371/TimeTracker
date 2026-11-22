import "server-only"
import { z } from "zod"
import { QUOTE_TAGS } from "@/content/quotes"
import { getSql } from "@/lib/db"
import { defineCommand } from "@/lib/commands"
import { quotePrefsInput } from "@/lib/prefs"
import { id } from "@/lib/schemas"

const optional = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, { message: `${label} is too long.` })
    .nullable()
    .optional()
    .transform((v) => (v ? v : null))

export const quoteInput = z.object({
  text: z.string().trim().min(1, { message: "Write the quote." }).max(500, { message: "Keep it under 500 characters." }),
  author: optional(120, "Author"),
  source: optional(200, "Source"),
  tags: z
    .array(z.enum(QUOTE_TAGS))
    .max(QUOTE_TAGS.length)
    .default([])
    .transform((t) => [...new Set(t)]),
})
export type QuoteInput = z.input<typeof quoteInput>

export const createQuote = defineCommand({
  name: "quotes.create",
  title: "Add a quote",
  description: "Adds one of your own quotes to the rotation. Leave author empty for your own words. Tags (time, habits, focus, rest, reflection, planning, action, fresh-start) match it to pages; with no tags it can show anywhere.",
  feature: "quotes",
  kind: "write",
  input: quoteInput,
  run: async (q) => {
    const [row] = await getSql()<{ id: string }[]>`
      insert into quotes (text, author, source, tags) values (${q.text}, ${q.author}, ${q.source}, ${q.tags}) returning id`
    return row.id
  },
})

export const updateQuote = defineCommand({
  name: "quotes.update",
  title: "Edit a quote",
  description: "Replaces the text, author, source and tags of one of your quotes.",
  feature: "quotes",
  kind: "write",
  input: quoteInput.extend({ id }),
  run: async (q) => {
    await getSql()`update quotes set text = ${q.text}, author = ${q.author}, source = ${q.source}, tags = ${q.tags} where id = ${q.id}`
    return null
  },
})

export const deleteQuote = defineCommand({
  name: "quotes.delete",
  title: "Delete a quote",
  description: "Deletes one of your own quotes. Library quotes cannot be deleted; switch their collection off instead.",
  feature: "quotes",
  kind: "destructive",
  input: z.object({ id }),
  run: async ({ id: quoteId }) => {
    await getSql()`delete from quotes where id = ${quoteId}`
    return null
  },
})

export const setQuoteCollections = defineCommand({
  name: "quotes.setCollections",
  title: "Choose quote collections",
  description: "Sets which collections rotate: science, philosophy, indian and mine (your own quotes). At least one.",
  feature: "quotes",
  kind: "write",
  input: quotePrefsInput,
  run: async (prefs) => {
    const sql = getSql()
    await sql`update settings set prefs = jsonb_set(prefs, '{quotes}', ${sql.json(prefs)}), updated_at = now() where id = 1`
    return null
  },
})

export const QUOTE_COMMANDS = [createQuote, updateQuote, deleteQuote, setQuoteCollections]
