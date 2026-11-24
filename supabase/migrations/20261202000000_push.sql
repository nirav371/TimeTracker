-- Real reminders (Subplan 10).
--
-- push_subscriptions: each device that asked for notifications (Web Push).
-- The endpoint is the push service's address for that browser; p256dh and
-- auth are its public keys, used to encrypt what we send.
create table push_subscriptions (
  id          uuid primary key default gen_random_uuid(),
  endpoint    text not null unique check (endpoint like 'https://%'),
  p256dh      text not null,
  auth        text not null,
  label       text check (label is null or length(label) <= 80),
  created_at  timestamptz not null default now(),
  last_ok_at  timestamptz
);
alter table push_subscriptions enable row level security;

-- One reminder per routine, at its start time. On unless you switch it off.
alter table routines add column remind boolean not null default true;

-- Everything sent (or held back by the daily limit), so nothing goes twice
-- and the limit can be counted. One notification can carry several nudges,
-- so `keys` lists them all (e.g. routine:<id>:2026-12-02).
create table notification_log (
  id        uuid primary key default gen_random_uuid(),
  keys      text[] not null check (cardinality(keys) > 0),
  kind      text not null check (kind in ('routine', 'habit', 'digest', 'reminder', 'test')),
  title     text not null,
  body      text,
  url       text,
  status    text not null check (status in ('sent', 'held', 'failed')),
  -- Counts toward the daily limit (reminders you set and tests never do).
  counted   boolean not null default true,
  devices   smallint not null default 0,
  sent_at   timestamptz not null default now()
);
create index notification_log_sent_at_idx on notification_log (sent_at);
alter table notification_log enable row level security;
