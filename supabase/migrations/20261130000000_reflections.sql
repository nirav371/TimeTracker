-- Subplan 8: reflection rituals and a calmer Today.
--
-- reflections: one row per ritual and date.
--   shutdown   the evening close (what moved to tomorrow, when it closed)
--   gratitude  three good things from the day (Emmons & McCullough 2003)
--   woop       the week's Wish, Outcome, Obstacle, Plan (Oettingen 2012); date = week start
--   sweep      the weekly "let it go" sweep: tasks you chose to keep; date = week start
--
-- tasks.let_go_at: a task you let go of on purpose. It leaves every open
-- list but isn't deleted, so it can come back. Letting go of goals you can't
-- reach goes with higher well-being (Wrosch et al. 2003).

create table reflections (
  id          uuid primary key default gen_random_uuid(),
  kind        text not null check (kind in ('shutdown', 'gratitude', 'woop', 'sweep')),
  date        date not null,
  data        jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (kind, date)
);

alter table reflections enable row level security;

alter table tasks add column let_go_at timestamptz;
