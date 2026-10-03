-- Starter categories. Safe to re-run: skips names that already exist.
insert into categories (name, color, goal_minutes_per_week, goal_type, sort_order)
select v.name, v.color, v.goal, v.goal_type, v.sort_order
from (values
  ('Work',      '#2a78d6', null::integer, 'at_least', 1),
  ('Learning',  '#eb6834', 300,           'at_least', 2),
  ('Health',    '#1baf7a', 210,           'at_least', 3),
  ('Spiritual', '#eda100', 210,           'at_least', 4),
  ('Family',    '#e87ba4', null,          'at_least', 5),
  ('Chores',    '#008300', null,          'at_least', 6),
  ('Rest',      '#4a3aa7', null,          'at_least', 7)
) as v (name, color, goal, goal_type, sort_order)
where not exists (select 1 from categories c where c.name = v.name);
