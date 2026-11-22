import type { Metadata } from "next"
import Link from "next/link"
import { ArrowUpRight, TriangleAlert } from "lucide-react"
import { PageHeader } from "@/components/shared"
import { EvidenceBadge } from "@/components/science/evidence-badge"
import { EVIDENCE_LABEL, SCIENCE, type Evidence, type ScienceEntry, type Topic } from "@/content/science"
import { featureLabel } from "@/lib/features"
import { requireFeature } from "@/features/settings/queries"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Science" }

const TOPICS: { id: Topic; label: string }[] = [
  { id: "time-management", label: "Does time management work?" },
  { id: "planning", label: "Planning & estimating" },
  { id: "priorities", label: "Priorities" },
  { id: "goals", label: "Goals & plans" },
  { id: "procrastination", label: "Procrastination" },
  { id: "habits", label: "Habits" },
  { id: "motivation", label: "Motivation & feedback" },
  { id: "attention", label: "Attention & deep work" },
  { id: "energy", label: "Energy, rhythm & breaks" },
  { id: "nature", label: "Nature" },
  { id: "tracking", label: "Tracking your time" },
  { id: "reflection", label: "Reflection & wellbeing" },
  { id: "time-value", label: "The value of time" },
  { id: "reminders", label: "Reminders" },
  { id: "design", label: "How the app is designed" },
  { id: "myth", label: "Myths we don't build on" },
]
const GRADES: Evidence[] = ["A", "B", "C"]

function href(topic: string | null, grade: string | null) {
  const q = new URLSearchParams()
  if (topic) q.set("topic", topic)
  if (grade) q.set("grade", grade)
  const s = q.toString()
  return s ? `/science?${s}` : "/science"
}

function Chip({ to, active, children }: { to: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={to}
      aria-current={active ? "true" : undefined}
      className={cn(
        "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
        active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </Link>
  )
}

function EntryCard({ entry }: { entry: ScienceEntry }) {
  const myth = entry.topic === "myth"
  return (
    <article
      id={entry.id}
      className={cn(
        "glass-surface grid scroll-mt-24 content-start gap-3 rounded-xl border bg-card p-5 target:ring-2 target:ring-primary",
        myth ? "border-dashed border-border" : "border-border",
      )}
    >
      <div className="flex items-start gap-3">
        <h3 className="flex-1 font-heading text-[15px] leading-snug font-semibold">{entry.title}</h3>
        <EvidenceBadge grade={entry.evidence} />
      </div>
      <p className="max-w-prose text-sm leading-relaxed text-foreground/85">{entry.finding}</p>
      <p className="max-w-prose text-sm leading-relaxed">
        <span className="font-medium text-primary">In TimeTracker: </span>
        <span className="text-muted-foreground">{entry.inApp}</span>
      </p>
      {entry.caution && (
        <p className="flex max-w-prose gap-2 rounded-lg bg-amber-500/10 px-3 py-2 text-xs leading-relaxed text-amber-800 dark:text-amber-300">
          <TriangleAlert className="mt-px size-3.5 shrink-0" />
          {entry.caution}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs text-muted-foreground">
        <a href={entry.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 font-medium text-foreground/80 hover:text-primary">
          {entry.authors} ({entry.year})
          <ArrowUpRight className="size-3" />
        </a>
        <span className="min-w-0 truncate">{entry.source}</span>
      </div>
      {entry.appliesTo.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {entry.appliesTo.map((key) => (
            <span key={key} className="rounded-md bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">
              {featureLabel(key)}
            </span>
          ))}
        </div>
      )}
    </article>
  )
}

export default async function SciencePage({ searchParams }: PageProps<"/science">) {
  await requireFeature("science")
  const params = await searchParams
  const topic = TOPICS.some((t) => t.id === params.topic) ? (params.topic as Topic) : null
  const grade = GRADES.includes(params.grade as Evidence) ? (params.grade as Evidence) : null

  const filtered = SCIENCE.filter((s) => (!topic || s.topic === topic) && (!grade || s.evidence === grade))
  const counts = Object.fromEntries(GRADES.map((g) => [g, SCIENCE.filter((s) => s.evidence === g).length])) as Record<Evidence, number>

  return (
    <>
      <PageHeader
        title="The science behind TimeTracker"
        description={`${SCIENCE.length} studies, each checked against its source and graded. Popular claims that failed to replicate are shown, not hidden.`}
      />

      <section aria-label="How the evidence is graded" className="mb-6 grid gap-3 sm:grid-cols-3">
        {GRADES.map((g) => (
          <Link key={g} href={href(topic, grade === g ? null : g)} className={cn("glass-surface flex items-start gap-3 rounded-xl border bg-card p-4 transition-colors", grade === g ? "border-primary" : "border-border hover:border-foreground/20")}>
            <EvidenceBadge grade={g} className="text-sm" />
            <span className="min-w-0">
              <span className="block text-sm font-medium">{EVIDENCE_LABEL[g].split(":")[0]}</span>
              <span className="block text-xs text-muted-foreground">
                {EVIDENCE_LABEL[g].split(": ")[1]} · {counts[g]} entries
              </span>
            </span>
          </Link>
        ))}
      </section>

      <nav aria-label="Topics" className="mb-8 flex flex-wrap gap-2">
        <Chip to={href(null, grade)} active={!topic}>
          All topics
        </Chip>
        {TOPICS.map((t) => (
          <Chip key={t.id} to={href(t.id, grade)} active={topic === t.id}>
            {t.label}
          </Chip>
        ))}
      </nav>

      {filtered.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted-foreground">No entries match. Try another topic or grade.</p>
      ) : (
        <div className="grid gap-10">
          {TOPICS.map((t) => {
            const entries = filtered.filter((s) => s.topic === t.id)
            if (entries.length === 0) return null
            return (
              <section key={t.id} aria-labelledby={`topic-${t.id}`} className="grid gap-4">
                <h2 id={`topic-${t.id}`} className="font-heading text-lg font-semibold tracking-tight">
                  {t.label} <span className="text-sm font-normal text-muted-foreground">· {entries.length}</span>
                </h2>
                <div className="grid gap-4 lg:grid-cols-2">
                  {entries.map((entry) => (
                    <EntryCard key={entry.id} entry={entry} />
                  ))}
                </div>
              </section>
            )
          })}
        </div>
      )}
    </>
  )
}
