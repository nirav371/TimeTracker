import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { PageHeader } from "@/components/shared"
import { WhyThisWorks } from "@/components/science/why-this-works"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { getLayout } from "@/features/settings/appearance"
import { loadPathViews } from "@/features/paths/queries"
import { getEnabledFeatures, getSettings, requireFeature } from "@/features/settings/queries"
import { pathStatusLabel, type PathView } from "@/lib/paths"
import { today as todayIn } from "@/lib/time"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Paths" }

/** One dot per step: done, now, or still ahead. */
function StepDots({ view }: { view: PathView }) {
  const { path, progress } = view
  const done = progress?.status === "done" ? path.steps.length : (progress?.step ?? 0)
  return (
    <div aria-hidden className="flex gap-1">
      {path.steps.map((s, i) => (
        <span
          key={s.id}
          className={cn("h-1.5 flex-1 rounded-full", i < done ? "bg-primary" : progress && progress.status !== "done" && i === done ? "bg-primary/45" : "bg-muted")}
        />
      ))}
    </div>
  )
}

export default async function PathsPage() {
  await requireFeature("paths")
  const [settings, enabled, layout] = await Promise.all([getSettings(), getEnabledFeatures(), getLayout()])
  const habitsOn = enabled.includes("habits")
  const views = habitsOn ? await loadPathViews(todayIn(settings.timezone)) : []
  const phone = layout === "phone"

  return (
    <>
      <PageHeader
        title="Paths"
        description="Short guided programs: one small habit at a time, at your own pace. Follow one, or two at once."
        actions={<WhyThisWorks ids={["gardner-2012-making-health-habitual", "lally-2010-habit-formation", "gollwitzer-1999-implementation-intentions"]} />}
      />
      {!habitsOn ? (
        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle>Paths need Habits</CardTitle>
            <CardDescription>Each step adds a small habit. Turn on Habits in Settings › Features to start a path.</CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <ul className={cn("grid gap-4", !phone && "md:grid-cols-2 xl:grid-cols-3")}>
          {views.map((view) => {
            const { path, progress, current, met } = view
            return (
              <li key={path.id}>
                <Card className="h-full">
                  <CardHeader>
                    <CardDescription>{pathStatusLabel(view)}</CardDescription>
                    <CardTitle className="text-lg">{path.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="grid h-full content-between gap-4">
                    <div className="grid gap-3">
                      <p className="text-sm text-muted-foreground">{path.summary}</p>
                      <StepDots view={view} />
                      {current && (
                        <p className="text-sm">
                          <span className="text-muted-foreground">Now: </span>
                          {current.title}
                          {met && progress?.status === "active" && <span className="text-primary"> · next step open</span>}
                        </p>
                      )}
                    </div>
                    <Button
                      variant={progress && progress.status !== "done" ? "default" : "outline"}
                      className={cn("justify-self-start", phone && "h-11")}
                      nativeButton={false}
                      render={<Link href={`/paths/${path.id}`} />}
                    >
                      {!progress ? "Have a look" : progress.status === "done" ? "Look back" : "Continue"}
                      <ArrowRight />
                    </Button>
                  </CardContent>
                </Card>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
