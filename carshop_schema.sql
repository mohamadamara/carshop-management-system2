-- ============================================================================
-- CarShop — full workflow schema
-- ----------------------------------------------------------------------------
-- Turns the single "vehicles" table into a guided shop workflow:
--
--   Customer  ->  Vehicle  ->  Service (visit)  ->  Services/Parts  ->  Payments
--
-- The BACKEND does the hard work. The app only reads/writes simple rows and the
-- database automatically:
--   * numbers each service visit per vehicle (Visit #1, #2, #3 ...)
--   * calculates each line total (quantity x unit price)
--   * calculates the service total from its services + parts
--   * calculates how much was paid and the remaining balance
--
-- This file is ADDITIVE and SAFE to run on an existing database:
--   * new tables use CREATE TABLE IF NOT EXISTS
--   * new vehicle columns use ADD COLUMN IF NOT EXISTS
--   * it backfills a customer for every existing vehicle from the name/phone
--     already stored on that vehicle, WITHOUT deleting anything.
--
-- Run this once in the Supabase SQL Editor. Safe to re-run.
-- (Run history_schema.sql too if you want the vehicle change-history audit log.)
-- ============================================================================


-- ----------------------------------------------------------------------------
-- 1) CUSTOMERS
-- ----------------------------------------------------------------------------
create table if not exists customers (
  id          bigint generated always as identity primary key,
  name        text        not null,
  phone       text        not null,
  email       text,
  notes       text,
  created_at  timestamptz not null default now()
);

create index if not exists idx_customers_phone on customers (phone);
create index if not exists idx_customers_name  on customers (name);


-- ----------------------------------------------------------------------------
-- 2) VEHICLES — link to a customer + a few optional advanced fields.
--    (Existing columns code, car_number, model, year, price, kilometers,
--     client_name, client_phone, description, created_at are kept as-is.)
-- ----------------------------------------------------------------------------
alter table vehicles add column if not exists customer_id   bigint references customers(id) on delete set null;
alter table vehicles add column if not exists vin           text;
alter table vehicles add column if not exists engine_number text;

create index if not exists idx_vehicles_customer_id on vehicles (customer_id);

-- Backfill: create one customer per existing vehicle that has a name but no
-- linked customer yet, then link it. Groups identical name+phone together so
-- the same person is not duplicated across their cars.
do $$
declare
  v_has_client_name boolean;
begin
  select exists (
    select 1 from information_schema.columns
    where table_name = 'vehicles' and column_name = 'client_name'
  ) into v_has_client_name;

  if v_has_client_name then
    -- Insert missing customers (one row per unique name+phone still unlinked).
    insert into customers (name, phone)
    select distinct
      coalesce(nullif(trim(v.client_name), ''), 'לקוח ללא שם'),
      coalesce(nullif(trim(v.client_phone), ''), '')
    from vehicles v
    where v.customer_id is null
      and not exists (
        select 1 from customers c
        where c.name  = coalesce(nullif(trim(v.client_name), ''), 'לקוח ללא שם')
          and c.phone = coalesce(nullif(trim(v.client_phone), ''), '')
      );

    -- Link each vehicle to the matching customer.
    update vehicles v
    set customer_id = c.id
    from customers c
    where v.customer_id is null
      and c.name  = coalesce(nullif(trim(v.client_name), ''), 'לקוח ללא שם')
      and c.phone = coalesce(nullif(trim(v.client_phone), ''), '');
  end if;
end $$;


-- ----------------------------------------------------------------------------
-- 3) SERVICES (one shop visit for one vehicle)
--    total / paid / balance are maintained automatically by triggers below.
-- ----------------------------------------------------------------------------
create table if not exists services (
  id               bigint generated always as identity primary key,
  vehicle_id       bigint      not null references vehicles(id) on delete cascade,
  visit_number     int         not null default 0,           -- auto, per vehicle
  status           text        not null default 'open'
                     check (status in ('open', 'completed', 'cancelled')),
  problem          text,                                      -- what the customer needs
  mileage          integer,                                   -- km at this visit
  service_date     date        not null default current_date,
  employee         text,                                      -- who handled it
  notes            text,                                      -- internal notes (advanced)
  technician_notes text,                                      -- advanced
  reference        text,                                      -- advanced
  total            numeric(12,2) not null default 0,          -- auto
  paid             numeric(12,2) not null default 0,          -- auto
  balance          numeric(12,2) not null default 0,          -- auto (total - paid)
  created_at       timestamptz not null default now()
);

create index if not exists idx_services_vehicle_id on services (vehicle_id, created_at desc);
create index if not exists idx_services_status      on services (status);


-- ----------------------------------------------------------------------------
-- 4) SERVICE ITEMS (the services performed + the parts used, on one visit)
--    line_total is maintained automatically.
-- ----------------------------------------------------------------------------
create table if not exists service_items (
  id          bigint generated always as identity primary key,
  service_id  bigint      not null references services(id) on delete cascade,
  kind        text        not null default 'service'
                check (kind in ('service', 'part')),
  name        text        not null,
  quantity    numeric(12,2) not null default 1  check (quantity > 0),
  unit_price  numeric(12,2) not null default 0  check (unit_price >= 0),
  line_total  numeric(12,2) not null default 0,                 -- auto
  created_at  timestamptz not null default now()
);

create index if not exists idx_service_items_service_id on service_items (service_id);


-- ----------------------------------------------------------------------------
-- 5) PAYMENTS (money received against one visit)
-- ----------------------------------------------------------------------------
create table if not exists payments (
  id          bigint generated always as identity primary key,
  service_id  bigint      not null references services(id) on delete cascade,
  amount      numeric(12,2) not null check (amount > 0),
  method      text        not null default 'cash'
                check (method in ('cash', 'card', 'transfer', 'check', 'other')),
  reference   text,
  paid_at     timestamptz not null default now()
);

create index if not exists idx_payments_service_id on payments (service_id);


-- ============================================================================
-- AUTOMATION — the "do the thinking for me" layer
-- ============================================================================

-- (a) Auto-number each visit per vehicle: Visit #1, #2, #3 ...
create or replace function set_service_visit_number()
returns trigger
language plpgsql
as $$
begin
  if new.visit_number is null or new.visit_number = 0 then
    select coalesce(max(visit_number), 0) + 1
      into new.visit_number
      from services
     where vehicle_id = new.vehicle_id;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_service_visit_number on services;
create trigger trg_service_visit_number
before insert on services
for each row execute function set_service_visit_number();


-- (b) Auto line total = quantity x unit price
create or replace function set_item_line_total()
returns trigger
language plpgsql
as $$
begin
  new.line_total := round(coalesce(new.quantity, 0) * coalesce(new.unit_price, 0), 2);
  return new;
end;
$$;

drop trigger if exists trg_item_line_total on service_items;
create trigger trg_item_line_total
before insert or update on service_items
for each row execute function set_item_line_total();


-- (c) Recalculate a service's total / paid / balance from its items + payments.
create or replace function recalc_service_totals(p_service_id bigint)
returns void
language plpgsql
as $$
declare
  v_total numeric(12,2);
  v_paid  numeric(12,2);
begin
  select coalesce(sum(line_total), 0) into v_total
    from service_items where service_id = p_service_id;

  select coalesce(sum(amount), 0) into v_paid
    from payments where service_id = p_service_id;

  update services
     set total   = v_total,
         paid    = v_paid,
         balance = round(v_total - v_paid, 2)
   where id = p_service_id;
end;
$$;

-- Fire recalc whenever items or payments change.
create or replace function trg_recalc_from_items()
returns trigger
language plpgsql
as $$
begin
  perform recalc_service_totals(coalesce(new.service_id, old.service_id));
  return null;
end;
$$;

drop trigger if exists trg_items_recalc on service_items;
create trigger trg_items_recalc
after insert or update or delete on service_items
for each row execute function trg_recalc_from_items();

create or replace function trg_recalc_from_payments()
returns trigger
language plpgsql
as $$
begin
  perform recalc_service_totals(coalesce(new.service_id, old.service_id));
  return null;
end;
$$;

drop trigger if exists trg_payments_recalc on payments;
create trigger trg_payments_recalc
after insert or update or delete on payments
for each row execute function trg_recalc_from_payments();


-- ============================================================================
-- Row Level Security — allow the app to read/write (matches the current setup).
-- Tighten these once real authentication + roles are added.
-- ============================================================================
alter table customers      enable row level security;
alter table services       enable row level security;
alter table service_items  enable row level security;
alter table payments       enable row level security;

do $$
begin
  -- customers
  drop policy if exists "customers_all" on customers;
  create policy "customers_all" on customers for all using (true) with check (true);
  -- services
  drop policy if exists "services_all" on services;
  create policy "services_all" on services for all using (true) with check (true);
  -- service_items
  drop policy if exists "service_items_all" on service_items;
  create policy "service_items_all" on service_items for all using (true) with check (true);
  -- payments
  drop policy if exists "payments_all" on payments;
  create policy "payments_all" on payments for all using (true) with check (true);
end $$;
