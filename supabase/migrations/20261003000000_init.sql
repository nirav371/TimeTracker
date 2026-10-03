-- TimeTracker v1 schema. Single user for now: no user_id columns yet.
-- RLS is enabled on every table with no policies, so Supabase's public
-- (anon) REST API can read nothing; the app connects as the table owner.

create table settings (
  id              smallint primary key default 1 check (id = 1),
  timezone        text     not null default 'Asia/Kolkata',
  week_start      smallint not null default 1 check (week_start between 0 and 6), -- 0 = Sunday
  day_start_hour  smallint not null default 6  check (day_start_hour between 0 and 23),
  day_end_hour    smallint not null default 23 check (day_end_hour between 1 and 24),
  focus_minutes   smallint not null default 25 check (focus_minutes between 1 and 180),
  short_break     smallint not null default 5  check (short_break between 1 and 60),
  long_break      smallint not null default 15 check (long_break between 1 and 120),
  updated_at      timestamptz not null default now(),
  check (day_end_hour > day_start_hour)
);
insert into settings (id) values (1);

create table categories (
  id                     uuid primary key default gen_random_uuid(),
  name                   text not null check (length(trim(name)) > 0),
  color                  text not null default '#6366f1',
  goal_minutes_per_week  integer check (goal_minutes_per_week > 0),
  goal_type              text not null default 'at_least' check (goal_type in ('at_least', 'at_most')),
  sort_order             integer not null default 0,
  archived               boolean not null default false,
  created_at             timestamptz not null default now()
);

create table tasks (
  id                uuid primary key default gen_random_uuid(),
  title             text not null check (length(trim(title)) > 0),
  notes             text,
  category_id       uuid references categories (id) on delete set null,
  priority          smallint not null default 3 check (priority between 1 and 4), -- 1 = highest
  status            text not null default 'todo' check (status in ('todo', 'doing', 'done')),
  due_date          date,
  estimate_minutes  integer check (estimate_minutes > 0),
  completed_at      timestamptz,
  created_at        timestamptz not null default now()
);
create index tasks_status_due_idx on tasks (status, due_date);

create table routines (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (length(trim(name)) > 0),
  days_of_week  smallint[] not null default '{0,1,2,3,4,5,6}',
  default_start time not null default '06:00',
  created_at    timestamptz not null default now()
);

create table routine_items (
  id                uuid primary key default gen_random_uuid(),
  routine_id        uuid not null references routines (id) on delete cascade,
  title             text not null check (length(trim(title)) > 0),
  gap_before_min    integer not null default 0 check (gap_before_min >= 0), -- items run back to back in sort_order
  duration_min      integer not null check (duration_min > 0),
  category_id       uuid references categories (id) on delete set null,
  sort_order        integer not null default 0
);
create index routine_items_routine_idx on routine_items (routine_id);

create table time_blocks (
  id              uuid primary key default gen_random_uuid(),
  starts_at       timestamptz not null,
  ends_at         timestamptz not null,
  title           text not null check (length(trim(title)) > 0),
  category_id     uuid references categories (id) on delete set null,
  task_id         uuid references tasks (id) on delete set null,
  routine_id      uuid references routines (id) on delete set null,
  status          text not null default 'planned' check (status in ('planned', 'done', 'partial', 'skipped')),
  actual_minutes  integer check (actual_minutes >= 0),
  notes           text,
  created_at      timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index time_blocks_starts_idx on time_blocks (starts_at);

create table habits (
  id              uuid primary key default gen_random_uuid(),
  name            text not null check (length(trim(name)) > 0),
  category_id     uuid references categories (id) on delete set null,
  color           text not null default '#10b981',
  days_of_week    smallint[] not null default '{0,1,2,3,4,5,6}',
  target_per_day  integer not null default 1 check (target_per_day > 0),
  unit            text,
  archived        boolean not null default false,
  created_at      timestamptz not null default now()
);

create table habit_logs (
  id        uuid primary key default gen_random_uuid(),
  habit_id  uuid not null references habits (id) on delete cascade,
  date      date not null,
  count     integer not null default 1 check (count >= 0),
  unique (habit_id, date)
);

create table focus_sessions (
  id               uuid primary key default gen_random_uuid(),
  task_id          uuid references tasks (id) on delete set null,
  category_id      uuid references categories (id) on delete set null,
  started_at       timestamptz not null,
  ended_at         timestamptz not null,
  planned_minutes  integer not null check (planned_minutes > 0),
  kind             text not null default 'focus' check (kind in ('focus', 'break')),
  completed        boolean not null default true,
  created_at       timestamptz not null default now(),
  check (ended_at >= started_at)
);
create index focus_sessions_started_idx on focus_sessions (started_at);

create table reviews (
  id            uuid primary key default gen_random_uuid(),
  period        text not null check (period in ('day', 'week')),
  period_start  date not null,
  rating        smallint check (rating between 1 and 5),
  wins          text,
  improve       text,
  notes         text,
  updated_at    timestamptz not null default now(),
  unique (period, period_start)
);

alter table settings        enable row level security;
alter table categories      enable row level security;
alter table tasks           enable row level security;
alter table routines        enable row level security;
alter table routine_items   enable row level security;
alter table time_blocks     enable row level security;
alter table habits          enable row level security;
alter table habit_logs      enable row level security;
alter table focus_sessions  enable row level security;
alter table reviews         enable row level security;
