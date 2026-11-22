-- Subplan 3.5: habits can be dragged into your own order.
--
-- Existing habits keep the order they had (oldest first). New habits go to
-- the end (see habits.create). Categories and routine steps already have
-- sort_order.

alter table habits add column sort_order integer not null default 0;

update habits h
set sort_order = ranked.position
from (select id, row_number() over (order by created_at, id) as position from habits) ranked
where h.id = ranked.id;
