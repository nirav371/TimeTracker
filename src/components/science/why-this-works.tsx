import { SCIENCE } from "@/content/science"
import { getEnabledFeatures } from "@/features/settings/queries"
import { WhyPopover, type WhyEntry } from "./why-popover"

/**
 * "Why this works" note for a page or widget. Server component: only the
 * named entries reach the browser. Hidden when the Science feature is off.
 */
export async function WhyThisWorks({ ids, label }: { ids: string[]; label?: string }) {
  if (!(await getEnabledFeatures()).includes("science")) return null
  const entries: WhyEntry[] = ids
    .map((id) => SCIENCE.find((s) => s.id === id))
    .filter((s): s is NonNullable<typeof s> => s !== undefined)
    .map(({ id, title, finding, authors, year, evidence }) => ({ id, title, finding, authors, year, evidence }))
  if (entries.length === 0) return null
  return <WhyPopover entries={entries} label={label} />
}
