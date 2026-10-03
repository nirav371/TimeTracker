import "server-only"
import postgres from "postgres"
import { connection } from "next/server"

// One pooled client per server process. In dev, hot reloads would otherwise
// open a new pool on every edit, so it is parked on globalThis.
const globalForSql = globalThis as unknown as { sql?: postgres.Sql }

function createSql() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.")
  return postgres(url, {
    // Supabase's transaction pooler (port 6543) does not support prepared statements.
    prepare: false,
    max: 5,
    idle_timeout: 20,
    transform: postgres.camel,
    types: {
      // Keep `date` columns as plain "yyyy-MM-dd" strings instead of
      // midnight Date objects in the server's own timezone.
      date: {
        to: 1082,
        from: [1082],
        serialize: (x: string) => x,
        parse: (x: string) => x,
      },
    },
  })
}

export function getSql(): postgres.Sql {
  globalForSql.sql ??= createSql()
  return globalForSql.sql
}

/** For reads during render: opts the page out of build-time prerendering. */
export async function readSql(): Promise<postgres.Sql> {
  await connection()
  return getSql()
}
