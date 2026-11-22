// Checks that every link in the research library and content files still
// resolves: DOIs, sources, quote texts and Unsplash photo URLs.
//
//   node scripts/check-content-links.mjs
//
// Exits 1 when a link is broken. Sites that block automated requests (401,
// 403, 429) are reported as warnings, not failures.

import { readdir, readFile } from "node:fs/promises"
import { join } from "node:path"

const ROOTS = ["src/content", "docs/research"]
const URL_RE = /https:\/\/[^\s"'`<>\]]+/g
const CONCURRENCY = 6
const TIMEOUT_MS = 20_000

async function filesIn(dir) {
  const entries = await readdir(dir, { withFileTypes: true })
  return entries.filter((e) => e.isFile() && /\.(ts|md)$/.test(e.name) && !e.name.endsWith(".test.ts")).map((e) => join(dir, e.name))
}

// DOIs can contain balanced parentheses, e.g. 10.1016/S0065-2601(06)38002-1,
// so only a trailing ")" without a matching "(" belongs to the surrounding text.
function clean(url) {
  let u = url.replace(/[.,;:]+$/, "")
  const count = (s, ch) => s.split(ch).length - 1
  while (u.endsWith(")") && count(u, ")") > count(u, "(")) u = u.slice(0, -1).replace(/[.,;:]+$/, "")
  return u
}

async function check(url) {
  // Photo bases need a size to return an image; DOIs redirect, which is success.
  const target = url.startsWith("https://images.unsplash.com/photo-") && !url.includes("?") ? `${url}?w=64&q=10` : url
  const isDoi = url.startsWith("https://doi.org/")
  for (const method of ["HEAD", "GET"]) {
    try {
      const res = await fetch(target, {
        method,
        redirect: isDoi ? "manual" : "follow",
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: { "user-agent": "TimeTracker link check (personal project)" },
      })
      if (res.status < 400) return { url, status: res.status, ok: true }
      if (method === "HEAD" && [403, 405, 501].includes(res.status)) continue
      return { url, status: res.status, ok: false, blocked: [401, 403, 429].includes(res.status) }
    } catch (err) {
      if (method === "GET") return { url, status: String(err.cause?.code ?? err.name), ok: false }
    }
  }
  return { url, status: "unknown", ok: false }
}

const files = (await Promise.all(ROOTS.map(filesIn))).flat()
const urls = new Set()
for (const file of files) for (const m of (await readFile(file, "utf8")).matchAll(URL_RE)) urls.add(clean(m[0]))

const queue = [...urls]
const results = []
await Promise.all(
  Array.from({ length: CONCURRENCY }, async () => {
    while (queue.length) results.push(await check(queue.shift()))
  }),
)

const broken = results.filter((r) => !r.ok && !r.blocked)
const blocked = results.filter((r) => r.blocked)
for (const r of blocked) console.warn(`warn  ${r.status}  ${r.url}`)
for (const r of broken) console.error(`FAIL  ${r.status}  ${r.url}`)
console.log(`\n${results.length} links · ${results.length - broken.length - blocked.length} ok · ${blocked.length} blocked by the site · ${broken.length} broken`)
process.exit(broken.length ? 1 : 0)
