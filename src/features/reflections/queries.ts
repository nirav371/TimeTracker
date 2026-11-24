import "server-only"
import { cache } from "react"
import { readSql } from "@/lib/db"

export type Shutdown = { tomorrow: number; later: number; letGo: number; closedAt: string }
export type GoodThings = { items: string[] }
export type Woop = { wish: string; outcome: string; obstacle: string; plan: string }
export type Sweep = { kept: string[] }

type Kinds = { shutdown: Shutdown; gratitude: GoodThings; woop: Woop; sweep: Sweep }

/** One ritual's saved data for a date (a week's start for woop and sweep), or null. */
export const getReflection = cache(async <K extends keyof Kinds>(kind: K, date: string): Promise<Kinds[K] | null> => {
  const sql = await readSql()
  const [row] = await sql<{ data: Kinds[K] }[]>`select data from reflections where kind = ${kind} and date = ${date}::date`
  return row?.data ?? null
})
