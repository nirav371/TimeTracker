-- Subplan 1: feature toggles and preferences.
--
-- Both are JSON maps so adding a feature or a preference never needs a
-- migration. `features` stores only the toggles you changed (key → boolean);
-- everything else follows the feature catalogue's defaults. `prefs` holds
-- appearance and other preferences, validated in src/lib/prefs.ts, which
-- falls back to defaults for anything missing or unknown.

alter table settings
  add column features jsonb not null default '{}'::jsonb check (jsonb_typeof(features) = 'object'),
  add column prefs    jsonb not null default '{}'::jsonb check (jsonb_typeof(prefs) = 'object');
