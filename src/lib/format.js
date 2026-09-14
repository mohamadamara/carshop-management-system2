// Small, consistent formatters used everywhere so money/dates always look the
// same and the employee never has to interpret a raw number.

export function formatCurrency(value) {
  const n = Number(value ?? 0)
  return new Intl.NumberFormat('he-IL', {
    style: 'currency',
    currency: 'ILS',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(n) ? n : 0)
}

export function formatKm(value) {
  if (value === null || value === undefined || value === '') return '—'
  const n = Number(value)
  if (!Number.isFinite(n)) return '—'
  return `${n.toLocaleString('he-IL')} ק״מ`
}

export function formatDate(value) {
  if (!value) return '—'
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('he-IL')
}

export function formatDateTime(value) {
  if (!value) return '—'
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('he-IL')
}

export function todayISO() {
  const d = new Date()
  const off = d.getTimezoneOffset()
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10)
}

export const PAYMENT_METHODS = [
  { value: 'cash', label: 'מזומן' },
  { value: 'card', label: 'כרטיס אשראי' },
  { value: 'transfer', label: 'העברה בנקאית' },
  { value: 'check', label: 'צ׳ק' },
  { value: 'other', label: 'אחר' },
]

export function paymentMethodLabel(value) {
  return PAYMENT_METHODS.find((m) => m.value === value)?.label ?? value
}

export const SERVICE_STATUS = {
  open: { label: 'בטיפול', tone: 'open' },
  completed: { label: 'הושלם', tone: 'done' },
  cancelled: { label: 'בוטל', tone: 'muted' },
}

export function statusLabel(status) {
  return SERVICE_STATUS[status]?.label ?? status
}
