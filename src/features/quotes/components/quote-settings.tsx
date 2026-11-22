"use client"

import { useOptimistic, useState } from "react"
import { Pencil, Plus, Quote, Trash2 } from "lucide-react"
import { Field } from "@/components/shared"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { QUOTE_TAGS, type QuoteTag } from "@/content/quotes"
import { useAction } from "@/hooks/use-action"
import { QUOTE_SOURCES, SOURCE_LABEL, type MyQuote, type QuoteSource } from "@/lib/quotes"
import { cn } from "@/lib/utils"
import { createQuote, deleteQuote, setQuoteCollections, updateQuote } from "../actions"

const TAG_LABEL: Record<QuoteTag, string> = {
  time: "Time",
  habits: "Habits",
  focus: "Focus",
  rest: "Rest",
  reflection: "Reflection",
  planning: "Planning",
  action: "Action",
  "fresh-start": "Fresh start",
}

export function QuoteSettings({ collections, counts, quotes }: { collections: QuoteSource[]; counts: Record<QuoteSource, number>; quotes: MyQuote[] }) {
  const [on, setOn] = useOptimistic(collections)
  const [editing, setEditing] = useState<MyQuote | "new" | null>(null)
  const { pending, run } = useAction()

  function toggle(source: QuoteSource, enabled: boolean) {
    const next = enabled ? [...on, source] : on.filter((s) => s !== source)
    run(async () => {
      setOn(QUOTE_SOURCES.filter((s) => next.includes(s)))
      return setQuoteCollections(next)
    })
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-start">
      <Card>
        <CardHeader>
          <CardTitle>Collections</CardTitle>
          <CardDescription>Choose what rotates. Each page gets a quote that fits it, and it changes daily.</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="divide-y rounded-lg ring-1 ring-foreground/10">
            {QUOTE_SOURCES.map((source) => {
              const checked = on.includes(source)
              const last = checked && on.length === 1
              return (
                <li key={source} className="flex items-center gap-3 px-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">
                      {SOURCE_LABEL[source].label} <span className="font-normal text-muted-foreground">· {counts[source]}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">{last ? "Keep at least one on, or switch Quotes off in Features." : SOURCE_LABEL[source].hint}</p>
                  </div>
                  <Switch checked={checked} disabled={last} onCheckedChange={(v) => toggle(source, v)} aria-label={SOURCE_LABEL[source].label} />
                </li>
              )
            })}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Your quotes</CardTitle>
          <CardDescription>Lines that matter to you. They come up twice as often as library quotes.</CardDescription>
          <CardAction>
            <Button variant="outline" size="sm" onClick={() => setEditing("new")}>
              <Plus />
              Add
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          {quotes.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed px-6 py-8 text-center">
              <Quote className="size-5 text-muted-foreground" />
              <p className="text-sm font-medium">No quotes of your own yet</p>
              <p className="max-w-xs text-xs text-muted-foreground">Add a line from a book, a teacher, or your own words.</p>
            </div>
          ) : (
            <ul className="divide-y rounded-lg ring-1 ring-foreground/10">
              {quotes.map((q) => (
                <li key={q.id} className="flex items-start gap-3 px-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm leading-relaxed">“{q.text}”</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {q.author ?? "Your words"}
                      {q.source && ` · ${q.source}`}
                      {q.tags.length > 0 && ` · ${q.tags.map((t) => TAG_LABEL[t as QuoteTag] ?? t).join(", ")}`}
                    </p>
                  </div>
                  <Button variant="ghost" size="icon-sm" aria-label="Edit quote" onClick={() => setEditing(q)}>
                    <Pencil />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Delete quote"
                    disabled={pending}
                    onClick={() => {
                      if (confirm("Delete this quote? This can't be undone.")) run(() => deleteQuote(q.id), "Quote deleted")
                    }}
                  >
                    <Trash2 />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <QuoteDialog key={editing === "new" ? "new" : editing?.id ?? "none"} editing={editing} onClose={() => setEditing(null)} />
    </div>
  )
}

function QuoteDialog({ editing, onClose }: { editing: MyQuote | "new" | null; onClose: () => void }) {
  const existing = editing && editing !== "new" ? editing : undefined
  const [text, setText] = useState(existing?.text ?? "")
  const [author, setAuthor] = useState(existing?.author ?? "")
  const [source, setSource] = useState(existing?.source ?? "")
  const [tags, setTags] = useState<QuoteTag[]>((existing?.tags ?? []) as QuoteTag[])
  const { pending, run } = useAction()

  async function save() {
    const input = { text, author, source, tags }
    const ok = await run(() => (existing ? updateQuote(existing.id, input) : createQuote(input)), existing ? "Quote saved" : "Quote added")
    if (ok) onClose()
  }

  return (
    <Dialog open={editing !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{existing ? "Edit quote" : "Add a quote"}</DialogTitle>
          <DialogDescription>Only you see your quotes.</DialogDescription>
        </DialogHeader>
        <form
          id="quote-form"
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
        >
          <Field label="Quote" htmlFor="quote-text" hint={`${text.trim().length}/500`}>
            <Textarea id="quote-text" value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={500} required autoFocus />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Author" htmlFor="quote-author" hint="Leave empty for your own words">
              <Input id="quote-author" value={author} onChange={(e) => setAuthor(e.target.value)} maxLength={120} />
            </Field>
            <Field label="Source" htmlFor="quote-source" hint="Book, talk or place, optional">
              <Input id="quote-source" value={source} onChange={(e) => setSource(e.target.value)} maxLength={200} />
            </Field>
          </div>
          <fieldset className="grid gap-2">
            <legend className="text-sm font-medium">Show it on</legend>
            <div className="flex flex-wrap gap-2">
              {QUOTE_TAGS.map((tag) => {
                const pressed = tags.includes(tag)
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={pressed}
                    onClick={() => setTags(pressed ? tags.filter((t) => t !== tag) : [...tags, tag])}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      pressed ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background/40 text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {TAG_LABEL[tag]}
                  </button>
                )
              })}
            </div>
            <p className="text-xs text-muted-foreground">Topics match it to pages, like Focus or Habits. Leave all off to show it anywhere.</p>
          </fieldset>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="quote-form" disabled={pending || !text.trim()}>
            {pending ? "Saving…" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
