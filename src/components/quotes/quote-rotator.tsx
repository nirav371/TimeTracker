"use client"

import { useState } from "react"
import { Shuffle } from "lucide-react"
import { cn } from "@/lib/utils"
import { attribution, type QuoteItem } from "@/lib/quotes"

/**
 * Shows the first quote of a deck; the shuffle button steps through the rest.
 * "hero" sits on a photo (white text on a scrim), "card" sits in a card,
 * "footer" sits quietly at the end of a page.
 */
export function QuoteRotator({ deck, variant, className }: { deck: QuoteItem[]; variant: "hero" | "card" | "footer"; className?: string }) {
  const [index, setIndex] = useState(0)
  const quote = deck[index % deck.length]
  const { who, detail } = attribution(quote)
  const hero = variant === "hero"

  const shuffle =
    deck.length > 1 ? (
      <button
        type="button"
        aria-label="Show another quote"
        title="Show another quote"
        onClick={() => setIndex((i) => (i + 1) % deck.length)}
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-lg outline-none transition-colors focus-visible:ring-2",
          hero
            ? "size-9 bg-black/60 text-white backdrop-blur-sm hover:bg-black/75 focus-visible:ring-white/80 max-sm:size-11"
            : "size-8 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring max-sm:size-11",
        )}
      >
        <Shuffle className="size-4" />
      </button>
    ) : null

  const body = (
    <figure key={quote.id} className="animate-in fade-in duration-500 motion-reduce:animate-none">
      <blockquote
        className={cn(
          "text-balance",
          hero && "font-heading text-lg leading-snug font-medium md:text-xl",
          variant === "card" && "font-heading text-lg leading-snug font-medium",
          variant === "footer" && "font-heading text-[15px] leading-relaxed text-foreground/80",
        )}
      >
        “{quote.text}”
      </blockquote>
      <figcaption className={cn("mt-1.5 text-xs", hero ? "text-white/85" : "text-muted-foreground")}>
        <span className="font-medium">{who}</span>
        {detail && <span> · {detail}</span>}
        {quote.year && <span>, {quote.year}</span>}
      </figcaption>
    </figure>
  )

  if (hero) {
    return (
      // justify-between keeps the shuffle button in one place whatever the quote's length.
      <div className={cn("flex w-full items-end justify-between gap-3", className)}>
        <div className="min-w-0 max-w-2xl rounded-xl bg-black/35 px-4 py-3 text-white backdrop-blur-md" aria-live="polite">
          {body}
        </div>
        {shuffle}
      </div>
    )
  }

  if (variant === "card") {
    return (
      <div className={cn("flex items-start gap-3", className)}>
        <div className="min-w-0 flex-1" aria-live="polite">
          {body}
        </div>
        {shuffle}
      </div>
    )
  }

  return (
    <aside aria-label="Quote" className={cn("mx-auto mt-16 flex max-w-2xl flex-col items-center gap-2 text-center", className)}>
      <span aria-hidden className="h-px w-12 bg-border" />
      <div aria-live="polite">{body}</div>
      {shuffle}
    </aside>
  )
}
