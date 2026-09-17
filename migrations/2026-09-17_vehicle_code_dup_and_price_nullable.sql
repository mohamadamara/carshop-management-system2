-- ============================================================================
-- Migration: allow duplicate vehicle codes + make price optional
-- Date: 2026-09-17
-- ----------------------------------------------------------------------------
-- Fixes:
--   1. HTTP 400 / Postgres 23502 (NOT NULL violation) when creating a vehicle
--      without a price. Price is optional in the app, so the column is made
--      nullable (a positive value is still required when one is given).
--   2. Business rule change: the `code` field may now repeat across vehicles.
--      Each vehicle is still uniquely identified by its `id`.
--
-- Safe to run on the existing database:
--   * Uses IF EXISTS / IF NOT EXISTS everywhere.
--   * Does NOT delete or modify any existing vehicle rows.
--   * Only touches constraints/indexes on the `vehicles` table.
-- Run once in the Supabase SQL Editor.
-- ============================================================================

-- 1) Remove ANY UNIQUE constraint that covers only the `code` column, whatever
--    it is named (the inline `code text not null unique` normally creates
--    "vehicles_code_key", but this finds it regardless of name).
do $$
declare
  r record;
begin
  for r in
    select con.conname
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace nsp on nsp.oid = rel.relnamespace
    where rel.relname = 'vehicles'
      and nsp.nspname = 'public'
      and con.contype = 'u'                                  -- unique constraints
      and con.conkey = array[
        (select attnum from pg_attribute
          where attrelid = rel.oid and attname = 'code')
      ]
  loop
    execute format('alter table public.vehicles drop constraint %I', r.conname);
  end loop;
end $$;

-- Also drop any leftover standalone UNIQUE index on (code), if one exists.
drop index if exists vehicles_code_key;

-- 2) Make `price` optional. Existing values are kept untouched.
alter table public.vehicles alter column price drop not null;

-- Keep the "must be positive when present" rule, but allow NULL.
-- Replace the old `price > 0` check (which implicitly rejected inserts that
-- relied on the removed NOT NULL) with a NULL-friendly version.
do $$
declare
  r record;
begin
  for r in
    select con.conname
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    where rel.relname = 'vehicles'
      and con.contype = 'c'                                  -- check constraints
      and pg_get_constraintdef(con.oid) ilike '%price%'
  loop
    execute format('alter table public.vehicles drop constraint %I', r.conname);
  end loop;
end $$;

alter table public.vehicles
  add constraint vehicles_price_positive
  check (price is null or price > 0);

-- 3) `code` stays required (NOT NULL) but is now a normal, repeatable field.
--    Add a plain (non-unique) index to keep search/filter by code fast.
create index if not exists idx_vehicles_code on public.vehicles (code);
