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
2. Add its variables to [`src/app/themes.css`](../src/app/themes.css) as a `:root[data-theme="<id>"] { … }` block. Copy an existing block; the variables are the shadcn tokens plus `--glass-*` and `--backdrop-*`.
3. Make sure text stays at 4.5:1 contrast on its panels, including over the glow or photo.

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

## Add a dashboard widget

1. **Register it** in `WIDGETS` in [`src/lib/widgets.ts`](../src/lib/widgets.ts): `id`, `label`, `description`, the `feature` it belongs to, and `size` (`full` or `half`).
2. **Render it** by adding a component to `WIDGET_RENDERERS` in [`src/features/today/widgets.tsx`](../src/features/today/widgets.tsx). It receives the shared `TodayData`. Add any new data to [`src/features/today/data.ts`](../src/features/today/data.ts), and load it only when the widget is visible.

The new widget appears for everyone automatically, after their saved order. It can be hidden or moved in **Customize** (on Today, or "Customize dashboard" in the ⌘K palette), and it disappears while its feature is off. A half-width widget left alone in a row stretches to full width.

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

## Add a "Why this works" note

Put `<WhyThisWorks ids={["science-entry-id", …]} />` from [`src/components/science/why-this-works.tsx`](../src/components/science/why-this-works.tsx) anywhere in a server component, usually a page header's `actions`. It opens a popover with each finding, its evidence grade and a link to the Science page. It hides itself while the Science feature is off, and only the named entries are sent to the browser. A test fails if any id does not exist in [`src/content/science.ts`](../src/content/science.ts).
