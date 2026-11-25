import type { ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowRight, BellRing, Check, CircleCheck, Coffee, Compass, Moon, PartyPopper, Play, Sparkles, Timer, Trophy } from "lucide-react"
import { QuoteRotator } from "@/components/quotes/quote-rotator"
import { StatTile } from "@/components/shared"
import { WhyThisWorks } from "@/components/science/why-this-works"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { HabitCheck } from "@/features/habits/components/habit-check"
import { TaskList } from "@/features/tasks/components/task-list"
import type { FeatureKey } from "@/content/features"
import { photoUrl } from "@/content/photos"
import type { Suggestion } from "@/lib/guide"
import { blockActualMinutes } from "@/lib/insights"
import { cn } from "@/lib/utils"
import { dayOfWeek, formatDuration, formatTime, minutesBetween, WEEKDAY_SHORT } from "@/lib/time"
import type { WidgetId } from "@/lib/widgets"
import type { NudgeStatus, QuietHabit } from "@/lib/nudges"
import { pathStatusLabel } from "@/lib/paths"
import { InboxWidget } from "@/features/captures/components/inbox-widget"
import { Top3Card } from "@/features/top3/components/top3-card"
import { TimerCard } from "@/features/timelog/components/timer-card"
import { CelebrateWhen } from "@/components/celebration"
import { StrengthMeter } from "@/features/habits/components/strength-meter"
import { CheckinCard } from "@/features/checkins/components/checkin-card"
import { AskBox } from "@/features/assistant/components/ask-box"
import { DayRibbon } from "./components/day-ribbon"
import { HabitTiles } from "./components/habit-tiles"
import { NowCard } from "./components/now-card"
import { NowNext } from "./components/now-next"
import { RoutineSuggestions } from "./components/routine-suggestions"
import { TodayTimeline } from "./components/today-timeline"
import type { TodayData } from "./data"

// One renderer per widget in src/lib/widgets.ts. Each gets the same data and
// returns a self-contained card. Server components unless they need the clock.

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

function LinkAction({ href, children }: { href: string; children: ReactNode }) {
  return (
    <CardAction>
      <Button variant="ghost" size="sm" nativeButton={false} render={<Link href={href} />}>
        {children}
        <ArrowRight />
      </Button>
    </CardAction>
  )
}

const TONE: Record<Suggestion["tone"], { icon: typeof Compass; label: string }> = {
  nudge: { icon: Compass, label: "Suggestion" },
  rest: { icon: Coffee, label: "Time to rest" },
  celebrate: { icon: PartyPopper, label: "Nice work" },
}

function GuideWidget({ suggestions }: TodayData) {
  const [top, ...others] = suggestions
  const more = others.filter((s) => s.id !== "on-track").slice(0, 2)
  const { icon: Icon, label } = TONE[top.tone]
  return (
    <section aria-label="Guide" className="glass-surface relative overflow-hidden rounded-xl bg-card p-5 ring-1 ring-foreground/10 md:p-6">
      <div aria-hidden className="pointer-events-none absolute -top-24 -right-16 size-64 rounded-full bg-primary/15 blur-3xl" />
      <div className="relative flex items-start gap-4">
        <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", top.tone === "celebrate" ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" : top.tone === "rest" ? "bg-sky-500/15 text-sky-600 dark:text-sky-400" : "bg-primary/15 text-primary")}>
          <Icon className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Guide · {label}</p>
          <h2 className="mt-1 font-heading text-lg leading-snug font-semibold md:text-xl">{top.title}</h2>
          <p className="mt-1.5 max-w-prose text-sm leading-relaxed text-muted-foreground">{top.body}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {top.action && (
              <Button size="sm" nativeButton={false} render={<Link href={top.action.href} />}>
                {top.action.label}
                <ArrowRight />
              </Button>
            )}
            <WhyThisWorks ids={top.science} />
          </div>
        </div>
      </div>
      {more.length > 0 && (
        <ul className="relative mt-4 grid gap-1 border-t border-border pt-3 sm:grid-cols-2 sm:gap-3">
          {more.map((s) => (
            <li key={s.id} className="flex min-w-0 items-center gap-2 text-sm">
              <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-primary/70" />
              {s.action ? (
                <Link href={s.action.href} className="min-w-0 truncate text-foreground/85 hover:text-primary">
                  {s.title}
                </Link>
              ) : (
                <span className="min-w-0 truncate text-foreground/85">{s.title}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function StatsWidget({ totals, blocks, focus, focusMinutes, habits, habitsMet, enabled }: TodayData) {
  const has = (k: FeatureKey) => enabled.includes(k)
  return (
    <section aria-label="Today at a glance" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatTile label="Planned" value={formatDuration(totals.planned)} hint={plural(blocks.length, "block")} />
      <StatTile label="Done so far" value={formatDuration(totals.tracked)} hint={totals.completionPct !== null ? `${totals.completionPct}% of past blocks` : "Mark blocks as you go"} />
      {has("focus") && <StatTile label="Focused" value={formatDuration(focusMinutes)} hint={plural(focus.length, "session")} />}
      {has("habits") && <StatTile label="Habits" value={habits.length ? `${habitsMet}/${habits.length}` : "–"} hint={habits.length ? "done today" : "none scheduled today"} />}
    </section>
  )
}

function NowWidget({ blocks, categories, tz, now, enabled, layout }: TodayData) {
  if (layout === "phone") {
    return <NowCard blocks={blocks} categories={categories} tz={tz} renderedAt={now} canFocus={enabled.includes("focus")} canPlan={enabled.includes("planner")} />
  }
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Now & next</CardTitle>
      </CardHeader>
      <CardContent>
        <NowNext blocks={blocks} categories={categories} tz={tz} renderedAt={now} canFocus={enabled.includes("focus")} canPlan={enabled.includes("planner")} />
      </CardContent>
    </Card>
  )
}

function FocusWidget({ focus, focusMinutes, tz }: TodayData) {
  const recent = focus.slice(-3).reverse()
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Focus</CardTitle>
        <CardDescription>{focus.length ? `${plural(focus.length, "session")} · ${formatDuration(focusMinutes)} today` : "One task, no interruptions."}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        {recent.length > 0 && (
          <ul className="grid gap-1.5">
            {recent.map((s) => (
              <li key={s.id} className="flex items-center gap-2 text-sm">
                <CircleCheck className={cn("size-4", s.completed ? "text-primary" : "text-muted-foreground")} />
                <span className="text-muted-foreground tabular-nums">
                  {formatTime(s.startedAt, tz)}–{formatTime(s.endedAt, tz)}
                </span>
                <span className="ml-auto tabular-nums">{formatDuration(minutesBetween(s.startedAt, s.endedAt))}</span>
              </li>
            ))}
          </ul>
        )}
        <Button className="justify-self-start" nativeButton={false} render={<Link href="/focus" />}>
          <Timer />
          Start a focus session
        </Button>
      </CardContent>
    </Card>
  )
}

function ScheduleWidget({ blocks, categories, open, tz, today, routines, enabled }: TodayData) {
  return (
    <Card id="schedule" className="h-full scroll-mt-24">
      <CardHeader>
        <CardTitle>Schedule</CardTitle>
        <CardDescription>Tick blocks off as the day goes. That is what fills your insights.</CardDescription>
        {enabled.includes("planner") && <LinkAction href="/planner">Planner</LinkAction>}
      </CardHeader>
      <CardContent className="grid gap-4">
        <RoutineSuggestions routines={routines} today={today} />
        <TodayTimeline blocks={blocks} categories={categories} tasks={open} tz={tz} today={today} />
      </CardContent>
    </Card>
  )
}

function TasksWidget({ focusTasks, categories, today, tz, open }: TodayData) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Focus on</CardTitle>
        <CardDescription>In progress, due today and overdue.</CardDescription>
        <LinkAction href="/tasks">All tasks</LinkAction>
      </CardHeader>
      <CardContent>
        <TaskList tasks={focusTasks} categories={categories} today={today} tz={tz} openTasks={open} quickAddDue={today} emptyText="Nothing due. Add a task above or pull one from your inbox." compact />
      </CardContent>
    </Card>
  )
}

function HabitsWidget({ habits, habitsMet, counts, today, layout }: TodayData) {
  if (layout === "phone") return <HabitTiles habits={habits} counts={Object.fromEntries(counts)} date={today} />
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Habits</CardTitle>
        {habits.length > 0 && <CardDescription>{habitsMet === habits.length ? "All done today." : `${habitsMet} of ${habits.length} done`}</CardDescription>}
        <LinkAction href="/habits">Manage</LinkAction>
      </CardHeader>
      <CardContent>
        <CelebrateWhen done={habits.length > 0 && habitsMet === habits.length} message="Every habit done today. Nicely kept." />
        {habits.length === 0 ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Sparkles className="size-4" />
            No habits scheduled today.
          </p>
        ) : (
          <ul className="grid gap-2">
            {habits.map((h) => (
              <li key={h.id} className="flex items-center gap-3">
                <span className="min-w-0 flex-1 truncate text-sm">{h.name}</span>
                <HabitCheck habit={h} date={today} count={counts.get(h.id) ?? 0} />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

function WinsWidget({ doneToday, blocks, habits, counts, focus, focusMinutes }: TodayData) {
  const wins: { key: string; text: string; detail?: string }[] = [
    ...doneToday.map((t) => ({ key: `t-${t.id}`, text: t.title, detail: "task" })),
    ...blocks
      .filter((b) => b.status === "done" || b.status === "partial")
      .map((b) => ({ key: `b-${b.id}`, text: b.title, detail: formatDuration(blockActualMinutes(b)) })),
    ...habits.filter((h) => (counts.get(h.id) ?? 0) >= h.targetPerDay).map((h) => ({ key: `h-${h.id}`, text: h.name, detail: "habit" })),
  ]
  const completed = focus.filter((f) => f.completed).length
  if (completed > 0) wins.push({ key: "focus", text: plural(completed, "focus session"), detail: formatDuration(focusMinutes) })
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Small wins
          {wins.length > 0 && <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs font-medium text-primary tabular-nums">{wins.length}</span>}
        </CardTitle>
        <CardDescription>Everything you finished today.</CardDescription>
      </CardHeader>
      <CardContent>
        {wins.length === 0 ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Trophy className="size-4" />
            Your first win of the day will show up here.
          </p>
        ) : (
          <ul className="grid gap-1.5">
            {wins.slice(0, 8).map((w) => (
              <li key={w.key} className="flex items-center gap-2 text-sm">
                <Check className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span className="min-w-0 flex-1 truncate">{w.text}</span>
                {w.detail && <span className="shrink-0 text-xs text-muted-foreground">{w.detail}</span>}
              </li>
            ))}
            {wins.length > 8 && <li className="text-xs text-muted-foreground">and {wins.length - 8} more</li>}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

function WeekWidget({ week, today }: TodayData) {
  if (!week) return null
  const max = Math.max(60, ...week.byDay.map((d) => Math.max(d.planned, d.tracked)))
  const pct = (n: number) => `${Math.round((n / max) * 100)}%`
  return (
    <Card>
      <CardHeader>
        <CardTitle>This week</CardTitle>
        <CardDescription>Tracked time against plan, day by day.</CardDescription>
        <LinkAction href="/insights">Insights</LinkAction>
      </CardHeader>
      <CardContent className="grid gap-6 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] md:items-end">
        <ul aria-label="Tracked time per day" className="grid h-36 grid-cols-7 items-end gap-2">
          {week.byDay.map((d) => {
            const isToday = d.date === today
            return (
              <li key={d.date} className="flex h-full flex-col items-center gap-1.5">
                <div className="relative w-full max-w-10 flex-1" title={`${formatDuration(d.tracked)} tracked of ${formatDuration(d.planned)} planned`}>
                  <span aria-hidden className="absolute inset-x-0 bottom-0 rounded-md bg-muted" style={{ height: pct(d.planned) }} />
                  <span aria-hidden className={cn("absolute inset-x-0 bottom-0 rounded-md", isToday ? "bg-primary" : "bg-primary/60")} style={{ height: pct(d.tracked) }} />
                </div>
                <span className={cn("text-[11px] tabular-nums", isToday ? "font-semibold text-foreground" : "text-muted-foreground")}>
                  {WEEKDAY_SHORT[dayOfWeek(d.date)]}
                  <span className="sr-only">: {formatDuration(d.tracked)} tracked of {formatDuration(d.planned)} planned</span>
                </span>
              </li>
            )
          })}
        </ul>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
          {[
            { label: "Tracked", value: formatDuration(week.totals.tracked) },
            { label: "Focused", value: formatDuration(week.totals.focus) },
            { label: "Tasks done", value: String(week.totals.tasksDone) },
            { label: "Habits", value: week.totals.habitRate === null ? "–" : `${Math.round(week.totals.habitRate * 100)}%` },
          ].map((s) => (
            <div key={s.label}>
              <dt className="text-xs text-muted-foreground">{s.label}</dt>
              <dd className="font-heading text-xl font-semibold tabular-nums">{s.value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  )
}

const UNSPLASH_UTM = "utm_source=timetracker&utm_medium=referral"

function MomentWidget({ photo, quotes }: TodayData) {
  if (!photo && !quotes) return null
  if (!photo) {
    return (
      <section aria-label="Quote" className="glass-surface rounded-xl bg-card p-5 ring-1 ring-foreground/10 md:p-6">
        <QuoteRotator deck={quotes!} variant="card" />
      </section>
    )
  }
  return (
    <section
      aria-label={quotes ? "Photo and quote" : "Photo"}
      className={cn("relative isolate flex flex-col justify-between gap-6 overflow-hidden rounded-xl p-4 ring-1 ring-foreground/10 md:p-5", quotes ? "min-h-56 md:min-h-60" : "min-h-40")}
      style={{ backgroundColor: photo.color }}
    >
      <Image src={photoUrl(photo, 1600)} alt={photo.alt} fill unoptimized priority sizes="(min-width: 1024px) 1100px, 100vw" className="-z-10 object-cover" />
      {/* Scrim: text stays readable even over bright skies (WCAG 1.4.3). */}
      <div aria-hidden className={cn("absolute inset-0 -z-10 bg-gradient-to-t", photo.tone === "light" ? "from-black/85 via-black/45 to-black/15" : "from-black/75 via-black/30 to-black/5")} />
      <p className="self-start rounded-md bg-black/65 px-2 py-1 text-xs text-white backdrop-blur-sm">
        Photo by{" "}
        <a href={`${photo.profile}?${UNSPLASH_UTM}`} target="_blank" rel="noreferrer" className="font-medium underline-offset-2 hover:underline">
          {photo.photographer}
        </a>{" "}
        on{" "}
        <a href={`https://unsplash.com/?${UNSPLASH_UTM}`} target="_blank" rel="noreferrer" className="underline-offset-2 hover:underline">
          Unsplash
        </a>
      </p>
      {quotes && <QuoteRotator deck={quotes} variant="hero" />}
    </section>
  )
}

function RibbonWidget({ blocks, categories, tz, today, settings, now }: TodayData) {
  return <DayRibbon blocks={blocks} categories={categories} tz={tz} today={today} dayStartHour={settings.dayStartHour} dayEndHour={settings.dayEndHour} renderedAt={now} />
}

function Top3Widget({ top3, top3CarryOver, open, today }: TodayData) {
  return <Top3Card date={today} picked={top3} open={open} carryOver={top3CarryOver} />
}

function InboxWidgetCard({ inbox, reminders, tz, now, enabled }: TodayData) {
  return <InboxWidget reminders={reminders} inbox={inbox.latest} inboxCount={inbox.count} tz={tz} renderedAt={now} showReminders={enabled.includes("reminders")} />
}

function TimelogWidget({ timelog, totals, categories, blocks, now }: TodayData) {
  const plannedNow = blocks.find((b) => b.status === "planned" && b.startsAt <= now && b.endsAt > now)
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Time log</CardTitle>
        <CardDescription>
          {formatDuration(totals.tracked)} tracked today
          {timelog.untracked > 0 ? ` · ${formatDuration(timelog.untracked)} not logged` : ""}
        </CardDescription>
        <LinkAction href="/log">Log</LinkAction>
      </CardHeader>
      <CardContent>
        <TimerCard
          compact
          running={timelog.running}
          recent={timelog.recent}
          categories={categories}
          planned={plannedNow ? { title: plannedNow.title, categoryId: plannedNow.categoryId, taskId: plannedNow.taskId } : null}
        />
      </CardContent>
    </Card>
  )
}

function HabitStrengthWidget({ strengths }: TodayData) {
  const shown = strengths.slice(0, 5)
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Habit strength</CardTitle>
        <CardDescription>How automatic each habit is becoming, from your check-ins.</CardDescription>
        <LinkAction href="/habits">Habits</LinkAction>
      </CardHeader>
      <CardContent className="grid gap-3">
        {shown.length === 0 ? (
          <p className="text-sm text-muted-foreground">Add a habit and check it off; its strength grows with each day you do it.</p>
        ) : (
          shown.map(({ habit, strength }) => <StrengthMeter key={habit.id} name={habit.name} strength={strength} color={habit.color} compact />)
        )}
        <WhyThisWorks ids={["lally-2010-habit-formation"]} label="Why 66 days?" />
      </CardContent>
    </Card>
  )
}

const PART_LABEL = { morning: "This morning", afternoon: "This afternoon", evening: "This evening" } as const

function RoutineWidget({ routineNow }: TodayData) {
  if (!routineNow) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle>Routine now</CardTitle>
          <CardDescription>Nothing left to play today. Routines show up here at their time.</CardDescription>
          <LinkAction href="/routines">Routines</LinkAction>
        </CardHeader>
      </Card>
    )
  }
  const { routine, part, later } = routineNow
  const minutes = routine.items.reduce((s, i) => s + i.durationMin, 0)
  return (
    <Card className="h-full">
      <CardHeader>
        <CardDescription>{later ? `Later · ${routine.defaultStart.slice(0, 5)}` : PART_LABEL[part]}</CardDescription>
        <CardTitle>{routine.name}</CardTitle>
        <LinkAction href="/routines">Routines</LinkAction>
      </CardHeader>
      <CardContent className="grid gap-3">
        <p className="text-sm text-muted-foreground">
          {plural(routine.items.length, "step")} · {formatDuration(minutes)}: {routine.items.slice(0, 3).map((i) => i.title).join(", ")}
          {routine.items.length > 3 ? "…" : ""}
        </p>
        <Button className="justify-self-start" nativeButton={false} render={<Link href={`/routines/${routine.id}/play?from=/today`} />}>
          <Play className="fill-current" />
          Play
        </Button>
      </CardContent>
    </Card>
  )
}

function EveningWidget({ shutdown, goodThings, tz, enabled }: TodayData) {
  const gratitude = enabled.includes("gratitude")
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Close the day</CardTitle>
        <CardDescription>
          {shutdown
            ? `Closed at ${formatTime(new Date(shutdown.closedAt), tz)}. Rest well.`
            : `Two minutes: sort what's open and pick tomorrow's Top 3${gratitude ? ", then three good things" : ""}.`}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        {goodThings && goodThings.items.length > 0 && (
          <ul className="grid gap-1 text-sm">
            {goodThings.items.map((item, i) => (
              <li key={i} className="flex items-start gap-2">
                <Sparkles className="mt-0.5 size-3.5 shrink-0 text-primary" />
                {item}
              </li>
            ))}
          </ul>
        )}
        <Button variant={shutdown ? "outline" : "default"} className="justify-self-start" nativeButton={false} render={<Link href="/evening" />}>
          <Moon />
          {shutdown ? "Look again" : "Close the day"}
        </Button>
      </CardContent>
    </Card>
  )
}

function CheckinWidget({ lastCheckin, tz, enabled }: TodayData) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>How are you right now?</CardTitle>
        <WhyThisWorks ids={["lieberman-2007-affect-labeling"]} label="Why words" />
      </CardHeader>
      <CardContent>
        <CheckinCard latest={lastCheckin} tz={tz} breaksOn={enabled.includes("rest-breaks")} />
      </CardContent>
    </Card>
  )
}

const NUDGE_STATUS: Record<NudgeStatus, string | null> = { sent: "Sent", held: "Held back", failed: "Didn't arrive", missed: "Missed", coming: null }

function quietLine(quiet: QuietHabit[]): string {
  const strong = quiet.filter((q) => q.why === "strong").map((q) => q.name)
  const routine = quiet.filter((q) => q.why === "routine").map((q) => q.name)
  return [strong.length ? `Stepped back as they grew stronger: ${strong.join(", ")}.` : null, routine.length ? `Covered by a routine: ${routine.join(", ")}.` : null]
    .filter(Boolean)
    .join(" ")
}

function NudgesWidget({ nudges, tz }: TodayData) {
  if (!nudges) return null
  const { items, quiet, used, budget, devices, configured } = nudges
  // The last couple that already happened, then what's coming.
  const past = items.filter((i) => i.status !== "coming").slice(-2)
  const shown = [...past, ...items.filter((i) => i.status === "coming")].slice(0, 5)
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Nudges today</CardTitle>
        <CardDescription>{devices ? `${used} of ${budget} used · on ${devices} ${devices === 1 ? "device" : "devices"}` : "What would reach you, once a device is on."}</CardDescription>
        <LinkAction href="/settings?tab=notifications">Settings</LinkAction>
      </CardHeader>
      <CardContent className="grid gap-3">
        {shown.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing left to nudge you about today.</p>
        ) : (
          <ul className="grid gap-1.5" aria-label="Today's nudges">
            {shown.map(({ nudge, status }) => (
              <li key={nudge.key} className={cn("flex items-center gap-3 text-sm", status !== "coming" && "text-muted-foreground")}>
                <span className="w-11 shrink-0 text-muted-foreground tabular-nums">{formatTime(nudge.at, tz)}</span>
                <span className="min-w-0 flex-1 truncate">{nudge.title}</span>
                {NUDGE_STATUS[status] && <span className="shrink-0 text-xs">{NUDGE_STATUS[status]}</span>}
              </li>
            ))}
          </ul>
        )}
        {quiet.length > 0 && <p className="text-xs text-muted-foreground">{quietLine(quiet)}</p>}
        {devices === 0 && configured && (
          <Button variant="outline" size="sm" className="justify-self-start" nativeButton={false} render={<Link href="/settings?tab=notifications" />}>
            <BellRing />
            Turn on for this device
          </Button>
        )}
        <WhyThisWorks ids={["stawarz-2015-habit-apps", "fitz-2019-batching"]} label="Why so few" />
      </CardContent>
    </Card>
  )
}

function PathWidget({ paths }: TodayData) {
  if (!paths) return null
  const going = paths.filter((v) => v.progress && v.progress.status !== "done").slice(0, 2)
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>{going.length > 1 ? "Your paths" : "Your path"}</CardTitle>
        <CardDescription>One small habit at a time, at your own pace.</CardDescription>
        <LinkAction href="/paths">Paths</LinkAction>
      </CardHeader>
      <CardContent className="grid gap-3">
        {going.length === 0 ? (
          <p className="text-sm text-muted-foreground">A calm morning, deep work, winding down: short guided programs to pick up when you&apos;re ready.</p>
        ) : (
          going.map((v) => (
            <Link key={v.path.id} href={`/paths/${v.path.id}`} className="-mx-2 grid gap-1.5 rounded-lg px-2 py-1.5 hover:bg-muted/50">
              <span className="text-xs text-muted-foreground">
                {v.path.title} · {pathStatusLabel(v)}
              </span>
              <span className="text-sm font-medium">{v.current?.title}</span>
              {v.current && v.progress?.status === "active" && (
                <>
                  <span aria-hidden className="flex gap-1">
                    {Array.from({ length: v.current.goal }, (_, i) => (
                      <span key={i} className={cn("h-1.5 flex-1 rounded-full", i < v.days ? "bg-primary" : "bg-muted")} />
                    ))}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {v.met ? "Goal met: the next step is open" : `${v.current.habit.name}: ${v.days} of ${v.current.goal} days this week`}
                  </span>
                </>
              )}
            </Link>
          ))
        )}
      </CardContent>
    </Card>
  )
}

function AskWidget() {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Ask the assistant</CardTitle>
        <CardDescription>About your day, or what to change. Every change waits for your OK.</CardDescription>
        <LinkAction href="/assistant">Open</LinkAction>
      </CardHeader>
      <CardContent>
        <AskBox />
      </CardContent>
    </Card>
  )
}

export const WIDGET_RENDERERS: Record<WidgetId, (data: TodayData) => ReactNode> = {
  moment: MomentWidget,
  ribbon: RibbonWidget,
  inbox: InboxWidgetCard,
  top3: Top3Widget,
  guide: GuideWidget,
  stats: StatsWidget,
  now: NowWidget,
  routine: RoutineWidget,
  checkin: CheckinWidget,
  nudges: NudgesWidget,
  path: PathWidget,
  ask: AskWidget,
  focus: FocusWidget,
  timelog: TimelogWidget,
  schedule: ScheduleWidget,
  tasks: TasksWidget,
  habits: HabitsWidget,
  "habit-strength": HabitStrengthWidget,
  evening: EveningWidget,
  wins: WinsWidget,
  week: WeekWidget,
}
