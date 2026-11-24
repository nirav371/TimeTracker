-- Subplan 7.5: play a routine.
--
-- A step can tick off a habit when it's done (routine_items.habit_id), so a
-- morning routine and its habits stay one thing: the routine is the cue.
--
-- routine_runs: every time you play a routine, how it went. routine_name is
-- kept so the history survives a deleted routine. A run also lands in the
-- time log as tracked time (time_entries.source = 'routine').

alter table routine_items add column habit_id uuid references habits (id) on delete set null;

create table routine_runs (
  id             uuid primary key default gen_random_uuid(),
  routine_id     uuid references routines (id) on delete set null,
  routine_name   text not null check (length(trim(routine_name)) between 1 and 200),
  started_at     timestamptz not null,
  ended_at       timestamptz not null,
  steps_done     integer not null default 0 check (steps_done >= 0),
  steps_skipped  integer not null default 0 check (steps_skipped >= 0),
  completed      boolean not null,
  created_at     timestamptz not null default now(),
  check (ended_at >= started_at)
);
create index routine_runs_started_idx on routine_runs (started_at);

alter table routine_runs enable row level security;

alter table time_entries drop constraint time_entries_source_check;
alter table time_entries add constraint time_entries_source_check check (source in ('timer', 'manual', 'gap', 'routine'));
