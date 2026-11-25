import "server-only"
import { AsyncLocalStorage } from "node:async_hooks"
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

// Inside `inTransaction`, every getSql() (and so every command) runs in that
// one transaction, without the commands having to know.
const transaction = new AsyncLocalStorage<postgres.Sql>()

export function getSql(): postgres.Sql {
  const tx = transaction.getStore()
  if (tx) return tx
  globalForSql.sql ??= createSql()
  return globalForSql.sql
}

/** A transaction that passes for the pool: a command's own `begin` becomes a savepoint inside it. */
function asPool(tx: postgres.TransactionSql): postgres.Sql {
  return new Proxy(tx, {
    get(target, prop, receiver) {
      if (prop === "begin") return (fn: (sql: postgres.TransactionSql) => unknown) => target.savepoint(fn as never)
      return Reflect.get(target, prop, receiver)
    },
  }) as unknown as postgres.Sql
}

/**
 * Runs `fn` in one transaction: everything commits together or not at all.
 * With `actionId`, the undo triggers record every row it touches under that
 * id, so `select tt_undo(id)` can put them back (see the assistant migration).
 */
export async function inTransaction<T>(fn: () => Promise<T>, { actionId }: { actionId?: string } = {}): Promise<T> {
  globalForSql.sql ??= createSql()
  return globalForSql.sql.begin(async (tx) => {
    if (actionId) await tx`select set_config('tt.action', ${actionId}, true)`
    return transaction.run(asPool(tx), fn)
  }) as Promise<T>
}

/** For reads during render: opts the page out of build-time prerendering. */
export async function readSql(): Promise<postgres.Sql> {
  await connection()
  return getSql()
}

/**
 * A copy of query data with postgres.js `Result` arrays turned into plain
 * arrays (and plain objects copied), ready to pass as props. A Result is an
 * Array subclass that also carries its statement and columns; in development
 * React serializes props for its dev tools, and Today spreads its data into
 * every widget, so that extra baggage once ran the dev server out of memory.
 * Maps, Sets and Dates are kept as they are.
 */
export function plainRows<T>(value: T): T {
  if (Array.isArray(value)) return Array.from(value, (v) => plainRows(v)) as T
  if (value !== null && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, plainRows(v)])) as T
  }
  return value
}
