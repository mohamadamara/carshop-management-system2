import { useState } from 'react'
import Modal from '../Modal'
import { validateVehicle } from '../../lib/validation'

// Add or edit a vehicle. `customer` (optional) pre-links it to an owner.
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
  const [errors, setErrors] = useState({})
  const [showMore, setShowMore] = useState(false)
  const [dirty, setDirty] = useState(false)

  const set = (k) => (e) => {
    setV((p) => ({ ...p, [k]: e.target.value }))
    setDirty(true)
    if (errors[k]) setErrors((p) => ({ ...p, [k]: '' }))
  }

  const submit = async (e) => {
    e.preventDefault()
    const errs = validateVehicle(v)
    if (Object.keys(errs).length) return setErrors(errs)
    const res = await onSubmit(v)
    if (res?.fieldErrors) setErrors((p) => ({ ...p, ...res.fieldErrors }))
    else setDirty(false)
  }

  return (
    <Modal
      title={mode === 'edit' ? 'עריכת רכב' : 'רכב חדש'}
      subtitle={customer ? `בעלים: ${customer.name}` : 'מלא את פרטי הרכב'}
      onClose={onClose}
      busy={busy}
      dirty={dirty}
    >
      <form className="form-grid" onSubmit={submit}>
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
