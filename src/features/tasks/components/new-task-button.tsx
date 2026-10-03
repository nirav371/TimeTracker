"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { Category } from "@/lib/types"
import { TaskDialog, type TaskDialogState } from "./task-dialog"

export function NewTaskButton({ categories, dueDate }: { categories: Category[]; dueDate?: string }) {
  const [state, setState] = useState<TaskDialogState>(null)
  return (
    <>
      <Button onClick={() => setState({ dueDate })}>
        <Plus />
        New task
      </Button>
      <TaskDialog state={state} onClose={() => setState(null)} categories={categories} />
    </>
  )
}
