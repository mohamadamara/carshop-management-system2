// Data layer. Every function here talks to Supabase and hands the UI simple,
// ready-to-show objects. Errors come back as friendly Hebrew messages that tell
// the employee what to do — never a raw database error.

import { isSupabaseConfigured, supabase } from './supabase'

const NOT_CONFIGURED =
  'המערכת לא מחוברת למסד הנתונים. יש להגדיר את פרטי Supabase בקובץ .env ולהפעיל מחדש.'

function ensure() {
  if (!isSupabaseConfigured || !supabase) {
    const err = new Error(NOT_CONFIGURED)
    err.code = 'NOT_CONFIGURED'
    throw err
  }
}

// Turn a raw Supabase/Postgres error into something a shop employee understands.
function friendly(error, fallback) {
  const raw = (error?.message || '').toLowerCase()
  if (raw.includes('failed to fetch')) {
    return 'אין חיבור לשרת. בדוק את חיבור האינטרנט ונסה שוב.'
  }
  if (raw.includes('permission') || raw.includes('row-level security') || raw.includes('policy')) {
    return 'אין הרשאה לבצע את הפעולה. פנה למנהל המערכת.'
  }
  if (raw.includes('foreign key')) {
    return 'לא ניתן לשמור — הרשומה המקושרת לא נמצאה. נסה לבחור מחדש.'
  }
  if (raw.includes('relation') && (raw.includes('customers') || raw.includes('services') || raw.includes('payments'))) {
    return 'טבלאות המערכת חסרות. הרץ את carshop_schema.sql בעורך ה־SQL של Supabase.'
  }
  return fallback || error?.message || 'משהו השתבש. נסה שוב.'
}

function wrap(error, fallback) {
  const e = new Error(friendly(error, fallback))
  e.original = error
  return e
}

// Two ways to read a vehicle:
//  RICH — includes the new customer link (needs carshop_schema.sql).
//  BASE — only the original columns that always exist, so pre-existing vehicles
//         still load even before the new schema is applied.
const VEHICLE_RICH =
  'id, code, car_number, model, year, price, kilometers, vin, engine_number, description, customer_id, client_name, client_phone, customers ( id, name, phone, email )'
const VEHICLE_BASE =
  'id, code, car_number, model, year, price, kilometers, description, client_name, client_phone, created_at'

// Give every vehicle a consistent owner_name / owner_phone: prefer the linked
// customer, fall back to the original client_name/client_phone on the row.
function normalizeVehicle(v) {
  if (!v) return v
  return {
    ...v,
    owner_name: v.customers?.name || v.client_name || null,
    owner_phone: v.customers?.phone || v.client_phone || null,
  }
}

// Run a vehicles query, trying RICH first and falling back to BASE so old data
// shows up whether or not the new schema has been applied yet.
async function queryVehicles({ orRich, orBase, limit } = {}) {
  const run = (cols, orClause) => {
    let q = supabase.from('vehicles').select(cols).order('created_at', { ascending: false })
    if (orClause) q = q.or(orClause)
    if (limit) q = q.limit(limit)
    return q
  }
  let { data, error } = await run(VEHICLE_RICH, orRich)
  if (error) ({ data, error } = await run(VEHICLE_BASE, orBase))
  if (error) throw wrap(error, 'טעינת הרכבים נכשלה')
  return (data ?? []).map(normalizeVehicle)
}

// Every vehicle in the shop (the "All Vehicles" browse screen).
export async function listVehicles() {
  ensure()
  return queryVehicles()
}

// ---------------------------------------------------------------------------
// Connection check (for the status indicator)
// ---------------------------------------------------------------------------
export async function ping() {
  ensure()
  const { error } = await supabase.from('vehicles').select('id').limit(1)
  if (error) throw wrap(error, 'החיבור נכשל')
  return true
}

// ---------------------------------------------------------------------------
// Search — the fastest thing in the app. Looks across car number, phone,
// customer name, model, code and VIN in one go.
// ---------------------------------------------------------------------------
export async function search(term) {
  ensure()
  const q = String(term ?? '').trim()
  if (!q) return []

  const like = `%${q}%`

  // Primary search across vehicle columns + the owner name/phone stored on the
  // row (covers pre-existing data). RICH also searches VIN; BASE is the fallback.
  const main = await queryVehicles({
    orRich: `car_number.ilike.${like},model.ilike.${like},code.ilike.${like},vin.ilike.${like},client_name.ilike.${like},client_phone.ilike.${like}`,
    orBase: `car_number.ilike.${like},model.ilike.${like},code.ilike.${like},client_name.ilike.${like},client_phone.ilike.${like}`,
    limit: 50,
  })

  // Best-effort: also match vehicles by their LINKED customer (new data). If the
  // customers relationship isn't there yet, just skip it.
  let byCustomer = []
  try {
    const r = await supabase
      .from('vehicles')
      .select(VEHICLE_RICH)
      .or(`name.ilike.${like},phone.ilike.${like}`, { foreignTable: 'customers' })
      .limit(50)
    if (!r.error) byCustomer = (r.data ?? []).map(normalizeVehicle)
  } catch {
    /* ignore — relationship not available */
  }

  const map = new Map()
  ;[...main, ...byCustomer].forEach((v) => map.set(v.id, v))
  return [...map.values()]
}

// ---------------------------------------------------------------------------
// Debtors — customers who still owe money. A visit is owed when its balance is
// above zero and it wasn't cancelled (open OR completed-but-unpaid both count).
// Visits are grouped per customer so each person appears once with their total.
// ---------------------------------------------------------------------------
export async function listDebtors() {
  ensure()
  const { data, error } = await supabase
    .from('services')
    .select(
      'id, visit_number, status, problem, service_date, total, paid, balance, vehicles ( id, code, car_number, model, year, client_name, client_phone, customers ( id, name, phone ) )',
    )
    .gt('balance', 0)
    .neq('status', 'cancelled')
    .order('service_date', { ascending: true })
  if (error) throw wrap(error, 'טעינת החובות נכשלה')

  const groups = new Map()
  for (const s of data ?? []) {
    const v = s.vehicles
    const c = v?.customers
    const name = c?.name || v?.client_name || null
    const phone = c?.phone || v?.client_phone || null
    // Linked customer first, then the name/phone stored on the car, and finally
    // the car itself for vehicles that have no owner at all.
    const key = c?.id ? `c:${c.id}` : name || phone ? `n:${name ?? ''}|${phone ?? ''}` : `v:${v?.id ?? s.id}`

    if (!groups.has(key)) groups.set(key, { key, customerId: c?.id ?? null, name, phone, owed: 0, services: [] })
    const g = groups.get(key)
    g.owed += Number(s.balance || 0)
    g.services.push(s)
  }

  return [...groups.values()].sort((a, b) => b.owed - a.owed)
}

// ---------------------------------------------------------------------------
// Dashboard summary
// ---------------------------------------------------------------------------
export async function dashboard() {
  ensure()
  const today = new Date()
  const off = today.getTimezoneOffset()
  const todayStr = new Date(today.getTime() - off * 60000).toISOString().slice(0, 10)

  const [openRes, debtors, doneRes, recentVehicles, vehicleCountRes, custRes] = await Promise.all([
    supabase.from('services').select('id', { count: 'exact', head: true }).eq('status', 'open'),
    // Same source as the debtors screen, so the card and the list always agree.
    listDebtors().catch(() => []),
    supabase.from('services').select('id', { count: 'exact', head: true }).eq('status', 'completed').eq('service_date', todayStr),
    queryVehicles({ limit: 6 }),
    supabase.from('vehicles').select('id', { count: 'exact', head: true }),
    supabase.from('customers').select('id', { count: 'exact', head: true }),
  ])

  const outstandingTotal = debtors.reduce((sum, d) => sum + d.owed, 0)
  const vehicleCount = vehicleCountRes.count ?? 0

  return {
    inService: openRes.count ?? 0,
    outstandingCount: debtors.length, // number of customers who owe money
    outstandingTotal,
    completedToday: doneRes.count ?? 0,
    recentVehicles,
    vehicleCount,
    customerCount: custRes.count ?? 0,
    // Only truly empty when there are no vehicles AND no customers.
    isEmpty: vehicleCount === 0 && (custRes.count ?? 0) === 0 && recentVehicles.length === 0,
  }
}

// ---------------------------------------------------------------------------
// Customers
// ---------------------------------------------------------------------------
export async function createCustomer({ name, phone, email, notes }) {
  ensure()
  const { data, error } = await supabase
    .from('customers')
    .insert([{ name: name.trim(), phone: phone.trim(), email: email?.trim() || null, notes: notes?.trim() || null }])
    .select()
    .single()
  if (error) throw wrap(error, 'שמירת הלקוח נכשלה')
  return data
}

// All customers, for the owner picker. Returns [] if the customers table isn't
// there yet (so the vehicle form still works before the schema is applied).
export async function listCustomers() {
  ensure()
  const { data, error } = await supabase
    .from('customers')
    .select('id, name, phone')
    .order('name', { ascending: true })
  if (error) return []
  return data ?? []
}

// ---------------------------------------------------------------------------
// Vehicles
// ---------------------------------------------------------------------------
export async function getVehicle(id) {
  ensure()
  let { data, error } = await supabase.from('vehicles').select(VEHICLE_RICH).eq('id', id).single()
  if (error) {
    ;({ data, error } = await supabase.from('vehicles').select(VEHICLE_BASE).eq('id', id).single())
    if (error) throw wrap(error, 'טעינת הרכב נכשלה')
  }
  return normalizeVehicle(data)
}

// Note: the vehicle `code` is a plain, reusable field — many vehicles may share
// the same code. Each vehicle is identified only by its unique `id`, so there is
// deliberately no uniqueness check here (and no UNIQUE constraint on the column).

export async function createVehicle(payload) {
  ensure()
  const { data, error } = await supabase
    .from('vehicles')
    .insert([cleanVehicle(payload)])
    .select()
    .single()
  if (error) throw wrap(error, 'שמירת הרכב נכשלה')
  return data
}

export async function updateVehicle(id, payload) {
  ensure()
  const { error } = await supabase.from('vehicles').update(cleanVehicle(payload)).eq('id', id)
  if (error) throw wrap(error, 'עדכון הרכב נכשל')
}

export async function deleteVehicle(id) {
  ensure()
  const { error } = await supabase.from('vehicles').delete().eq('id', id)
  if (error) throw wrap(error, 'מחיקת הרכב נכשלה')
}

function cleanVehicle(p) {
  const out = {
    code: p.code.trim(),
    car_number: p.car_number.trim(),
    model: p.model.trim(),
    year: Number(p.year),
    kilometers: p.kilometers === '' || p.kilometers == null ? null : Number(p.kilometers),
    description: p.description?.trim() || null,
    vin: p.vin?.trim() || null,
    engine_number: p.engine_number?.trim() || null,
  }
  // Set the owner whenever it's provided — including null, so an owner can be
  // assigned, reassigned, or cleared.
  if ('customer_id' in p) out.customer_id = p.customer_id ? Number(p.customer_id) : null
  // Price is optional (repair shop). Always send an explicit value so the insert
  // never omits the column and relies on the DB default; null is now allowed.
  out.price = p.price === '' || p.price == null ? null : Number(p.price)
  return out
}

// ---------------------------------------------------------------------------
// Services
// ---------------------------------------------------------------------------
export async function getServicesForVehicle(vehicleId) {
  ensure()
  const { data, error } = await supabase
    .from('services')
    .select('id, visit_number, status, problem, mileage, service_date, total, paid, balance, created_at')
    .eq('vehicle_id', vehicleId)
    .order('created_at', { ascending: false })
  if (error) throw wrap(error, 'טעינת הטיפולים נכשלה')
  return data ?? []
}

export async function getService(id) {
  ensure()
  const { data, error } = await supabase
    .from('services')
    .select(
      'id, vehicle_id, visit_number, status, problem, mileage, service_date, employee, notes, technician_notes, reference, total, paid, balance, created_at, vehicles ( id, code, car_number, model, year, customers ( id, name, phone ) )',
    )
    .eq('id', id)
    .single()
  if (error) throw wrap(error, 'טעינת הטיפול נכשלה')
  return data
}

export async function createService(payload) {
  ensure()
  const row = {
    vehicle_id: Number(payload.vehicle_id),
    problem: payload.problem?.trim() || null,
    mileage: payload.mileage === '' || payload.mileage == null ? null : Number(payload.mileage),
    service_date: payload.service_date,
    employee: payload.employee?.trim() || null,
    notes: payload.notes?.trim() || null,
  }
  const { data, error } = await supabase.from('services').insert([row]).select().single()
  if (error) throw wrap(error, 'יצירת הטיפול נכשלה')

  // If a higher mileage was recorded, gently update the vehicle's current km.
  if (row.mileage != null) {
    await supabase
      .from('vehicles')
      .update({ kilometers: row.mileage })
      .eq('id', row.vehicle_id)
      .lt('kilometers', row.mileage)
  }
  return data
}

export async function updateServiceStatus(id, status) {
  ensure()
  const { error } = await supabase.from('services').update({ status }).eq('id', id)
  if (error) throw wrap(error, 'עדכון הסטטוס נכשל')
}

export async function updateService(id, patch) {
  ensure()
  const { error } = await supabase.from('services').update(patch).eq('id', id)
  if (error) throw wrap(error, 'עדכון הטיפול נכשל')
}

// ---------------------------------------------------------------------------
// Service items (services performed + parts)
// ---------------------------------------------------------------------------
export async function getServiceItems(serviceId) {
  ensure()
  const { data, error } = await supabase
    .from('service_items')
    .select('id, kind, name, quantity, unit_price, line_total, created_at')
    .eq('service_id', serviceId)
    .order('created_at', { ascending: true })
  if (error) throw wrap(error, 'טעינת השירותים נכשלה')
  return data ?? []
}

export async function addServiceItem(serviceId, { kind, name, quantity, unit_price }) {
  ensure()
  const { error } = await supabase.from('service_items').insert([
    {
      service_id: Number(serviceId),
      kind,
      name: name.trim(),
      quantity: Number(quantity),
      unit_price: Number(unit_price),
    },
  ])
  if (error) throw wrap(error, 'הוספת השורה נכשלה')
}

export async function deleteServiceItem(id) {
  ensure()
  const { error } = await supabase.from('service_items').delete().eq('id', id)
  if (error) throw wrap(error, 'מחיקת השורה נכשלה')
}

// ---------------------------------------------------------------------------
// Payments
// ---------------------------------------------------------------------------
export async function getPayments(serviceId) {
  ensure()
  const { data, error } = await supabase
    .from('payments')
    .select('id, amount, method, reference, paid_at')
    .eq('service_id', serviceId)
    .order('paid_at', { ascending: false })
  if (error) throw wrap(error, 'טעינת התשלומים נכשלה')
  return data ?? []
}

export async function addPayment(serviceId, { amount, method, reference }) {
  ensure()
  const { error } = await supabase.from('payments').insert([
    {
      service_id: Number(serviceId),
      amount: Number(amount),
      method,
      reference: reference?.trim() || null,
    },
  ])
  if (error) throw wrap(error, 'שמירת התשלום נכשלה')
}

export async function deletePayment(id) {
  ensure()
  const { error } = await supabase.from('payments').delete().eq('id', id)
  if (error) throw wrap(error, 'מחיקת התשלום נכשלה')
}

// ---------------------------------------------------------------------------
// Vehicle change history (audit) — optional table.
// ---------------------------------------------------------------------------
export async function getVehicleHistory(vehicleId) {
  ensure()
  const { data, error } = await supabase
    .from('vehicle_history')
    .select('id, operation, changed_at, changed_fields, old_data, new_data')
    .eq('vehicle_id', vehicleId)
    .order('changed_at', { ascending: false })
  if (error) {
    if ((error.message || '').toLowerCase().includes('vehicle_history')) {
      throw new Error('היסטוריית שינויים אינה מופעלת. הרץ את history_schema.sql ב־Supabase.')
    }
    throw wrap(error, 'טעינת ההיסטוריה נכשלה')
  }
  return data ?? []
}
