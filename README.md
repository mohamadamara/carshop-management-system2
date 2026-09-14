# CarShop Management System (קארשופ)

A React + Supabase web app for a car shop, built around one simple idea:

> **The user tells the system what happened. The system handles everything else.**

The employee only answers simple questions ("what does the customer need?", "how
much did they pay?"). The database does the hard work — numbering visits,
calculating totals, and tracking the remaining balance automatically.

## The workflow

```
Search car / customer  →  Open vehicle  →  See history  →  + New Service
   →  Add services / parts  →  system calculates the total
   →  Record payment  →  system calculates the balance  →  Complete
```

Customer → Vehicle → Service → Services/Parts → Payment are connected
automatically. The employee never links records by hand.

## Tech Stack

- React 19 (Vite)
- Supabase (PostgreSQL) — with triggers that do the calculations
- Plain CSS, right-to-left Hebrew UI

## Features

- **Dashboard** — cars in service, outstanding payments, completed today, recent vehicles, quick actions. Friendly welcome state for a brand-new shop.
- **Fast global search** — by car number, phone, customer name, model, VIN or code. One tap opens the vehicle.
- **Vehicle page** — car + owner + current status, with one primary action: **+ טיפול חדש**. Full service history below.
- **Service page** — visit number, full context, services + parts, an always-clear money box (total / paid / balance), payments, and Complete.
- **Smart defaults** — new services pre-fill customer, vehicle, date and suggest the current mileage.
- **Auto calculations** — line totals, service total, amount paid and remaining balance are computed by the database, never by hand.
- **Progressive disclosure** — advanced fields (VIN, engine number, notes, reference) are hidden under "more details".
- **Empty states that instruct**, friendly Hebrew everywhere, and clear error messages.
- **Roles** — owner / employee / viewer hide actions a role can't use *(placeholder — see below)*.
- **Change history (audit log)** per vehicle.
- **Mobile-friendly** cards and large tap targets.

## Setup

### 1) Install

```bash
npm install
```

### 2) Create the database

Open the Supabase **SQL Editor** and run, in this order:

1. `carshop_schema.sql` — customers, services, service_items, payments + the
   auto-calculation triggers. **Safe and additive** — it does not delete or
   change your existing `vehicles` data, and it backfills a customer for every
   existing vehicle from the name/phone already stored on it.
2. `history_schema.sql` — optional per-vehicle change history (audit log).

> Note: the original single-table `vehicles` table is assumed to already exist
> (columns: code, car_number, model, year, price, kilometers, client_name,
> client_phone, description, created_at). `carshop_schema.sql` extends it.

### 3) Configure environment variables

Create a `.env` file:

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Do not commit real credentials.

### 4) Run

```bash
npm run dev
```

### 5) Build

```bash
npm run build
```

## File structure

```text
carshop_schema.sql        # customers / services / items / payments + triggers
history_schema.sql        # vehicle change-history audit log
src/
  lib/
    supabase.js           # Supabase client
    api.js                # all data access + friendly Hebrew errors
    format.js             # currency / km / date / labels
    validation.js         # shared form validation
    roles.js              # role model (placeholder for real auth)
  components/
    Modal.jsx  MoneyBox.jsx  EmptyState.jsx  ConfirmDialog.jsx  Toast.jsx
    modals/
      CustomerModal.jsx  VehicleModal.jsx  ServiceModal.jsx
      ItemModal.jsx  PaymentModal.jsx  HistoryModal.jsx
  views/
    Dashboard.jsx  SearchResults.jsx  VehicleView.jsx  ServiceView.jsx
  hooks/useToast.js
  App.jsx  main.jsx  App.css  index.css
```

## Remaining step: real authentication

Roles currently switch from a dropdown and are stored locally — this is a
**placeholder** so the UI can already adapt (hiding edit/delete a role can't
use). The next backend step is to wire **Supabase Auth** (login + per-user
roles) and tighten the Row Level Security policies in `carshop_schema.sql`
(they are currently open, matching the original setup).
