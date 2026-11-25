# TimeTracker

A personal time management app for planning days, building habits and seeing where your time goes.

- **Today**: the day's schedule. You can tick blocks done, partly done or skipped. It also shows tasks due today and today's habits, and suggests routines for the day.
- **Planner**: day and week grids. Click to add a block, drag to move it, and drag the bottom edge to resize. You can also drag tasks onto the grid.
- **Tasks**: Today, Inbox, Upcoming and Done views, with priority, category, due date and estimate.
- **Habits**: daily targets on chosen weekdays, current and best streaks, and a 12-week heatmap you can click to back-fill.
- **Routines**: reusable step sequences, such as a morning routine. Applying one to a day creates its time blocks.
- **Focus**: a Pomodoro timer. It survives a page reload, and each finished session counts as tracked time.
- **Insights**:
  - planned vs tracked time by category
  - weekly category goals, as "at least" or "at most"
  - focus and tasks per day
  - habit rates and estimate accuracy
  - CSV export
- **Review**: a daily or weekly reflection, pre-filled with that period's numbers.

Stack: Next.js 16 (App Router, Server Actions), Postgres on Supabase through the `postgres` driver, Tailwind v4, shadcn/ui on Base UI, and Recharts.

## How time is counted

- **Planned** is the length of every time block in the range. Blocks that cross midnight are split between the two days.
- **Tracked** is the actual minutes of blocks marked **done** or **partial**, plus focus sessions that did not happen inside one of those blocks, so no time is counted twice.
  - A done block counts its full length unless you enter actual minutes.
  - A partial block counts half its length unless you enter actual minutes.
- **Plan completion** is tracked time divided by planned time, for blocks that have already ended.
- **Habit streaks** count consecutive *scheduled* days on which the target was met. Unscheduled days never break a streak, and an unfinished today never resets it.
- All day boundaries use the timezone set in Settings.

## Run locally

You need Node 20+ and a Postgres database (a Supabase project or any local Postgres 15+).

```bash
npm install
```

```bash
cp .env.example .env.local
```

Fill in `DATABASE_URL` in `.env.local`. Leave `APP_PASSCODE` and `COOKIE_SECRET` empty to skip the passcode gate locally.

Apply the schema and the starter categories:

```bash
psql "$DATABASE_URL" -f supabase/migrations/20261003000000_init.sql
```

```bash
psql "$DATABASE_URL" -f supabase/seed.sql
```

Then start the app and open http://localhost:3000:

```bash
npm run dev
```

## Deploy (Supabase + Vercel)

1. **Create a Supabase project.** Then apply the schema, using either option:
   - the Supabase CLI:
     ```bash
     npx supabase link --project-ref <your-project-ref>
     ```
     ```bash
     npx supabase db push
     ```
   - or paste `supabase/migrations/…_init.sql` and then `supabase/seed.sql` into the SQL editor. `db push` does not run the seed, so run `seed.sql` separately either way.
2. **Copy the connection string.** In Supabase, go to **Project Settings → Database → Connection string → Transaction pooler** (port 6543) and copy the URI.
3. **Import the repo in Vercel** and set these environment variables:
   - `DATABASE_URL`: the pooler URI from step 2
   - `APP_PASSCODE`: the passcode you will type to unlock the app
   - `COOKIE_SECRET`: a long random string. Changing it signs every device out.
4. **Deploy.** Production refuses to open until `APP_PASSCODE` and `COOKIE_SECRET` are set.
5. **Notifications (optional).** Add the push keys and `CRON_SECRET`, and schedule the dispatcher in Supabase. [docs/notifications.md](docs/notifications.md) walks through it.
6. **Assistant (optional).** Add `ANTHROPIC_API_KEY` to turn on the assistant. [docs/assistant.md](docs/assistant.md) covers cost and privacy.

Every table has row-level security enabled with no policies. That means Supabase's public REST API, which uses the anon key, can read nothing. The app connects as the database owner from the server only, so no database key ever reaches the browser.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm test` | Unit tests (Vitest): time math, streaks, insights, planner layout, focus timer |
| `npm run typecheck` | Route type generation + `tsc` |
| `npm run lint` | ESLint |

## Project layout

```
src/
  app/(app)/<page>/page.tsx   pages (server components that read the database)
  app/api/export/route.ts     CSV export
  app/unlock/                 passcode gate page and actions
  proxy.ts                    redirects to /unlock without a valid gate cookie
  features/<feature>/
    queries.ts                server-only reads
    actions.ts                "use server" mutations, validated with zod
    components/               client components
  lib/                        db client, time math, insights, streaks, shared types
supabase/migrations/          schema
```

## Roadmap and research

- [`docs/roadmap.md`](docs/roadmap.md): the subplans, done one at a time. Next up is Foundations: feature toggles, grouped navigation, a command palette and quick capture.
- [`docs/research/`](docs/research/README.md): the evidence library behind every feature and design rule, with each source checked and graded.
- `node scripts/check-content-links.mjs` re-checks every research, quote and photo link.
