# TODO

## Done — guided workflow rebuild
- [x] Database: customers / services / service_items / payments + auto-calc triggers (`carshop_schema.sql`)
- [x] Data layer with friendly Hebrew errors (`src/lib/api.js`)
- [x] Dashboard (stats, quick actions, recent, welcome state)
- [x] Fast global search (car number / phone / name / model / VIN / code)
- [x] Vehicle page (identity + one primary action + service history)
- [x] Service page (services, parts, auto totals, payments, complete)
- [x] Smart defaults + progressive disclosure + empty states
- [x] Roles hide unavailable actions (placeholder)
- [x] Mobile cards + large tap targets
- [x] `npm run build` and `npm run lint` pass

## Next
- [ ] Real authentication: wire Supabase Auth (login + per-user roles)
- [ ] Tighten Row Level Security policies in `carshop_schema.sql` once auth exists
- [ ] Optional: assign an owner to a vehicle created standalone (no customer)
