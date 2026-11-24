import type { Metadata } from "next"
import Image from "next/image"
import { photoForMoment, photoUrl } from "@/content/photos"
import { getLayout } from "@/features/settings/appearance"
import { categoryMap, CategoryDot, PageHeader } from "@/components/shared"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { FocusTimerLoader } from "@/features/focus/components/focus-timer-loader"
import { listFocusSessions } from "@/features/focus/queries"
import { getEnabledFeatures, getSettings, listCategories, requireFeature } from "@/features/settings/queries"
import { DeepWorkMeter } from "@/features/focus/components/deep-work-meter"
import { listOpenTasks } from "@/features/tasks/queries"
import { formatDuration, formatTime, minutesBetween, minutesOfDay, rangeBounds, today } from "@/lib/time"
import { PageQuote } from "@/components/quotes/page-quote"
import { WhyThisWorks } from "@/components/science/why-this-works"

export const metadata: Metadata = { title: "Focus" }

export default async function FocusPage() {
  await requireFeature("focus")
  const settings = await getSettings()
  const tz = settings.timezone
  const day = today(tz)
  const { start, end } = rangeBounds(day, day, tz)
  const [tasks, categories, sessions, enabled] = await Promise.all([listOpenTasks(), listCategories(), listFocusSessions(start, end), getEnabledFeatures()])
  const breaksOn = enabled.includes("rest-breaks")
  const deepOn = enabled.includes("deep-work")
  const cats = categoryMap(categories)
  const taskTitles = new Map(tasks.map((t) => [t.id, t.title]))
  const focusSessions = sessions.filter((s) => s.kind === "focus")
  const totalMinutes = focusSessions.reduce((sum, s) => sum + minutesBetween(s.startedAt, s.endedAt), 0)
  const durations = { focus: settings.focusMinutes, short: settings.shortBreak, long: settings.longBreak }

  // The phone gets a full-screen timer over today's nature photo: one thing on screen, nothing else.
  if ((await getLayout()) === "phone") {
    const photo = enabled.includes("photos") ? photoForMoment(day, minutesOfDay(new Date(), tz)) : null
    return (
      <>
        <section aria-labelledby="focus-h" className="relative isolate -mx-4 -mt-4 flex min-h-[78dvh] flex-col justify-center gap-4 overflow-hidden px-4 py-6">
          {photo && (
            <>
              <Image src={photoUrl(photo, 1200)} alt={photo.alt} fill priority unoptimized sizes="100vw" className="-z-10 object-cover" style={{ backgroundColor: photo.color }} />
              <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-black/40 via-black/20 to-black/55" />
            </>
          )}
          <h1 id="focus-h" className={photo ? "text-center font-heading text-2xl font-semibold text-white drop-shadow" : "text-center font-heading text-2xl font-semibold"}>
            Focus
          </h1>
          <div className="glass-surface mx-auto w-full max-w-md rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
            <FocusTimerLoader durations={durations} tasks={tasks} categories={categories} breaksOn={breaksOn} />
          </div>
          <p className={photo ? "text-center text-xs text-white/85 drop-shadow" : "text-center text-xs text-muted-foreground"}>
            {focusSessions.length} {focusSessions.length === 1 ? "session" : "sessions"} · {formatDuration(totalMinutes)} focused today
            {photo && (
              <>
                {" · "}
                <a href={`${photo.profile}?utm_source=timetracker&utm_medium=referral`} target="_blank" rel="noreferrer" className="underline-offset-2 hover:underline">
                  Photo: {photo.photographer} / Unsplash
                </a>
              </>
            )}
          </p>
        </section>
        {deepOn && (
          <div className="mt-4">
            <DeepWorkMeter minutes={totalMinutes} />
          </div>
        )}
        <PageQuote context="focus" />
      </>
    )
  }

  return (
    <>
      <PageHeader title="Focus" description="Pomodoro sessions. Finished sessions count towards your tracked time." actions={<WhyThisWorks ids={["rubinstein-2001-switch-costs", "leroy-2009-attention-residue", "albulescu-2022-micro-breaks", "myth-pomodoro-25"]} />} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card>
          <CardContent className="py-4">
            <FocusTimerLoader durations={durations} tasks={tasks} categories={categories} breaksOn={breaksOn} />
          </CardContent>
        </Card>
        <div className="grid content-start gap-6">
        {deepOn && <DeepWorkMeter minutes={totalMinutes} />}
        <Card>
          <CardHeader>
            <CardTitle>Today</CardTitle>
            <CardDescription>
              {focusSessions.length} {focusSessions.length === 1 ? "session" : "sessions"} · {formatDuration(totalMinutes)} focused
            </CardDescription>
          </CardHeader>
          <CardContent>
            {focusSessions.length === 0 ? (
              <p className="text-sm text-muted-foreground">No focus sessions yet today.</p>
            ) : (
              <ul className="grid gap-2">
                {focusSessions.map((s) => {
                  const cat = cats.get(s.categoryId ?? "")
                  return (
                    <li key={s.id} className="flex items-center gap-3 text-sm">
                      <span className="w-24 shrink-0 text-xs text-muted-foreground tabular-nums">
                        {formatTime(s.startedAt, tz)}–{formatTime(s.endedAt, tz)}
                      </span>
                      <CategoryDot color={cat?.color ?? "#94a3b8"} />
                      <span className="min-w-0 flex-1 truncate">{(s.taskId && taskTitles.get(s.taskId)) || cat?.name || "Focus"}</span>
                      <span className="text-xs tabular-nums">
                        {formatDuration(minutesBetween(s.startedAt, s.endedAt))}
                        {!s.completed && <span className="text-muted-foreground"> · early</span>}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </CardContent>
        </Card>
        </div>
      </div>
      <PageQuote context="focus" />
    </>
  )
}
