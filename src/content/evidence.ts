// Evidence grades, kept apart from the library so client code can show a
// grade without bundling every research entry.

export type Evidence = "A" | "B" | "C"

export const EVIDENCE_LABEL: Record<Evidence, string> = {
  A: "Strong: meta-analysis or replicated",
  B: "Good: solid peer-reviewed studies",
  C: "Tentative: single, small or contested",
}
