"use client"

import Link from "next/link"
import { ArrowUpRight, FlaskConical } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import type { Evidence } from "@/content/evidence"
import { EvidenceBadge } from "./evidence-badge"

export type WhyEntry = { id: string; title: string; finding: string; authors: string; year: number; evidence: Evidence }

export function WhyPopover({ entries, label = "Why this works" }: { entries: WhyEntry[]; label?: string }) {
  return (
    <Popover>
      <PopoverTrigger className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/40 px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
        <FlaskConical className="size-3.5" />
        {label}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 gap-3 p-3">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">The research behind this</p>
        <ul className="grid gap-3">
          {entries.map((e) => (
            <li key={e.id} className="grid gap-1">
              <div className="flex items-start gap-2">
                <p className="flex-1 text-sm font-medium leading-snug">{e.title}</p>
                <EvidenceBadge grade={e.evidence} />
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">{e.finding}</p>
              <Link href={`/science#${e.id}`} className="inline-flex w-fit items-center gap-0.5 text-xs font-medium text-primary hover:underline">
                {e.authors} {e.year}
                <ArrowUpRight className="size-3" />
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/science" className="border-t border-border pt-2 text-xs text-muted-foreground hover:text-foreground">
          All research and how it is graded →
        </Link>
      </PopoverContent>
    </Popover>
  )
}
