import { formatDuration, minutesBetween, minutesOfDay } from "./time"
import { FRESH_START_LABEL, type FreshStart } from "./reflection"

// The Guide: plain rules that read today's data and suggest what to do next.
// Each suggestion cites the research it rests on (src/content/science.ts) and
// is worded kindly: suggestions, never scolding. Pure and unit-tested; the
// assistant (Subplan 11) can build on the same signals.
//
// Add a rule: push a Suggestion from `guide()` with a priority, then add a test.

export type Suggestion = {
  id: string
  tone: "nudge" | "rest" | "celebrate"
  title: string
  body: string
  action?: { label: string; href: string }
  /** Science entry ids shown under "Why". */
  science: string[]
  /** Higher shows first. */
  priority: number
}

export type GuideInput = {
  now: Date
  tz: string
  dayEndHour: number
  enabled: readonly string[]
  blocks: { title: string; startsAt: Date; endsAt: Date; status: "planned" | "done" | "partial" | "skipped" }[]
  /** Open (not done) tasks. */
  tasks: { title: string; dueDate: string | null; status: "todo" | "doing" | "done" }[]
  today: string
  habits: {
    name: string
    scheduledToday: boolean
    doneToday: boolean
    missedYesterday: boolean
    /** The smallest version, if set ("2 minutes"). */
    tinyVersion?: string | null
    /** Habit strength, 0 to 1 (while Habit strength is on). */
    strength?: number
  }[]
  focusMinutesToday: number
  hasDailyReview: boolean
  /** Items waiting in the capture inbox, and how many days the oldest has waited. */
  inbox?: { count: number; oldestDays: number | null }
  /** Reminders whose time has come and that aren't done. */
  remindersDue?: number
  /** Today's Top 3: how many picked, how many done. */
  top3?: { picked: number; done: number }
  /** Important tasks not due yet and with no time planned (the matrix's "Schedule" quadrant). */
  importantUnscheduled?: number
  /** The time-log timer, while one runs: what, and for how many minutes. */
  timer?: { title: string; minutes: number } | null
  /** Untracked minutes in today's gaps so far (time log). */
  untrackedMinutes?: number
  /** Today's evening shutdown is done. */
  shutdownDone?: boolean
  /** Today starts a new week, month or year (fresh-start prompts). */
  freshStart?: FreshStart | null
}

/** Habit strength at which a tiny habit is offered to grow. */
const GROW_AT = 0.6
/** A timer running this long was probably forgotten. */
const LONG_TIMER_MINUTES = 4 * 60
/** Enough untracked time to be worth filling in. */
const GAP_NUDGE_MINUTES = 60

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

export function guide(input: GuideInput): Suggestion[] {
  const { now, tz, enabled } = input
  const has = (key: string) => enabled.includes(key)
  const minute = minutesOfDay(now, tz)
  const out: Suggestion[] = []

  // Blocks already over but never marked.
  const unmarked = input.blocks.filter((b) => b.status === "planned" && b.endsAt <= now)
  if (unmarked.length > 0) {
    out.push({
      id: "unmarked-blocks",
      tone: "nudge",
      title: `${plural(unmarked.length, "block")} from earlier ${unmarked.length === 1 ? "isn't" : "aren't"} marked yet`,
      body: "Ticking off what really happened keeps your insights honest, and seeing progress keeps you going.",
      action: { label: "Mark them", href: "/today#schedule" },
      science: ["harkin-2016-progress-monitoring"],
      priority: 80,
    })
  }

  // More planned than the day has left. Only while the day is still running:
  // past your day-end hour there is nothing left to re-plan.
  const left = input.dayEndHour * 60 - minute
  const remaining = input.blocks
    .filter((b) => b.status === "planned" && b.endsAt > now)
    .reduce((sum, b) => sum + minutesBetween(b.startsAt > now ? b.startsAt : now, b.endsAt), 0)
  if (left > 0 && remaining - left >= 15) {
    out.push({
      id: "overcommitted",
      tone: "nudge",
      title: `Your plan is ${formatDuration(remaining - left)} longer than the time left today`,
      body: "Plans usually run long. That's the planning fallacy, not you. Moving one block to tomorrow now beats rushing later.",
      action: has("planner") ? { label: "Open planner", href: "/planner" } : undefined,
      science: ["buehler-1994-planning-fallacy"],
      priority: 90,
    })
  }

  // Nothing planned in the first half of the day.
  if (input.blocks.length === 0 && minute < 14 * 60) {
    out.push({
      id: "plan-the-day",
      tone: "nudge",
      title: "Nothing planned yet",
      body: "Give your most important task a time and a place. A plan for when and where makes following through much more likely.",
      action: has("planner") ? { label: "Plan my day", href: "/planner" } : undefined,
      science: ["gollwitzer-sheeran-2006-ii-meta"],
      priority: 60,
    })
  }

  // Overdue tasks.
  const overdue = input.tasks.filter((t) => t.dueDate !== null && t.dueDate < input.today)
  if (overdue.length > 0) {
    out.push({
      id: "overdue",
      tone: "nudge",
      title: `${plural(overdue.length, "task")} ${overdue.length === 1 ? "is" : "are"} overdue`,
      body: "Pick one and give it a time, or let it go. Deleting something is a decision, not a failure.",
      action: { label: "Review tasks", href: "/tasks?view=today" },
      science: ["steel-2007-procrastination-meta", "wohl-2010-self-forgiveness"],
      priority: 70,
    })
  }

  if (has("habits")) {
    // Never miss twice.
    const slipping = input.habits.find((h) => h.scheduledToday && !h.doneToday && h.missedYesterday)
    if (slipping) {
      out.push({
        id: "never-miss-twice",
        tone: "nudge",
        title: `${slipping.name} slipped yesterday. Today keeps it going`,
        body: slipping.tinyVersion
          ? `One missed day doesn't undo a habit. Today, even just “${slipping.tinyVersion}” keeps it going.`
          : "One missed day doesn't undo a habit. Doing it today, even a small version, is what counts.",
        action: { label: "Habits", href: "/habits" },
        science: ["lally-2010-habit-formation", "breines-chen-2012-self-compassion"],
        priority: 75,
      })
    }
    // Evening, habits still open.
    const open = input.habits.filter((h) => h.scheduledToday && !h.doneToday)
    if (!slipping && open.length > 0 && minute >= 18 * 60) {
      out.push({
        id: "habits-left",
        tone: "nudge",
        title: `${plural(open.length, "habit")} left for today`,
        body: "Small and done beats big and skipped. A two-minute version still counts toward the habit.",
        science: ["lally-2010-habit-formation"],
        priority: 50,
      })
    }
  }

  // Enough deep work for one day.
  if (has("focus") && input.focusMinutesToday >= 240) {
    out.push({
      id: "deep-work-ceiling",
      tone: "rest",
      title: `You've focused for ${formatDuration(input.focusMinutesToday)} today`,
      body: "About four hours of deep work is a common daily ceiling. Rest now is part of the work: it's how energy comes back.",
      science: ["ericsson-1993-deliberate-practice", "albulescu-2022-micro-breaks"],
      priority: 85,
    })
  }

  // Evening review.
  // With the evening shutdown on, it replaces the plain evening review.
  if (has("shutdown") && !input.shutdownDone && minute >= Math.min(19 * 60, (input.dayEndHour - 3) * 60)) {
    out.push({
      id: "close-the-day",
      tone: "nudge",
      title: "Close the day",
      body: `Two minutes: sort what's still open and pick tomorrow's Top 3${has("gratitude") ? ", then three good things" : ""}. Then let today rest.`,
      action: { label: "Close the day", href: "/evening" },
      science: ["masicampo-baumeister-2011-plan-making", "wendsche-2017-detachment-meta"],
      priority: 56,
    })
  } else if (!has("shutdown") && has("review") && !input.hasDailyReview && minute >= 19 * 60) {
    out.push({
      id: "evening-review",
      tone: "nudge",
      title: "Two minutes to close the day",
      body: "Note what went well and what you'd change. A short reflection helps you feel in control of your time.",
      action: { label: "Review today", href: "/review?period=day" },
      science: ["macan-1994-process-model", "di-stefano-reflection"],
      priority: 55,
    })
  }

  // Reminders you asked for, now due.
  const due = input.remindersDue ?? 0
  if (has("reminders") && due > 0) {
    out.push({
      id: "reminders-due",
      tone: "nudge",
      title: `${plural(due, "reminder")} ${due === 1 ? "is" : "are"} due`,
      body: "You asked to be reminded. Deal with it now, or snooze it to a time that suits you better.",
      action: { label: "See reminders", href: "/inbox?tab=reminders" },
      science: ["einstein-mcdaniel-1990-prospective-memory"],
      priority: 88,
    })
  }

  // Top 3: pick in the morning, celebrate when done.
  const top3 = input.top3
  if (has("top3") && top3) {
    if (top3.picked === 0 && minute < 13 * 60) {
      out.push({
        id: "pick-top3",
        tone: "nudge",
        title: "Pick your Top 3 for today",
        body: "Three things that would make today a good day. A short, specific list is easier to finish than a long one.",
        action: { label: "Pick them", href: "/today#top3" },
        science: ["cowan-2001-magical-number-4", "locke-latham-2002-goal-setting"],
        priority: 62,
      })
    } else if (top3.picked > 0 && top3.done === top3.picked) {
      out.push({
        id: "top3-done",
        tone: "celebrate",
        title: top3.picked === 3 ? "Top 3 done" : "Your priorities are done",
        body: "That's a good day already. Anything else is a bonus.",
        science: ["kivetz-2006-goal-gradient"],
        priority: 5,
      })
    }
  }

  // Important work quietly slips while urgent things shout.
  const unscheduled = input.importantUnscheduled ?? 0
  if (has("matrix") && unscheduled > 0) {
    out.push({
      id: "schedule-important",
      tone: "nudge",
      title: `${plural(unscheduled, "important task")} ${unscheduled === 1 ? "has" : "have"} no time yet`,
      body: "Important-but-not-urgent work is what urgency crowds out. Give one of them a time before it turns urgent.",
      action: { label: "Open the matrix", href: "/tasks?view=matrix" },
      science: ["zhu-2018-mere-urgency", "gollwitzer-sheeran-2006-ii-meta"],
      priority: 48,
    })
  }

  // A new week, month or year: a natural moment to begin something.
  if (input.freshStart && minute < 14 * 60) {
    const week = input.freshStart === "week"
    out.push({
      id: "fresh-start",
      tone: "nudge",
      title: `${FRESH_START_LABEL[input.freshStart]}, a fresh start`,
      body: week
        ? `New beginnings make it easier to start. What's one thing this week could be about?${has("woop") ? " A WOOP plan takes five minutes." : ""}`
        : "New beginnings make it easier to start. Is there one thing you'd like to begin now?",
      action: { label: week ? "Plan the week" : "Review", href: "/review?period=week" },
      science: ["dai-2014-fresh-start"],
      priority: 46,
    })
  }

  // A tiny habit that's getting easier is ready to grow a little.
  const growing = has("habit-strength") ? input.habits.find((h) => h.tinyVersion && (h.strength ?? 0) >= GROW_AT) : undefined
  if (growing) {
    out.push({
      id: "grow-habit",
      tone: "celebrate",
      title: `${growing.name} is getting easier`,
      body: `You've kept “${growing.tinyVersion}” going. If it feels easy, you could grow it a little, or keep it tiny: both are fine.`,
      action: { label: "Habits", href: "/habits" },
      science: ["lally-2010-habit-formation"],
      priority: 18,
    })
  }

  // A forgotten timer quietly fills the log with time that never happened.
  const timer = input.timer
  if (has("timelog") && timer && timer.minutes >= LONG_TIMER_MINUTES) {
    out.push({
      id: "timer-long",
      tone: "nudge",
      title: `Your timer has been running for ${formatDuration(timer.minutes)}`,
      body: `Still on “${timer.title}”? Stop it, or set the time it really ended.`,
      action: { label: "Open the time log", href: "/log" },
      science: ["parry-2021-logged-vs-self-report"],
      priority: 85,
    })
  }

  // Late in the day, offer to fill the gaps while the day is still fresh.
  const untracked = input.untrackedMinutes ?? 0
  if (has("timelog") && untracked >= GAP_NUDGE_MINUTES && minute >= Math.max(16, input.dayEndHour - 6) * 60) {
    out.push({
      id: "fill-gaps",
      tone: "nudge",
      title: `${formatDuration(untracked)} of today isn't logged yet`,
      body: "Filling it in now, while you still remember, takes a minute. Most of it is probably in your plan.",
      action: { label: "Fill the gaps", href: "/log" },
      science: ["kahneman-2004-day-reconstruction", "parry-2021-logged-vs-self-report"],
      priority: 28,
    })
  }

  // An inbox that keeps growing stops being a relief.
  const inbox = input.inbox
  if (has("capture") && inbox && inbox.count > 0 && (inbox.count >= 5 || (inbox.oldestDays ?? 0) >= 3)) {
    out.push({
      id: "sort-inbox",
      tone: "nudge",
      title: `${plural(inbox.count, "thing")} ${inbox.count === 1 ? "is" : "are"} waiting in your inbox`,
      body: "Sorting takes a few minutes. Give each one a home (a task, a note or a time) and it stops nagging at you.",
      action: { label: "Sort inbox", href: "/inbox" },
      science: ["masicampo-baumeister-2011-plan-making", "risko-gilbert-2016-cognitive-offloading"],
      priority: 45,
    })
  }

  // What is planned right now.
  const current = input.blocks.find((b) => b.status === "planned" && b.startsAt <= now && b.endsAt > now)
  if (current && has("focus")) {
    out.push({
      id: "protect-now",
      tone: "nudge",
      title: `Now: ${current.title}`,
      body: "One task at a time is faster than switching. Start a focus session to protect this block.",
      action: { label: "Start focus", href: "/focus" },
      science: ["rubinstein-2001-switch-costs"],
      priority: 40,
    })
  }

  // Nothing to fix: say so.
  const done = input.blocks.filter((b) => b.status === "done" || b.status === "partial").length
  out.push({
    id: "on-track",
    tone: "celebrate",
    title: done > 0 ? `${plural(done, "block")} done today. You're on track` : "You're on track",
    body: done > 0 ? "Progress you can see keeps you going. Keep the next step small." : "Nothing needs your attention right now. Enjoy the calm.",
    science: ["kivetz-2006-goal-gradient"],
    priority: 0,
  })

  return out.sort((a, b) => b.priority - a.priority)
}
