import type { Category } from "./types"

// The value of time: what your work hours are worth at your hourly rate.
// Work categories only. Pricing leisure makes it less enjoyable (DeVoe &
// Pfeffer 2007), so rest, family and hobbies are never given a price.

export const CURRENCIES = ["INR", "USD", "EUR", "GBP", "CAD", "AUD", "AED", "SGD", "JPY", "CHF"] as const
export type Currency = (typeof CURRENCIES)[number]

// A fixed locale per currency, so the server and the browser print the same text.
const CURRENCY_LOCALE: Record<Currency, string> = {
  INR: "en-IN",
  USD: "en-US",
  EUR: "de-DE",
  GBP: "en-GB",
  CAD: "en-CA",
  AUD: "en-AU",
  AED: "en-AE",
  SGD: "en-SG",
  JPY: "ja-JP",
  CHF: "de-CH",
}

export function formatMoney(amount: number, currency: Currency): string {
  return new Intl.NumberFormat(CURRENCY_LOCALE[currency], { style: "currency", currency, maximumFractionDigits: amount >= 100 ? 0 : 2 }).format(amount)
}

/** Tracked minutes in work categories, from per-category totals. */
export function workMinutes(byCategory: { id: string; tracked: number }[], categories: Pick<Category, "id" | "kind">[]): number {
  const work = new Set(categories.filter((c) => c.kind === "work").map((c) => c.id))
  return byCategory.reduce((sum, c) => sum + (work.has(c.id) ? c.tracked : 0), 0)
}

/** What `minutes` of work are worth at `hourlyRate`. */
export const workValue = (minutes: number, hourlyRate: number) => Math.round((minutes / 60) * hourlyRate * 100) / 100
