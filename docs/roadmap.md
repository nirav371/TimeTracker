# TimeTracker roadmap

The goal is a calm, research-backed personal time manager. It should **guide** you, keep **everything connected** on one dashboard, make everything **trackable** and **configurable**, and stay **motivating** without clutter.

The work is split into subplans done one at a time. Each one ends in something usable.

## Decisions

| Date | Decision |
|---|---|
| 2026-10-03 | Single user, passcode gate, Next.js + Postgres (Supabase) + Vercel |
| 2026-11-22 | **Visual direction: clean and minimal.** Every feature, presented cleanly. Everything trackable and configurable to your preferences. Motivating. |
| 2026-11-22 | Images: Unsplash nature photos, changing with the time of day |
| 2026-11-22 | Quotes: science, classic philosophy, Indian wisdom, plus your own. They rotate daily, are matched to the page, and can be shuffled. |
| 2026-11-22 | **Glass themes, black by default.** Midnight (black glass) is the house look. Aurora, Nature (photo behind glass), Daylight and Paper are alternatives, with accent, corners, text size, reduce motion and reduce transparency all configurable. |
| 2026-11-22 | **Every change is a command.** UI actions are thin wrappers over typed commands in one registry, so the AI assistant can later do anything the UI can. Time blocks are core data: their commands work even with the Planner page switched off. |
| 2026-11-22 | **The Guide is rules, not AI.** Plain, tested rules over today's data. Each suggestion cites its research and is worded as an invitation, never as blame. It stops asking you to re-plan once your day-end hour has passed. |
| 2026-11-23 | **Quotes rotate, never repeat early.** Each page has its own shuffled order and the date walks along it, so every matching quote shows once before any repeats. Today's quote follows the time of day, like its photo. Photos stay hot-linked from Unsplash with credit, as the licence asks. |
| 2026-11-23 | **Two designs, one brain.** Phones and computers get separate designs, not one squeezed layout. Data, commands and preferences are shared; Today is arranged separately on each. Dragging is never the only way to do anything (WCAG 2.5.7), and single-key shortcuts can be switched off (WCAG 2.1.4). |
| 2026-11-23 | **Every theme is a place.** Glass only reads as glass with something behind it, so each theme has a scene (CSS only, no downloads) and a matching material, not just colours. |
| 2026-11-23 | **Capture first, sort later.** Anything you write down goes to one inbox, not straight into tasks, so capturing never interrupts what you're doing. Sorting gives each item a home, which is what stops it nagging. Reminders are opt-in and quiet: only when you ask, shown once, snoozable; notifications only after you turn them on. |
| 2026-11-23 | **Priorities come from what you already set.** Important means P1 or P2 (no separate flag to keep in sync); urgent means due by tomorrow or overdue, taken only from real due dates, never guessed. Moving a task in the matrix changes just its priority or due date, and a changed date can be undone. Top 3 is capped at three, on purpose. |
| 2026-11-23 | **Estimate nudges use your own history.** A new estimate is compared with how long similar tasks really took you (same category first, at least 4 finished tasks). It stays quiet when you're within about 15–20%, and only reacts to a fresh guess, never to a saved or already-adjusted one. |
| 2026-11-23 | **Keyboard moves are our own.** dnd-kit's keyboard sensor scrolls the page instead of moving the item on long pages, so lists and the matrix handle keys themselves: Space or Enter picks up and drops, arrows move (by place, or by quadrant), Escape cancels, and each step is announced. |
| 2026-11-23 | **Learn from Fabulous, don't copy it.** From a study of the Fabulous habit app ([research](research/04-fabulous-study.md)) we take what the evidence supports: tiny first steps, the routine as the cue for its habits, a step-by-step routine player, forgiving streaks, and short guided programs. We leave out what its users dislike: a paywall before any value, notification pressure, pledges (the study behind them was retracted in 2026), long lessons and a fixed pace. Everything is written in our own words. |
| 2026-11-24 | **Everything on, everything optional.** Every new feature ships switched on in the **Recommended** set (the default, formerly "Balanced") and has its own switch in Settings › Features, so you start with our recommended setup and turn off whatever doesn't help you. Smaller choices inside a feature (a sound, a voice) can be switched off right where they appear. |
| 2026-11-24 | **Cues over alarms.** Independent habit-app research (Stawarz 2015; Renfree 2016) found reminders and streaks drive repetition but create dependency, while cues from your own day build real habits. So when–then cues lead, reminders fade as a habit strengthens, and strength replaces streak pressure. |

## Rules every subplan follows

- It adds **one additive migration**. `_init.sql` is never edited again, and migrations are applied with the Supabase CLI so each one is recorded.
- It adds **one dashboard widget**, and **every feature it adds gets its own on/off switch** under Settings › Features, on by default in the Recommended set unless the catalogue says otherwise. Turning a feature off hides it but never deletes its data.
- Every feature links to its research entry ("Why this works").

## Subplans

| # | Subplan | What you get | Schema | Size |
|---|---|---|---|---|
| 0 | **Research** ✅ | The research library (`docs/research/`), the feature catalogue, and checked content: science entries, quotes and photos (`src/content/`). Also a prototype of the clean, minimal direction. | none | M |
| 1 | **Foundations + theme engine** ✅ | Settings › **Features** on/off with presets; grouped navigation from a registry; **Ctrl/Cmd+K** palette with instant task capture; a global **+ capture** button. A **glass theme engine**: 5 themes, 8 accents, corners, text size and comfort switches, saved per account. See [extending.md](extending.md). | `settings.features jsonb`, `settings.prefs jsonb` | M |
| 2 | **Command registry + Dashboard** ✅ | A **command registry**: all 35 actions declared once with typed inputs, ready for the AI. Today is now a **dashboard of 9 widgets** (Guide, at a glance, now & next, focus, schedule, tasks, habits, small wins, this week) you can show, hide and reorder in **Customize**. The **Guide** suggests what to do next from today's data and cites the research. A **Science page** (103 graded studies, filterable) and **"Why this works"** notes on every page. See [extending.md](extending.md). | none (`prefs.dashboard`) | L |
| 3 | **Photos & quotes** ✅ | A **Photo & quote** card on Today: a nature photo for the time of day with the photographer's credit, and a quote to match. A quiet **quote at the end of each page**, matched to it, changing daily, with a **shuffle** button. Settings › **Quotes & photos**: choose collections, add **your own quotes** (they come up twice as often), and browse the library with its sources. | `quotes` | S |
| 3.5 | **Phone & desktop** ✅ | Two designs, one brain: the server gives phones a **thumb-first design** (Now card, habit tiles, bottom sheets, capture sheet, swipe tasks, one-day planner with long-press drag, full-screen focus that keeps the screen on) and computers a **desktop design** (Now rail, day ribbon, edit Today in place with drag and widths, keyboard shortcuts, Alt+arrow block moves). **Drag to reorder** habits, routine steps and categories, with keyboard and button alternatives. Every theme gets its own **scene** (starlit sky, northern lights, morning sky, notebook paper). Skip link, 44px phone targets, WCAG AA contrast tests for every theme. | `habits.sort_order` | L |
| 4 | **Capture inbox, notes + reminders** ✅ | Write anything down from anywhere (⌘K, the + sheet on the phone, the Now rail) into an **Inbox**, then sort each item in a tap: make it a **task**, keep it as a **note**, or set a **reminder** (swipe on the phone). **Notes** you can search and pin. **Reminders** for anything, including tasks, with quick times and snooze; they pop up in the app and as browser notifications while it's open. An **Inbox & reminders** widget and two new Guide suggestions. | `captures` | S |
| 5 | **Priorities** ✅ | A **Top 3 for today** card: pick from your tasks or write a new one, reorder by drag or keyboard, tick them off, and carry over yesterday's unfinished ones in one tap. An **important/urgent matrix** in Tasks: drag a task between quadrants (or use its menu or the keyboard) to change its importance or due date, with undo. A **star** on every task. **Estimate nudges** in the task dialog from how long similar tasks really took you, plus a "list the steps" hint for big ones. Three new Guide suggestions (pick your Top 3, Top 3 done, give important tasks a time). | `day_priorities` | M |
| 6 | **Time log** + hourly rate | A running timer, manual entries and **gap filling**. A **value-of-time** view at your hourly rate, for work categories only. | `time_entries`, `categories.kind` | L |
| 7 | Habit science | When–then cues, habit stacking, a **66-day habit-strength meter**, never-miss-twice, and a **weekly checkbox grid**. When you add a habit, it offers a **tiny first version** ("2 minutes", "1 page") that you can grow later from the strength meter. **Rest days** never count against you. A brief, quiet **celebration** when a routine or your Top 3 is finished; it follows reduced motion and can be switched off. | `habits.cue/cue_time/anchor_habit_id/tiny_version`, `habit_logs.excused` | M |
| 7.5 | Play a routine | Run a routine **full screen, one step at a time**: each step counts down from its own duration, a soft chime moves you to the next, and you can Skip or Pause. Steps linked to a habit check it off. It keeps the phone screen on and works from the keyboard on desktop. On Today, the routine for this part of the day (morning, afternoon, evening) comes forward with a **Play** button. Every run is logged. **Sound and voice** (on by default): a soft nature sound for each step (water, birds, wind) and each step read aloud; both can be switched off in the player and follow quiet and reduced-motion settings. | `routine_items.habit_id`, `routine_runs` | M |
| 8 | Reflection rituals + a calmer Today | Evening **shutdown + plan tomorrow**, **three good things**, weekly **WOOP**, and **fresh-start** prompts. **Today follows your day**: morning shows your routine and "pick your Top 3", daytime shows Now, Top 3 and Focus, evening shows "close the day", and everything else is one tap away (**Show all**). **Let it go**: in the weekly review, old undated tasks and stale inbox items come up one at a time to keep, schedule or let go. | `reflections`, `tasks.let_go_at` | L |
| 9 | Focus & rest | A nature break screen with paced breathing, a **deep-work meter**, and a **best-hours** chart. A one-tap **check-in** for mood and energy, in words (calm, tense, tired…). It feeds Insights and your best hours, and the breathing break is offered when you check in tense. | `focus_sessions.quality`, `checkins` | L |
| 10 | Real reminders | Installable app (PWA) with **Web Push**, sent in batches and scheduled by Supabase cron. **One reminder per routine**, at its start time, opens the player, instead of one per habit. **Reminders that fade**: a habit's reminder steps back as its strength grows. A **daily notification budget** you set, and a plainly worded opt-in. | `push_subscriptions`, `reminders`, `notification_log` | L |
| 10.5 | Paths | **Short guided programs**, written in our own words: a small habit at a time. Each step is a lesson of about 150 words citing a study from the library, plus **one setup action** (it lands in your Inbox, like "put your shoes by the door") and **one small habit goal** ("3 times this week"). The next step opens when you meet the goal. You set the pace: skip ahead, pause without losing progress, or follow two paths at once. A few paths to start: a calm morning, deep work, winding down. | `path_progress` | M |
| 11 | AI assistant + voice | Typed and spoken commands that use the command registry, with confirm and undo | `assistant_log` | L |

**Order constraints:**
- 2 starts with the command registry, before the next new actions.
- 6 (time log) comes before 9 (deep-work meter, best hours).
- 5 (Top 3) comes before 8 (plan tomorrow).
- 7 (`cue_time`) comes before 10 (push reminders).
- 7 (tiny versions, habit goals) comes before 7.5 (steps check off habits) and 10.5 (paths add habits).
- 7.5 (the player) comes before 10 (a routine's reminder opens it) and 8 (Today follows your day builds on the routine coming forward).
- 7 (habit strength) comes before 10 (reminders fade as strength grows).
- 10.5 (paths) comes before 11, so the assistant can suggest a path.

**Answered in Subplan 5:**
- How `priority` (1–4) relates to "important": P1 and P2 are important; there is no separate flag.
- The Tasks "Inbox" view is now called **No date**, so it doesn't clash with the Capture inbox.
