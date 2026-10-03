-- Starter categories. Safe to re-run: skips names that already exist.
insert into categories (name, color, goal_minutes_per_week, goal_type, sort_order)
select v.name, v.color, v.goal, v.goal_type, v.sort_order
from (values
  ('Work',      '#6366f1', null::integer, 'at_least', 1),
  ('Learning',  '#0ea5e9', 300,           'at_least', 2),
  ('Health',    '#10b981', 210,           'at_least', 3),
  ('Spiritual', '#f59e0b', 210,           'at_least', 4),
  ('Family',    '#ec4899', null,          'at_least', 5),
  ('Chores',    '#64748b', null,          'at_least', 6),
  ('Rest',      '#8b5cf6', null,          'at_least', 7)
) as v (name, color, goal, goal_type, sort_order)
where not exists (select 1 from categories c where c.name = v.name);
