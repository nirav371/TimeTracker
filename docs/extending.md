# Extending TimeTracker

TimeTracker is built so that new ideas from your research can be added as small, self-contained pieces. Each recipe below touches a known set of files and nothing else.

## Add a feature

1. **Catalogue it** in [`src/content/features.ts`](../src/content/features.ts): `key`, `label`, one-line `description`, `group`, `defaultOn` and the `subplan` that builds it.
   - It appears under Settings › Features → *Coming next* until that subplan ships.
   - Once `SHIPPED_SUBPLAN` in [`src/lib/features.ts`](../src/lib/features.ts) reaches its subplan, it becomes a switch.
2. **Back it with research** (if it claims an effect). Add an entry in [`src/content/science.ts`](../src/content/science.ts) whose `appliesTo` includes the new key. The content test fails if an effect-claiming feature has no research behind it.
3. **Build its page** at `src/app/(app)/<route>/page.tsx`, starting with `await requireFeature("<key>")` so the page 404s while the feature is off.
4. **Add it to navigation** with one entry in [`src/components/layout/nav.ts`](../src/components/layout/nav.ts): `href`, `label`, icon, `group` (Plan, Track or Reflect) and `feature`. The sidebar, the mobile tab bar and the ⌘K palette all pick it up, and hide it when the feature is off.
5. **Data**, if needed, goes in `src/features/<key>/{queries.ts, actions.ts, components/}`. Add a new migration in `supabase/migrations/`, and never edit an old one.
6. **Settings for the feature** go in `prefs` (next section). That needs no migration.

Turning a feature off only hides it. Its data stays in place, so turning it back on restores everything.

## Add a preference

Preferences live in `settings.prefs` (JSON), validated by [`src/lib/prefs.ts`](../src/lib/prefs.ts):

1. Add the field to `DEFAULT_APPEARANCE`, or add a new group beside `appearance`, giving each field a `.catch(default)` in the read schema.
2. Add it to the strict `appearanceInput` (or your group's input) so saving validates it.
3. Read it from `getSettings().prefs` on the server.

Reading is forgiving: missing, unknown or old values fall back to defaults, so new preferences never break existing data.

> **JSON key rule:** the database driver converts snake_case JSON keys to camelCase when reading, so use camelCase or kebab-case keys.

## Add a theme

1. Register it in [`src/lib/themes.ts`](../src/lib/themes.ts) with:
   - `id`, `label` and `description`
   - `mode` (light or dark)
   - `glass` (frosted panels or solid)
   - `backdrop`: `glow`, `photo` or `none`
   - `preview` colours for the Settings card
2. Add its variables to [`src/app/themes.css`](../src/app/themes.css) as a `:root[data-theme="<id>"] { … }` block. Copy an existing block; the variables are the shadcn tokens plus `--glass-*`. For a glass theme, use a tinted card (like Midnight's smoked glass), not plain white at a few percent: glass needs contrast with what is behind it.
3. Give it a **scene**: a `:root[data-theme="<id>"] .app-backdrop, .scene-<id>` rule for the base, plus `::before` for anything that moves and `::after` for a foreground (ridge, vignette, grain). The same rules draw its Settings preview. Keep movement slow; Reduce motion stops it and Reduce transparency hides the scene.
4. Run the tests: the contrast test checks text at 4.5:1 on its background, cards and popovers for every accent.

It then appears in Settings › Appearance, the sidebar theme menu and the ⌘K palette automatically.

## Add an accent colour

1. Add it to `ACCENTS` in `themes.ts`.
2. Add two lines to `themes.css`: a light step (`:root[data-accent="x"]`) and a dark step (`:root.dark[data-accent="x"]`), each with `--primary`, `--primary-foreground` and `--ring`.

## Glass in new components

Give any floating surface the `glass-surface` class with a `bg-card` (panels) or `bg-popover` (menus) background. The theme decides the blur, translucency and edge light. *Reduce transparency* and the Paper theme turn it solid automatically.

## Add a command (anything that changes data)

Every change goes through a typed **command**, declared once. The UI calls it through a thin server action today. The AI assistant (Subplan 11) will call the same list, so a command written now is voice-ready later.

1. **Declare it** in `src/features/<key>/commands.ts` with `defineCommand` from [`src/lib/commands.ts`](../src/lib/commands.ts):
   - `name`: dotted, e.g. `habits.log`
   - `title` and `description`: plain sentences; the assistant reads these
   - `kind`: `"write"`, or `"destructive"` for deletes (the assistant will ask before running those)
   - `feature`: optional; the command refuses to run while that feature is off
   - `input`: a zod schema, which is validated before `run`
   - `run`: does the work
2. **Register it** by adding it to the feature's `*_COMMANDS` array. Add a new array to `COMMANDS` in [`src/lib/command-registry.ts`](../src/lib/command-registry.ts) once per feature.
3. **Expose it to the UI** with a wrapper in the feature's `actions.ts` (`"use server"`): `return runCommand(commands.x, input)`. `runCommand` handles the feature check, validation, friendly errors and page refresh.

The registry test checks that names are unique, deletes are marked destructive, and every input converts to JSON Schema.

## Give a page a phone and a desktop design

Phones and computers get separate designs ([`src/lib/layout.ts`](../src/lib/layout.ts)).

- In a page (server component): `const layout = await getLayout()` from [`src/features/settings/appearance.ts`](../src/features/settings/appearance.ts). Load the data once, then render the phone or desktop view. Focus and Planner are examples.
- In a client component: `useLayout()` from [`src/components/layout/layout-context.ts`](../src/components/layout/layout-context.ts).
- Dialogs become bottom sheets on the phone by themselves. Pass `sheet={false}` to opt out, as the command palette does.
- Phone targets are 44px: give small icon buttons `className={cn(phone && "size-11")}` (the `icon` button size is only 32px). A checkbox can keep its look and grow its hit area with `after:-inset-2.5`. Use `useHaptics()` for a light vibration on meaningful actions. It respects the Vibration setting.

## Make a list draggable

1. Render it with `SortableList` from [`src/components/dnd/sortable-list.tsx`](../src/components/dnd/sortable-list.tsx): pass `items`, a `name` for each item, `renderItem` (put the `handle` it gives you somewhere visible) and `onReorder(ids)`. Mouse, long-press touch, keyboard and screen-reader announcements are built in.
2. Save with a reorder command that takes the full ordered list of ids (`orderedIds` in [`src/lib/schemas.ts`](../src/lib/schemas.ts)), like `habits.reorder`.
3. Always add a one-click alternative, such as Move up / Move down buttons or menu items using `moveBy()` from [`src/lib/order.ts`](../src/lib/order.ts). Dragging must never be the only way (WCAG 2.5.7).

Building your own drag (not a sorted list), like the matrix in [`task-matrix.tsx`](../src/features/tasks/components/task-matrix.tsx):
- Give `DndContext` an `id` from `useId()`, or its generated aria ids differ between server and client and React reports a hydration error.
- Use only the mouse and touch sensors, and handle the keyboard on the drag handle yourself (Space/Enter to pick up and drop, arrows to move, Escape to cancel, announced in an `aria-live` region). dnd-kit's `KeyboardSensor` scrolls the page instead of moving the item on long pages.
- Keep a menu that does the same move, and offer Undo for anything that changes dates.

## Work with priorities

Importance and urgency come from data tasks already have ([`src/lib/priorities.ts`](../src/lib/priorities.ts)): `isImportant` is P1 or P2, `isUrgent` is due by tomorrow or overdue. Don't add a separate flag.
- To place a task in the matrix use `quadrantOf`; to move it use `moveToQuadrant`, which returns only the fields that need to change.
- To read or set a day's Top 3 use `listTop3(date)` and the `top3.set` command ([`src/features/top3/`](../src/features/top3/)). It takes up to three task ids in order and replaces that day's list.
- Estimate nudges: `calibrate(samples, categoryId)` then `estimateNudge(minutes, calibration)`, with samples from `estimateHistory()` in [`src/features/tasks/calibration.ts`](../src/features/tasks/calibration.ts). Only nudge a value the person just typed.

## Work with habits

- Strength: `habitStrength({ daysOfWeek, targetPerDay, counts, rest, since, today })` from [`src/lib/habit-strength.ts`](../src/lib/habit-strength.ts). Show it with `StrengthMeter`. Pass rest days (`habit_logs.excused`) to it and to `habitStreaks`, and skip them anywhere a habit is "expected" (Today, the rail, Insights).
- Cues: `habit.anchorHabitId` (stacking) or `habit.cue` (an everyday moment), plus an optional `cueTime`. `habits.update` leaves them alone unless given, and refuses loops.
- Rest days: the `habits.setRestDay` command. Logging a count on a rest day makes it a normal day again.
- Celebrate a finish with `<CelebrateWhen done={…} message="…" />` from [`src/components/celebration.tsx`](../src/components/celebration.tsx). It fires only when `done` turns true while you're there, never on page load, and respects the Celebrations switch and Reduce motion.

## Play something step by step

The routine player's rules are pure ([`src/lib/routine-player.ts`](../src/lib/routine-player.ts)): `begin`, `tick`, `pause`, `resume`, `finishStep`, `skip`, `back`, all given "now" in ms. Reuse them for any timed sequence. Sounds come from `AmbientSound` in [`src/lib/ambient-sound.ts`](../src/lib/ambient-sound.ts): call `unlock()` from a tap first, then `play("water" | "birds" | "wind")` and `chime()`; `speak(text)` reads aloud. Keep the screen on with `useWakeLock(active)`. Log a finished run with the `routines.logRun` command.

## Reflection rituals and a calmer Today

- Rituals live in `reflections` (one row per kind and date): read with `getReflection(kind, date)` from [`src/features/reflections/queries.ts`](../src/features/reflections/queries.ts); write with the commands `evening.closeDay`, `gratitude.save`, `woop.save` and `sweep.keep`. Weekly ones use the week's start as their date.
- Let a task go with `tasks.letGo` (it keeps the task; `listOpenTasks` already leaves it out). Bring it back with `letGo: false`.
- A new widget for an adaptive Today needs its parts of the day in `WIDGET_PARTS` ([`src/lib/widgets.ts`](../src/lib/widgets.ts)); the tests fail until it has one.

## Focus quality, check-ins and best hours

- Rate a saved focus session with the `focus.rateSession` command (`quality` 1–3: Scattered, Okay, Deep). `focus.saveSession` returns the new session's id.
- Check-ins: `checkins.add` (a feeling from `FEELING_IDS`, returns the id) and `checkins.setEnergy` (1–3); read them with `listCheckins(start, end)`. `wantsABreak(feeling)` says when to offer the breathing break ([`src/lib/wellbeing.ts`](../src/lib/wellbeing.ts)).
- `bestHours(samples, checkins, tz, fromHour, toHour)` returns minutes, a focus-weighted score and average energy for each hour, and the best two-hour window once there are `BEST_HOURS_MIN_SESSIONS` sessions. Load samples with `listFocusSamples(start, end)`.
- Link to the break with `/break?from=<path>`, so leaving it returns there.

## Send a nudge

Nudges are planned, not queued: every dispatcher run (`/api/notifications/dispatch`, see [notifications.md](notifications.md)) works out what is due from your data.
- The rules are pure, in [`src/lib/nudges.ts`](../src/lib/nudges.ts): `planDay(input)` lists the day's nudges, `dueNow(...)` picks what to send at a moment within the daily limit, and `habitNudge` decides how a habit is nudged as it grows. Add a new kind there, with a stable `key` per thing and day, so it is never sent twice.
- `loadNudgeInput` ([`src/features/notifications/queries.ts`](../src/features/notifications/queries.ts)) gathers the input; feed new data in there. The Today widget uses the same plan, so it shows exactly what will happen.
- Only app-initiated nudges count toward the limit (`counted: true`). Something the user set for a time, like a note's reminder, should not count.
- Sending goes through `deliver(devices, payload)`; the service worker ([`public/sw.js`](../public/sw.js)) shows it, or posts it to the open app as a quiet note. Payload URLs must be paths inside the app.

## Count tracked time

Tracked time has three sources: planned blocks marked done, focus sessions, and time-log entries ([`src/lib/insights.ts`](../src/lib/insights.ts), [`src/lib/timelog.ts`](../src/lib/timelog.ts)).
- Always total time through `computeInsights` (pass `entries`) or `taskActualMinutes(blocks, focus, entries)`. They count every minute once: blocks first, then focus outside blocks, then entries outside both (`loggedPieces`). Don't add the sources up yourself.
- A running entry has `endedAt: null`; count it up to `now`.
- Gaps for a day: `findGaps(dayWindow(date, tz, settings, now), coveredIntervals({ blocks, focus, entries, now }), blocks)`. Each gap lists the planned blocks inside it.
- To start, stop or add time, use the `timelog.*` commands ([`src/features/timelog/commands.ts`](../src/features/timelog/commands.ts)). Starting stops any running timer first.
- The running timer is in the shell (`useShell().running`); show it with `SidebarTimer` or `PhoneTimerBar`, and a live clock with `Elapsed`. All clocks share one ticker (`useSeconds`), so they never disagree.
- Money: `workMinutes(byCategory, categories)` and `formatMoney(amount, currency)` from [`src/lib/money.ts`](../src/lib/money.ts). Only categories with `kind: "work"` are ever priced, and only while Value of time is on.

## Add a keyboard shortcut

Add it to `useShortcuts` and the `SHORTCUTS` list in [`src/components/layout/shortcuts.tsx`](../src/components/layout/shortcuts.tsx) (go-to pages live in `GO`). Single-key shortcuts run only on the desktop design, never while typing or in a dialog, and the whole set can be switched off in Settings (WCAG 2.1.4). The `?` sheet lists them automatically.

## Add a dashboard widget

1. **Register it** in `WIDGETS` in [`src/lib/widgets.ts`](../src/lib/widgets.ts): `id`, `label`, `description`, the `feature` it belongs to, and `size` (`full` or `half`).
   - `devices: ["desktop"]` (or `["phone"]`) limits it to one design, like the Day at a glance ribbon. On the phone the default order comes from `PHONE_ORDER`.
   - A renderer can branch on `data.layout` for a phone version, like the Now card and habit tiles.
2. **Render it** by adding a component to `WIDGET_RENDERERS` in [`src/features/today/widgets.tsx`](../src/features/today/widgets.tsx). It receives the shared `TodayData`. Add any new data to [`src/features/today/data.ts`](../src/features/today/data.ts), and load it only when the widget is visible. Keep it inside the `plainRows(...)` return: that object is spread into every widget, and raw postgres.js results (an Array subclass carrying query metadata) once ran the dev server out of memory there.

The new widget appears for everyone automatically, at its place in the registry, even on a Today someone has already arranged. In **Customize** (on Today, or "Customize dashboard" in the ⌘K palette) it can be dragged, made half or full width on desktop, or hidden; it disappears while its feature is off. A half-width widget left alone in a row stretches to full width.

## Capture and reminders from a new place

- To capture from anywhere new, call `createCapture(text, "inbox")` from [`src/features/captures/actions.ts`](../src/features/captures/actions.ts) (or `"note"`). Fall back to `createTask` when the `capture` feature is off, as the palette, phone sheet and Now rail do.
- To offer "Remind me", use `RemindMenu` from [`src/features/captures/components/remind-menu.tsx`](../src/features/captures/components/remind-menu.tsx): quick times plus a custom date and time, in your timezone. Tasks use `remindAboutTask`. The `ReminderWatcher` in the shell shows reminders when they're due; you don't need to do anything else.

## Add a Guide rule

The Guide card on Today runs plain rules over today's data ([`src/lib/guide.ts`](../src/lib/guide.ts)).

1. Push a `Suggestion` from `guide()`. Give it an `id`, a `tone` (`nudge`, `rest` or `celebrate`), a kind `title` and `body`, an optional `action` link, the `science` ids it rests on, and a `priority` (higher shows first).
2. Add a test to `guide.test.ts`. The tests already check that every cited science id exists.

Word suggestions as invitations, never as scolding: "Pick one and give it a time, or let it go", not "You failed to…".

## Add a quote to the library

1. Check the exact wording against the source text itself: a public-domain book (Project Gutenberg, Wikisource), a scan, or a sourced Wikiquote entry. Leave out anything that is only "attributed".
2. Add it to `QUOTES` in [`src/content/quotes.ts`](../src/content/quotes.ts) with the work, year, translator, `collection`, `tags` and the `source` URL you checked.

The `tags` decide where it shows: each page has its own topics in `CONTEXT_TAGS` ([`src/lib/quotes.ts`](../src/lib/quotes.ts)). On Today the topics follow the time of day, like the photo. Your own quotes are added in Settings › Quotes & photos and need no code.

## Add a quote to a page

Put `<PageQuote context="…" />` from [`src/components/quotes/page-quote.tsx`](../src/components/quotes/page-quote.tsx) at the end of the page. For a new kind of page, add its context and topics to `PAGE_CONTEXTS` and `CONTEXT_TAGS` in [`src/lib/quotes.ts`](../src/lib/quotes.ts). The quote changes daily, the shuffle button steps through the next few, and it hides itself while Quotes is off.

## The assistant and new commands

Every command in `COMMANDS` is offered to the assistant automatically as a tool (`tasks.create` becomes `tasks__create`), with its zod input as the schema plus a required `summary` line for the confirm card. So:
- Write the command's `description` for someone deciding when to call it: what it does and what each id means.
- Keep internal or drag-to-reorder commands out by adding them to `HIDDEN_COMMANDS` in [`src/lib/assistant.ts`](../src/lib/assistant.ts); anything that reaches outside the database goes in `NOT_UNDOABLE`.
- To let it look something new up, add a read tool to `READ_TOOLS` in [`src/features/assistant/reads.ts`](../src/features/assistant/reads.ts), returning compact JSON with the ids the commands need.
- A new data table needs an undo trigger (see [assistant.md](assistant.md) › How undo works), or changes to it can't be undone.
- `inTransaction(fn, { actionId })` in [`src/lib/db.ts`](../src/lib/db.ts) runs any commands inside one transaction; a command's own `begin` becomes a savepoint there.

## Add a path

Paths live in [`src/content/paths.ts`](../src/content/paths.ts); no migration is needed.
1. Add a `Path` with an `id`, `title`, one-line `summary`, a habit `color`, and a few `steps`.
2. Each step has a `lesson` of about 100–160 words in your own words, the `science` ids it cites (they must exist in the library), one `setup` action, one `habit` (`name`, `cue` as the words after "After I…", `tiny`, and `stack: true` to follow the previous step's habit) and a weekly `goal` of 1–7 days.
3. Run the tests: the content test checks ids, citations, lesson length and goals.

Progress is one `path_progress` row per started path. Use the `paths.*` commands to move along; `stepDays` and `pathView` in [`src/lib/paths.ts`](../src/lib/paths.ts) hold the rules.

## Add a "Why this works" note

Put `<WhyThisWorks ids={["science-entry-id", …]} />` from [`src/components/science/why-this-works.tsx`](../src/components/science/why-this-works.tsx) anywhere in a server component, usually a page header's `actions`. It opens a popover with each finding, its evidence grade and a link to the Science page. It hides itself while the Science feature is off, and only the named entries are sent to the browser. A test fails if any id does not exist in [`src/content/science.ts`](../src/content/science.ts).
