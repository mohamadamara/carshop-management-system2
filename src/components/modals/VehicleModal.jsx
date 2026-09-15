import { useEffect, useState } from 'react'
import Modal from '../Modal'
import * as api from '../../lib/api'
import { validateVehicle } from '../../lib/validation'

const PHONE = /^05\d-?\d{7}$/

// Add or edit a vehicle, and choose its owner (client). `customer` (optional)
// pre-selects an owner when adding a car for a specific client.
function VehicleModal({ mode = 'add', vehicle, customer, busy, onClose, onSubmit }) {
  const [v, setV] = useState({
    car_number: vehicle?.car_number ?? '',
    model: vehicle?.model ?? '',
    year: vehicle?.year ?? '',
    code: vehicle?.code ?? '',
    kilometers: vehicle?.kilometers ?? '',
    description: vehicle?.description ?? '',
    vin: vehicle?.vin ?? '',
    engine_number: vehicle?.engine_number ?? '',
    price: vehicle?.price ?? '',
  })
  // Owner picker: '' = no owner, '__new__' = create new client, else a customer id.
  const [ownerId, setOwnerId] = useState(
    vehicle?.customer_id ? String(vehicle.customer_id) : customer?.id ? String(customer.id) : '',
  )
  const [newCust, setNewCust] = useState({ name: '', phone: '' })
  const [customers, setCustomers] = useState([])
  const [errors, setErrors] = useState({})
  const [showMore, setShowMore] = useState(false)
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    let alive = true
    api.listCustomers().then((rows) => alive && setCustomers(rows))
    return () => {
      alive = false
    }
  }, [])

  const set = (k) => (e) => {
    setV((p) => ({ ...p, [k]: e.target.value }))
    setDirty(true)
    if (errors[k]) setErrors((p) => ({ ...p, [k]: '' }))
  }

  const setNew = (k) => (e) => {
    setNewCust((p) => ({ ...p, [k]: e.target.value }))
    setDirty(true)
    if (errors[k]) setErrors((p) => ({ ...p, [k]: '' }))
  }

  const submit = async (e) => {
    e.preventDefault()
    const errs = validateVehicle(v)
    if (ownerId === '__new__') {
      if (!newCust.name.trim()) errs.name = 'שם לקוח הוא שדה חובה'
      if (!PHONE.test(newCust.phone.trim())) errs.phone = 'הכנס מספר טלפון תקין'
    }
    if (Object.keys(errs).length) return setErrors(errs)

    const payload = { ...v }
    if (ownerId === '__new__') payload.newCustomer = { name: newCust.name, phone: newCust.phone }
    else payload.customer_id = ownerId || null

    const res = await onSubmit(payload)
    if (res?.fieldErrors) setErrors((p) => ({ ...p, ...res.fieldErrors }))
    else setDirty(false)
  }

  return (
    <Modal
      title={mode === 'edit' ? 'עריכת רכב' : 'רכב חדש'}
      subtitle={mode === 'edit' ? 'עדכן פרטים או שייך לבעלים' : 'מלא את פרטי הרכב ובחר בעלים'}
      onClose={onClose}
      busy={busy}
      dirty={dirty}
    >
      <form className="form-grid" onSubmit={submit}>
        {/* Owner (client) — whose car is this? */}
        <label className="form-grid__full">
          <span>בעלים (לקוח)</span>
          <select
            value={ownerId}
            onChange={(e) => {
              setOwnerId(e.target.value)
              setDirty(true)
            }}
            disabled={busy}
          >
            <option value="">— ללא בעלים —</option>
            {customers.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name}
                {c.phone ? ` · ${c.phone}` : ''}
              </option>
            ))}
            <option value="__new__">+ לקוח חדש...</option>
          </select>
        </label>

        {ownerId === '__new__' && (
          <>
            <label>
              <span>שם לקוח *</span>
              <input value={newCust.name} onChange={setNew('name')} disabled={busy} aria-invalid={!!errors.name} />
              {errors.name && <small className="field-error">{errors.name}</small>}
            </label>
            <label>
              <span>טלפון *</span>
              <input value={newCust.phone} onChange={setNew('phone')} disabled={busy} placeholder="05X-XXXXXXX" aria-invalid={!!errors.phone} />
              {errors.phone && <small className="field-error">{errors.phone}</small>}
            </label>
          </>
        )}

        <label>
          <span>מספר רכב *</span>
          <input value={v.car_number} onChange={set('car_number')} disabled={busy} aria-invalid={!!errors.car_number} />
          {errors.car_number && <small className="field-error">{errors.car_number}</small>}
        </label>
        <label>
          <span>דגם *</span>
          <input value={v.model} onChange={set('model')} disabled={busy} aria-invalid={!!errors.model} />
          {errors.model && <small className="field-error">{errors.model}</small>}
        </label>
        <label>
          <span>שנה *</span>
          <input type="number" value={v.year} onChange={set('year')} disabled={busy} aria-invalid={!!errors.year} />
          {errors.year && <small className="field-error">{errors.year}</small>}
        </label>
        <label>
          <span>ק״מ נוכחי</span>
          <input type="number" min="0" value={v.kilometers} onChange={set('kilometers')} disabled={busy} aria-invalid={!!errors.kilometers} />
          {errors.kilometers && <small className="field-error">{errors.kilometers}</small>}
        </label>
        <label>
          <span>קוד מערכת *</span>
          <input value={v.code} onChange={set('code')} disabled={busy} aria-invalid={!!errors.code} />
          {errors.code && <small className="field-error">{errors.code}</small>}
        </label>
        <label className="form-grid__full">
          <span>תיאור</span>
          <textarea rows={2} value={v.description} onChange={set('description')} disabled={busy} />
        </label>

        <button type="button" className="link-button form-grid__full" onClick={() => setShowMore((s) => !s)}>
          {showMore ? '− פחות פרטים' : '+ פרטים נוספים (אופציונלי)'}
        </button>

        {showMore && (
          <>
            <label>
              <span>מס׳ שלדה (VIN)</span>
              <input value={v.vin} onChange={set('vin')} disabled={busy} />
            </label>
            <label>
              <span>מס׳ מנוע</span>
              <input value={v.engine_number} onChange={set('engine_number')} disabled={busy} />
            </label>
            <label>
              <span>מחיר רכב</span>
              <input type="number" step="0.01" value={v.price} onChange={set('price')} disabled={busy} />
            </label>
          </>
        )}

        <div className="modal__actions form-grid__full">
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={busy}>
            ביטול
          </button>
          <button type="submit" className="btn btn--primary" disabled={busy}>
            {busy ? 'שומר...' : mode === 'edit' ? 'שמור שינויים' : 'הוסף רכב'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default VehicleModal
