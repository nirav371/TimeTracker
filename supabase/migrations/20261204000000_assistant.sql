-- The assistant (Subplan 11): typed or spoken requests that run the app's own
-- commands, each confirmed first and undoable after.

-- A conversation with the assistant. `messages` is the exact history sent to
-- the model, kept as JSON text so it goes back byte for byte (the model's
-- thinking blocks must be returned unchanged). `transcript` is what you see.
create table assistant_conversations (
  id          uuid primary key default gen_random_uuid(),
  messages    text not null default '[]',
  transcript  text not null default '[]',
  -- Tool calls waiting on your decision: their order and the read results
  -- that go back with them.
  pending     text,
  -- Things to tell the model with your next message (e.g. an undo).
  notes       text not null default '',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table assistant_conversations enable row level security;

-- Every change the assistant proposed, and what became of it.
create table assistant_log (
  id               uuid primary key default gen_random_uuid(),
  conversation_id  uuid not null references assistant_conversations (id) on delete cascade,
  tool_use_id      text not null,
  command          text not null,
  input            text not null,
  summary          text not null,
  status           text not null default 'proposed' check (status in ('proposed', 'done', 'declined', 'failed', 'undone')),
  error            text,
  created_at       timestamptz not null default now(),
  decided_at       timestamptz,
  undone_at        timestamptz
);
create index assistant_log_conversation_idx on assistant_log (conversation_id, created_at);
alter table assistant_log enable row level security;

-- Undo: while an assistant action runs, its transaction sets `tt.action`, and
-- these triggers note the state of every row it touches. Ordinary use of the
-- app sets nothing, so nothing is recorded.
create table undo_log (
  seq        bigserial primary key,
  action_id  uuid not null,
  tbl        text not null,
  -- The row's primary key values, joined with '|'.
  row_key    text not null,
  op         text not null check (op in ('INSERT', 'UPDATE', 'DELETE')),
  -- The row before the change (null for an insert).
  old        jsonb,
  at         timestamptz not null default now()
);
create index undo_log_action_idx on undo_log (action_id, seq);
alter table undo_log enable row level security;

-- Trigger arguments name the table's primary key columns.
create function tt_audit() returns trigger language plpgsql as $$
declare
  action text := current_setting('tt.action', true);
  rec jsonb;
  key text;
begin
  if action is null or action = '' then
    return null;
  end if;
  rec := case when tg_op = 'INSERT' then to_jsonb(new) else to_jsonb(old) end;
  select string_agg(coalesce(rec ->> c, ''), '|' order by ord) into key from unnest(tg_argv) with ordinality as t(c, ord);
  insert into undo_log (action_id, tbl, row_key, op, old)
  values (action::uuid, tg_table_name, key, tg_op, case when tg_op = 'INSERT' then null else to_jsonb(old) end);
  return null;
end $$;

do $$
declare
  t record;
begin
  for t in
    select * from (values
      ('captures', 'id'), ('categories', 'id'), ('checkins', 'id'), ('day_priorities', 'date,position'),
      ('focus_sessions', 'id'), ('habit_logs', 'id'), ('habits', 'id'), ('path_progress', 'path_id'),
      ('quotes', 'id'), ('reflections', 'id'), ('reviews', 'id'), ('routine_items', 'id'),
      ('routine_runs', 'id'), ('routines', 'id'), ('settings', 'id'), ('tasks', 'id'),
      ('time_blocks', 'id'), ('time_entries', 'id')
    ) as v(tbl, pk)
  loop
    execute format(
      'create trigger tt_audit after insert or update or delete on %I for each row execute function tt_audit(%s)',
      t.tbl, (select string_agg(quote_literal(c), ', ') from unnest(string_to_array(t.pk, ',')) c)
    );
  end loop;
end $$;

-- Puts every row an action touched back the way it was before the action:
-- rows it created are removed (newest first), rows it changed or deleted are
-- restored (oldest first, so parents come back before their children).
-- Returns how many rows it put back.
create function tt_undo(p_action uuid) returns integer language plpgsql as $$
declare
  r record;
  pkcols text[];
  cols text;
  key_match text;
  affected integer;
  n integer := 0;
begin
  for r in
    select * from (
      select distinct on (tbl, row_key) tbl, row_key, op, old, seq
      from undo_log where action_id = p_action
      order by tbl, row_key, seq
    ) firsts
    order by (op <> 'INSERT'), case when op = 'INSERT' then -seq else seq end
  loop
    select array_agg(a.attname::text order by k.ord) into pkcols
    from pg_index i
    cross join lateral unnest(i.indkey) with ordinality as k(attnum, ord)
    join pg_attribute a on a.attrelid = i.indrelid and a.attnum = k.attnum
    where i.indrelid = r.tbl::regclass and i.indisprimary;

    if r.op = 'INSERT' then
      select string_agg(format('%I::text = %L', c, split_part(r.row_key, '|', ord::int)), ' and ') into key_match
      from unnest(pkcols) with ordinality as t(c, ord);
      execute format('delete from %I where %s', r.tbl, key_match);
    else
      select string_agg(format('%I', a.attname), ', ' order by a.attnum) into cols
      from pg_attribute a
      where a.attrelid = r.tbl::regclass and a.attnum > 0 and not a.attisdropped and a.attgenerated = '';
      select string_agg(format('%I', c), ', ') into key_match from unnest(pkcols) c;
      execute format(
        'update %1$I set (%2$s) = (select %2$s from jsonb_populate_record(null::%1$I, $1)) where (%3$s) = (select %3$s from jsonb_populate_record(null::%1$I, $1))',
        r.tbl, cols, key_match
      ) using r.old;
      get diagnostics affected = row_count;
      if affected = 0 then
        execute format('insert into %1$I (%2$s) select %2$s from jsonb_populate_record(null::%1$I, $1)', r.tbl, cols) using r.old;
      end if;
    end if;
    n := n + 1;
  end loop;
  return n;
end $$;
