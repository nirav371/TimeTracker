-- Subplan 4: the capture inbox, notes and reminders.
--
-- A capture is anything you write down. It starts in the inbox and is sorted
-- later: turned into a task (the capture is then removed), kept as a note, or
-- given a reminder. A reminder can stand alone ("call the bank at 3") or point
-- at a task.
--
--   kind        inbox (not sorted yet), note (kept), reminder (a nudge at a time)
--   remind_at   when to remind; null for none
--   reminded_at when the reminder was shown, so it isn't shown twice
--   done_at     a reminder you finished or dismissed
--   pinned      notes you keep at the top

create table captures (
  id           uuid primary key default gen_random_uuid(),
  text         text not null check (length(trim(text)) between 1 and 4000),
  kind         text not null default 'inbox' check (kind in ('inbox', 'note', 'reminder')),
  task_id      uuid references tasks (id) on delete cascade,
  remind_at    timestamptz,
  reminded_at  timestamptz,
  done_at      timestamptz,
  pinned       boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  check (kind <> 'reminder' or remind_at is not null)
);

create index captures_open_reminders on captures (remind_at) where remind_at is not null and done_at is null;
create index captures_kind on captures (kind, created_at desc);

alter table captures enable row level security;
