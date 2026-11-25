"use client"

import { useState } from "react"
import { ArrowRight, FastForward, LogOut, Pause, Play } from "lucide-react"
import { CelebrateWhen } from "@/components/celebration"
import { useLayout } from "@/components/layout/layout-context"
import { Button } from "@/components/ui/button"
import { useAction } from "@/hooks/use-action"
import { cn } from "@/lib/utils"
import { leavePath, nextStep, pausePath, startPath } from "../actions"

type Props = {
  pathId: string
  status: "none" | "active" | "paused" | "done"
  /** This week's goal is met: the next step is open. */
  met: boolean
  /** On the last step: "next" finishes the path. */
  last: boolean
  /** 1-based number of the current step. */
  stepNumber: number
}

/** Start, move on (or skip ahead), pause and leave: you set the pace. */
export function PathActions({ pathId, status, met, last, stepNumber }: Props) {
  const phone = useLayout() === "phone"
  const { pending, run } = useAction()
  const [leaving, setLeaving] = useState(false)
  const [finished, setFinished] = useState(false)
  const size = cn(phone && "h-11")

  async function advance(skip: boolean) {
    const ok = await run(() => nextStep(pathId, skip), last ? undefined : skip ? `Skipped ahead to step ${stepNumber + 1}` : `Step ${stepNumber + 1} is open`)
    if (ok && last) setFinished(true)
  }

  return (
    <div className="grid gap-3">
      <CelebrateWhen done={finished} message="Path finished. The habits it added are yours now." />
      {status === "none" || status === "done" ? (
        <Button
          className={cn("justify-self-start", size)}
          disabled={pending}
          onClick={() => run(() => startPath(pathId), status === "done" ? "Started again" : "Path started. Its first habit is on your Habits page.")}
        >
          <Play />
          {status === "done" ? "Start again" : "Start this path"}
        </Button>
      ) : (
        <div className="flex flex-wrap gap-2">
          {status === "paused" ? (
            <Button className={size} disabled={pending} onClick={() => run(() => pausePath(pathId, false), "Picked up where you left off")}>
              <Play />
              Resume
            </Button>
          ) : (
            <>
              <Button className={size} disabled={!met || pending} onClick={() => advance(false)}>
                <ArrowRight />
                {last ? "Finish the path" : "Next step"}
              </Button>
              {!met && (
                <Button variant="outline" className={size} disabled={pending} onClick={() => advance(true)}>
                  <FastForward />
                  {last ? "Finish anyway" : "Skip ahead"}
                </Button>
              )}
              <Button variant="ghost" className={size} disabled={pending} onClick={() => run(() => pausePath(pathId, true), "Paused. Your place is kept.")}>
                <Pause />
                Pause
              </Button>
            </>
          )}
          {!leaving && (
            <Button variant="ghost" className={cn("text-muted-foreground", size)} disabled={pending} onClick={() => setLeaving(true)}>
              <LogOut />
              Leave path
            </Button>
          )}
        </div>
      )}
      {leaving && (
        <div role="group" aria-label="Leave this path?" className="flex flex-wrap items-center gap-2 rounded-lg bg-muted/60 p-3 text-sm">
          <span className="mr-1">Leave this path? The habits it added stay.</span>
          <Button variant="destructive" size="sm" className={size} disabled={pending} onClick={() => run(() => leavePath(pathId), "You left the path. Its habits stay.")}>
            Leave
          </Button>
          <Button variant="ghost" size="sm" className={size} onClick={() => setLeaving(false)}>
            Keep going
          </Button>
        </div>
      )}
    </div>
  )
}
