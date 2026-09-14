-- ============================================================================
-- Vehicle change history (audit log)
-- ----------------------------------------------------------------------------
-- Keeps a full, dated record of every change to a car: the first insert, every
-- later edit, and deletions. Each row stores a complete snapshot of the car
-- before and after the change, plus the list of fields that changed.
--
-- This is powered entirely by a database trigger, so:
--   * Every INSERT / UPDATE / DELETE on "vehicles" is logged automatically
--     (even changes made outside the app).
--   * The app's normal car-list query is NOT touched, so there is no impact
--     on loading/performance. History is read only on demand.
--
-- Run this once in the Supabase SQL Editor.
-- Safe to re-run: it uses IF NOT EXISTS / CREATE OR REPLACE / DROP-if-exists.
-- ============================================================================

create table if not exists vehicle_history (
  id             bigint generated always as identity primary key,
  vehicle_id     bigint      not null,
  operation      text        not null check (operation in ('INSERT', 'UPDATE', 'DELETE')),
  changed_at     timestamptz not null default now(),
  changed_fields text[],                       -- which columns changed (UPDATE only)
  old_data       jsonb,                        -- full row before change (null on INSERT)
  new_data       jsonb                         -- full row after change (null on DELETE)
);

-- Fast lookups of one car's history, newest first. This index only serves the
-- history table and does not affect the vehicles table's performance.
create index if not exists idx_vehicle_history_vehicle_id
  on vehicle_history (vehicle_id, changed_at desc);

-- ----------------------------------------------------------------------------
-- Trigger function: writes one history row per change.
-- SECURITY DEFINER so logging always succeeds regardless of client RLS.
-- ----------------------------------------------------------------------------
create or replace function log_vehicle_history()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_changed text[];
begin
  if (tg_op = 'INSERT') then
    insert into vehicle_history (vehicle_id, operation, new_data)
    values (new.id, 'INSERT', to_jsonb(new));
    return new;

  elsif (tg_op = 'UPDATE') then
    -- Collect the names of columns whose value actually changed.
    select array_agg(n.key)
      into v_changed
    from jsonb_each(to_jsonb(new)) as n
    where n.value is distinct from (to_jsonb(old) -> n.key)
      and n.key not in ('id', 'created_at');

    -- Only log when something meaningful changed.
    if v_changed is not null then
      insert into vehicle_history (vehicle_id, operation, changed_fields, old_data, new_data)
      values (new.id, 'UPDATE', v_changed, to_jsonb(old), to_jsonb(new));
    end if;
    return new;

  elsif (tg_op = 'DELETE') then
    insert into vehicle_history (vehicle_id, operation, old_data)
    values (old.id, 'DELETE', to_jsonb(old));
    return old;
  end if;

  return null;
end;
$$;

drop trigger if exists trg_vehicle_history on vehicles;

create trigger trg_vehicle_history
after insert or update or delete on vehicles
for each row execute function log_vehicle_history();

-- ----------------------------------------------------------------------------
-- Row Level Security: allow the app (anon/authenticated) to READ history.
-- Writes are done by the SECURITY DEFINER trigger, so no client write policy
-- is needed. If you do not use RLS on "vehicles", you can skip this block.
-- ----------------------------------------------------------------------------
alter table vehicle_history enable row level security;

drop policy if exists "vehicle_history_read" on vehicle_history;
create policy "vehicle_history_read"
  on vehicle_history
  for select
  using (true);
