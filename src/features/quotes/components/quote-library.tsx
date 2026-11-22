import { ArrowUpRight, ChevronRight } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { QUOTE_COLLECTIONS, QUOTES } from "@/content/quotes"
import { attribution, fromLibrary, SOURCE_LABEL } from "@/lib/quotes"

/** Every library quote with where it was checked. Server-rendered; no JavaScript. */
export function QuoteLibrary() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>The library</CardTitle>
        <CardDescription>
          {QUOTES.length} quotes, each matched word for word against its source: public-domain books, the 1886 Tirukkural, or sourced Wikiquote entries.
          Popular lines that are misattributed were left out.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-2">
        {QUOTE_COLLECTIONS.map((collection) => {
          const items = QUOTES.filter((q) => q.collection === collection).map(fromLibrary)
          return (
            <details key={collection} className="group rounded-lg ring-1 ring-foreground/10">
              <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2.5 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                <ChevronRight className="size-4 text-muted-foreground transition-transform group-open:rotate-90" />
                {SOURCE_LABEL[collection].label}
                <span className="font-normal text-muted-foreground">· {items.length}</span>
              </summary>
              <ul className="grid gap-3 border-t border-border px-4 py-3">
                {items.map((q) => {
                  const { who, detail } = attribution(q)
                  return (
                    <li key={q.id} className="grid gap-0.5">
                      <p className="text-sm leading-relaxed">“{q.text}”</p>
                      <p className="text-xs text-muted-foreground">
                        {who}
                        {detail && ` · ${detail}`}
                        {q.year && `, ${q.year}`}
                        {q.url && (
                          <>
                            {" · "}
                            <a href={q.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 hover:text-primary">
                              Source
                              <ArrowUpRight className="size-3" />
                            </a>
                          </>
                        )}
                      </p>
                    </li>
                  )
                })}
              </ul>
            </details>
          )
        })}
      </CardContent>
    </Card>
  )
}
