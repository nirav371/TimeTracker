-- Subplan 5: priorities.
--
-- Top 3 for today: up to three tasks you pick for a date, in order. Working
-- memory holds about four things (Cowan 2001), so the list stops at three and
-- everything else waits in Tasks or the inbox.
--
-- Importance needs no new column: P1 and P2 count as important (tasks.priority).
-- Urgency comes only from real due dates, never from the app.

create table day_priorities (
  date      date not null,
  task_id   uuid not null references tasks (id) on delete cascade,
  position  smallint not null check (position between 1 and 3),
  primary key (date, position),
  unique (date, task_id)
);

alter table day_priorities enable row level security;
