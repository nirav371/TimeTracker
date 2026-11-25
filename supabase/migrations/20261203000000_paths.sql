-- Paths (Subplan 10.5): short guided programs. The paths themselves live in
-- code (src/content/paths.ts); this table only remembers where you are on
-- each one you started. Leaving a path deletes its row; the habits it made
-- are yours and stay.
create table path_progress (
  path_id          text primary key check (length(path_id) between 1 and 60),
  step             smallint not null default 0 check (step >= 0),
  status           text not null default 'active' check (status in ('active', 'paused', 'done')),
  -- The habit made (or reused) for the current step.
  habit_id         uuid references habits (id) on delete set null,
  -- The week's goal only counts days from the day the step began.
  step_started_on  date not null,
  started_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
alter table path_progress enable row level security;
