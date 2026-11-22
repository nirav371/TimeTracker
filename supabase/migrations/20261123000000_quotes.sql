-- Subplan 3: your own quotes.
--
-- They join the checked library in src/content/quotes.ts and rotate with it.
-- `author` is empty for your own words. `tags` match quotes to pages (see
-- src/lib/quotes.ts); a quote with no tags can show anywhere. Which
-- collections rotate is a preference in settings.prefs, not a column.

create table quotes (
  id          uuid primary key default gen_random_uuid(),
  text        text not null check (length(trim(text)) between 1 and 500),
  author      text check (author is null or length(author) <= 120),
  source      text check (source is null or length(source) <= 200),
  tags        text[] not null default '{}'
              check (tags <@ array['time', 'habits', 'focus', 'rest', 'reflection', 'planning', 'action', 'fresh-start']),
  created_at  timestamptz not null default now()
);

alter table quotes enable row level security;
