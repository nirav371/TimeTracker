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

## Coming in Subplan 2: a command registry

Every server action will be declared once with `defineCommand({ name, feature, input, run })`. The palette today, and the AI assistant later (Subplan 11), will call the same typed commands. New actions written after that point use the registry.
