"use client"

import { Undo2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAction } from "@/hooks/use-action"
import type { Task } from "@/lib/types"
import { letGoTask } from "../actions"

/** Tasks you let go of on purpose. Nothing is lost: bring one back any time. */
export function LetGoList({ tasks }: { tasks: Task[] }) {
  const { run, pending } = useAction()
  if (tasks.length === 0) return null
  return (
    <section aria-labelledby="let-go-h" className="mt-8 grid gap-2">
      <h2 id="let-go-h" className="text-sm font-medium text-muted-foreground">
        Let go
      </h2>
      <ul className="grid gap-1">
        {tasks.map((t) => (
          <li key={t.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-muted/50">
            <span className="min-w-0 flex-1 truncate text-muted-foreground">{t.title}</span>
            <Button variant="ghost" size="sm" disabled={pending} onClick={() => run(() => letGoTask(t.id, false), "Brought back")} aria-label={`Bring back “${t.title}”`}>
              <Undo2 />
              Bring back
            </Button>
          </li>
        ))}
      </ul>
    </section>
  )
}
