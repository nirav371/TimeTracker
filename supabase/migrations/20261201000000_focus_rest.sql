-- Subplan 9: focus and rest.
--
-- focus_sessions.quality: how focused a session felt, asked when it ends
-- (1 scattered, 2 okay, 3 deep). It feeds "your best hours".
--
-- checkins: a one-tap check-in, in words. Naming a feeling helps settle it
-- (Lieberman et al. 2007); over time the check-ins show which hours lift or
-- drain you.
--   feeling  calm, content, focused, tense, tired, low
--   energy   1 low, 2 steady, 3 high (optional second tap)

alter table focus_sessions add column quality smallint check (quality between 1 and 3);

create table checkins (
  id          uuid primary key default gen_random_uuid(),
  at          timestamptz not null default now(),
  feeling     text not null check (feeling in ('calm', 'content', 'focused', 'tense', 'tired', 'low')),
  energy      smallint check (energy between 1 and 3),
  created_at  timestamptz not null default now()
);
create index checkins_at_idx on checkins (at);

alter table checkins enable row level security;
