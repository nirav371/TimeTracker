import { cn } from "@/lib/utils"
import { EVIDENCE_LABEL, type Evidence } from "@/content/evidence"

const STYLE: Record<Evidence, string> = {
  A: "bg-emerald-500/15 text-emerald-700 ring-emerald-500/30 dark:text-emerald-300",
  B: "bg-sky-500/15 text-sky-700 ring-sky-500/30 dark:text-sky-300",
  C: "bg-amber-500/15 text-amber-800 ring-amber-500/30 dark:text-amber-300",
}

/** The A/B/C evidence grade, with its meaning as a tooltip and for screen readers. */
export function EvidenceBadge({ grade, className }: { grade: Evidence; className?: string }) {
  return (
    <span
      title={EVIDENCE_LABEL[grade]}
      className={cn("inline-flex shrink-0 items-center rounded-md px-1.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset", STYLE[grade], className)}
    >
      <span aria-hidden>{grade}</span>
      <span className="sr-only">Evidence grade {grade}: {EVIDENCE_LABEL[grade]}</span>
    </span>
  )
}
