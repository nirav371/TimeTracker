import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, Check } from "lucide-react"
import { PageHeader } from "@/components/shared"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { findPath } from "@/content/paths"
import { PathActions } from "@/features/paths/components/path-actions"
import { PathStepBody } from "@/features/paths/components/path-step"
import { loadPathViews } from "@/features/paths/queries"
import { getLayout } from "@/features/settings/appearance"
import { getEnabledFeatures, getSettings, requireFeature } from "@/features/settings/queries"
import { pathStatusLabel } from "@/lib/paths"
import { today as todayIn } from "@/lib/time"
import { cn } from "@/lib/utils"

export async function generateMetadata({ params }: PageProps<"/paths/[id]">): Promise<Metadata> {
  const path = findPath((await params).id)
  return { title: path?.title ?? "Path" }
}

export default async function PathPage({ params }: PageProps<"/paths/[id]">) {
  await requireFeature("paths")
  const path = findPath((await params).id)
  if (!path) notFound()
  const [settings, enabled, layout] = await Promise.all([getSettings(), getEnabledFeatures(), getLayout()])
  if (!enabled.includes("habits")) notFound()
  const view = (await loadPathViews(todayIn(settings.timezone))).find((v) => v.path.id === path.id)!
  const { progress, current, days, met, habitMissing } = view
  const status = progress?.status ?? "none"
  const at = status === "done" ? path.steps.length : (progress?.step ?? 0)
  const shown = current ?? (status === "none" ? path.steps[0] : null)
  const captureOn = enabled.includes("capture")
  const desktop = layout === "desktop"

  const steps = (
    <ol className="grid gap-1" aria-label="Steps">
      {path.steps.map((s, i) => {
        const state = i < at ? "done" : i === at && status !== "none" && status !== "done" ? "now" : "ahead"
        return (
          <li key={s.id} aria-current={state === "now" ? "step" : undefined} className={cn("flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm", state === "now" && "bg-primary/10 font-medium")}>
            <span
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-full text-xs tabular-nums",
                state === "done" ? "bg-primary text-primary-foreground" : state === "now" ? "ring-2 ring-primary" : "bg-muted text-muted-foreground",
              )}
            >
              {state === "done" ? <Check className="size-3.5" aria-label="Done" /> : i + 1}
            </span>
            <span className={cn(state === "ahead" && "text-muted-foreground")}>{s.title}</span>
          </li>
        )
      })}
    </ol>
  )

  // Lessons of steps already behind you, to read again.
  const behind = path.steps.slice(0, at)
  const past = behind.length > 0 && (
    <div className="grid gap-2">
      <h2 className="text-sm font-medium text-muted-foreground">Earlier steps</h2>
      {behind.map((s, i) => (
        <details key={s.id} className="group rounded-lg bg-muted/40 px-3 py-2 text-sm">
          <summary className="cursor-pointer py-1 font-medium">
            {i + 1}. {s.title}
          </summary>
          <p className="mt-2 leading-relaxed text-muted-foreground">{s.lesson}</p>
        </details>
      ))}
    </div>
  )

  const main = (
    <Card>
      <CardHeader>
        <CardDescription>
          {status === "none" ? `Step 1 of ${path.steps.length}` : status === "done" ? "Finished" : `${pathStatusLabel(view)}`}
        </CardDescription>
        <CardTitle className="text-xl">{shown ? shown.title : "You walked the whole path"}</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-6">
        {shown ? (
          <PathStepBody step={shown} days={days} showGoal={status === "active" || status === "paused"} captureOn={captureOn} habitMissing={habitMissing} />
        ) : (
          <p className="max-w-prose text-[15px] leading-relaxed">
            The habits it added are yours now and carry on in Habits. Read back over the steps below whenever you like, or start the path again.
          </p>
        )}
        {status === "paused" && <p className="text-sm text-muted-foreground">Paused. Your place is kept, and your habits carry on as usual.</p>}
        <PathActions pathId={path.id} status={status} met={met} last={at === path.steps.length - 1} stepNumber={at + 1} />
      </CardContent>
    </Card>
  )

  return (
    <>
      <Button variant="ghost" size="sm" className={cn("-ml-2 mb-2", !desktop && "h-11")} nativeButton={false} render={<Link href="/paths" />}>
        <ArrowLeft />
        Paths
      </Button>
      <PageHeader title={path.title} description={path.summary} />
      {desktop ? (
        <div className="grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
          <aside className="grid content-start gap-6">{steps}</aside>
          <div className="grid content-start gap-6">
            {main}
            {past}
          </div>
        </div>
      ) : (
        <div className="grid gap-6">
          {main}
          {steps}
          {past}
        </div>
      )}
    </>
  )
}
