-- Subplan 6: the time log and the value of time.
--
-- A time entry is time that really happened: from the running timer, added by
-- hand, or filled into a gap in your day. Memory of where time went is
-- unreliable (Parry et al. 2021), so the log records it as it happens.
--
--   ended_at  null while the timer runs; only one timer runs at a time
--   source    timer (started and stopped), manual (added later), gap (filled in)
--
-- Planned blocks marked done and focus sessions also count as tracked time.
-- Totals never count the same minute twice: a time entry only adds the
-- minutes that no done block or focus session already covers.

create table time_entries (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (length(trim(title)) between 1 and 200),
  category_id  uuid references categories (id) on delete set null,
  task_id      uuid references tasks (id) on delete set null,
  started_at   timestamptz not null,
  ended_at     timestamptz,
  note         text check (note is null or length(note) <= 4000),
  source       text not null default 'manual' check (source in ('timer', 'manual', 'gap')),
  created_at   timestamptz not null default now(),
  check (ended_at is null or ended_at > started_at)
);
create index time_entries_started_idx on time_entries (started_at);
create index time_entries_task_idx on time_entries (task_id) where task_id is not null;
-- Only one timer can run at a time.
create unique index time_entries_one_running on time_entries ((true)) where ended_at is null;

alter table time_entries enable row level security;

-- Work or life. The value of time (an hourly rate) applies to work only:
-- pricing leisure makes it less enjoyable (DeVoe & Pfeffer 2007).
alter table categories add column kind text not null default 'life' check (kind in ('work', 'life'));
update categories set kind = 'work' where lower(trim(name)) in ('work', 'deep work', 'job', 'office', 'business', 'clients');
