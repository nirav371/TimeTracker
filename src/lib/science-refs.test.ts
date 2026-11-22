import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { SCIENCE } from "@/content/science"

// <WhyThisWorks ids={[...]}/> silently drops unknown ids, so check every id
// written in the source points at a real entry in the science library.

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name)
    if (e.isDirectory()) return sourceFiles(full)
    return /\.tsx?$/.test(e.name) && !e.name.endsWith(".test.ts") ? [full] : []
  })
}

describe("science references", () => {
  it("every WhyThisWorks id exists in the science library", () => {
    const known = new Set(SCIENCE.map((s) => s.id))
    const refs: { file: string; id: string }[] = []
    for (const file of sourceFiles(path.resolve("src"))) {
      const text = fs.readFileSync(file, "utf8")
      for (const m of text.matchAll(/<WhyThisWorks ids=\{\[([^\]]*)\]\}/g)) {
        for (const id of m[1].matchAll(/"([^"]+)"/g)) refs.push({ file: path.relative("src", file), id: id[1] })
      }
    }
    expect(refs.length).toBeGreaterThan(10)
    for (const r of refs) expect(known, `${r.file}: ${r.id}`).toContain(r.id)
  })
})
