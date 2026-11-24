-- Subplan 7: habit science.
--
-- When–then cues: a habit follows something you already do, either another
-- habit (habit stacking, anchor_habit_id) or an everyday moment written in
-- your words (cue, e.g. "I pour my morning coffee"), optionally at a time
-- (cue_time, used by reminders later). If–then plans roughly double follow-
-- through (Gollwitzer & Sheeran 2006); anchoring after an existing routine
-- builds the habit faster (Judah et al. 2013).
--
-- tiny_version: the smallest version you'd still do on a bad day ("2 minutes").
--
-- habit_logs.excused: a rest day (ill, travelling) on a scheduled day. It
-- never counts against the habit, for streaks or strength.

alter table habits
  add column cue text check (cue is null or length(trim(cue)) between 1 and 200),
  add column cue_time time,
  add column anchor_habit_id uuid references habits (id) on delete set null,
  add column tiny_version text check (tiny_version is null or length(trim(tiny_version)) between 1 and 120),
  add constraint habits_anchor_not_self check (anchor_habit_id is null or anchor_habit_id <> id);

alter table habit_logs add column excused boolean not null default false;
