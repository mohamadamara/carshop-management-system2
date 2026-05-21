# CarShop Management System

A React + Supabase web application for managing vehicle inventory, rebuilt from a Java Swing workflow.

## Tech Stack

- React (Vite)
- Supabase (PostgreSQL)
- Plain CSS

## Features

- Vehicle table with sorting, row selection, and double-click details
- Live search by code, model, and year
- Add vehicle with validation and duplicate code checking
- Edit vehicle from row actions or detail modal
- Delete vehicle with confirmation modal
- Detail modal showing all fields including created timestamp
- Manual refresh + automatic refresh after add/edit/delete
- Toast notifications for success and error outcomes
- Connection status in top bar and bottom status bar
- Responsive desktop/tablet layout

## 1) Install dependencies

```bash
npm install
```

## 2) Create Supabase project and table

1. Create a new project in Supabase.
2. Open the SQL Editor in Supabase.
3. Run the SQL from `schema.sql`:

```sql
create table vehicles (
  id          bigint generated always as identity primary key,
  code        text not null unique,
  model       text not null,
  year        int  not null check (year >= 1886),
  price       numeric(12,2) not null check (price > 0),
  description text,
  created_at  timestamptz default now()
);
```

## 3) Configure environment variables

1. Copy `.env.example` to `.env`
2. Fill in your Supabase values:

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Do not commit real credentials.

## 4) Run the app

```bash
npm run dev
```

Open the displayed local URL (typically `http://localhost:5173`).

## 5) Build for production

```bash
npm run build
```

## File Structure

```text
src/
  lib/
    supabase.js
  components/
    VehicleTable.jsx
    FormModal.jsx
    DetailModal.jsx
    ConfirmModal.jsx
    Toast.jsx
  hooks/
    useVehicles.js
    useToast.js
  App.jsx
  main.jsx
  App.css
