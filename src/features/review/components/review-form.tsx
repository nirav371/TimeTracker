"use client"

import { useState } from "react"
import { Star } from "lucide-react"
import { Field } from "@/components/shared"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { useAction } from "@/hooks/use-action"
import { cn } from "@/lib/utils"
import type { Review, ReviewPeriod } from "@/lib/types"
import { saveReview } from "../actions"

const RATINGS = ["Rough", "Meh", "Okay", "Good", "Great"]

export function ReviewForm({ period, periodStart, review }: { period: ReviewPeriod; periodStart: string; review: Review | null }) {
  const [form, setForm] = useState({
    rating: review?.rating ?? null,
    wins: review?.wins ?? "",
    improve: review?.improve ?? "",
    notes: review?.notes ?? "",
  })
  const { pending, run } = useAction()
  const noun = period === "day" ? "today" : "this week"

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        run(() => saveReview({ period, periodStart, ...form }), "Review saved")
      }}
    >
      <Field label={`How was ${noun}?`}>
        <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
          {RATINGS.map((label, i) => {
            const value = i + 1
            const on = form.rating !== null && value <= form.rating
            return (
              <button
                key={label}
                type="button"
                role="radio"
                aria-checked={form.rating === value}
                aria-label={label}
                title={label}
                onClick={() => setForm({ ...form, rating: form.rating === value ? null : value })}
                className="rounded p-0.5"
              >
                <Star className={cn("size-6", on ? "fill-amber-400 text-amber-400" : "text-muted-foreground/50")} />
              </button>
            )
          })}
          {form.rating && <span className="ml-2 text-sm text-muted-foreground">{RATINGS[form.rating - 1]}</span>}
        </div>
      </Field>
      <Field label="What went well?" htmlFor="rv-wins">
        <Textarea id="rv-wins" rows={3} value={form.wins} onChange={(e) => setForm({ ...form, wins: e.target.value })} />
      </Field>
      <Field label="What would you do differently?" htmlFor="rv-improve">
        <Textarea id="rv-improve" rows={3} value={form.improve} onChange={(e) => setForm({ ...form, improve: e.target.value })} />
      </Field>
      <Field label={period === "day" ? "Notes for tomorrow" : "Focus for next week"} htmlFor="rv-notes">
        <Textarea id="rv-notes" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
      </Field>
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : review ? "Update review" : "Save review"}
        </Button>
      </div>
    </form>
  )
}
