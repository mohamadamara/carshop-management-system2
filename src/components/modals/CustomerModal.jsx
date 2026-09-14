import { useState } from 'react'
import Modal from '../Modal'
import { validateVehicle } from '../../lib/validation'

const PHONE = /^05\d-?\d{7}$/

// New customer. Optionally add their first vehicle in the same step so the
// employee doesn't have to think about two separate records.
function CustomerModal({ busy, onClose, onSubmit }) {
  const [c, setC] = useState({ name: '', phone: '', email: '', notes: '' })
  const [addVehicle, setAddVehicle] = useState(false)
  const [v, setV] = useState({ car_number: '', model: '', year: '', code: '', kilometers: '' })
  const [errors, setErrors] = useState({})
  const [showMore, setShowMore] = useState(false)
  const [dirty, setDirty] = useState(false)

  const setCf = (k) => (e) => {
    setC((p) => ({ ...p, [k]: e.target.value }))
    setDirty(true)
    if (errors[k]) setErrors((p) => ({ ...p, [k]: '' }))
  }
  const setVf = (k) => (e) => {
    setV((p) => ({ ...p, [k]: e.target.value }))
    setDirty(true)
    if (errors[k]) setErrors((p) => ({ ...p, [k]: '' }))
  }

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!c.name.trim()) errs.name = 'שם לקוח הוא שדה חובה'
    if (!PHONE.test(c.phone.trim())) errs.phone = 'הכנס מספר טלפון תקין'
    if (addVehicle) Object.assign(errs, validateVehicle(v))
    if (Object.keys(errs).length) return setErrors(errs)

    const res = await onSubmit({ customer: c, vehicle: addVehicle ? v : null })
    if (res?.fieldErrors) setErrors((p) => ({ ...p, ...res.fieldErrors }))
    else setDirty(false)
  }

  return (
    <Modal title="לקוח חדש" subtitle="שם וטלפון זה כל מה שצריך" onClose={onClose} busy={busy} dirty={dirty}>
      <form className="form-grid" onSubmit={submit}>
        <label>
          <span>שם לקוח *</span>
          <input value={c.name} onChange={setCf('name')} disabled={busy} aria-invalid={!!errors.name} />
          {errors.name && <small className="field-error">{errors.name}</small>}
        </label>
        <label>
          <span>טלפון *</span>
          <input value={c.phone} onChange={setCf('phone')} disabled={busy} placeholder="05X-XXXXXXX" aria-invalid={!!errors.phone} />
          {errors.phone && <small className="field-error">{errors.phone}</small>}
        </label>

        <button type="button" className="link-button form-grid__full" onClick={() => setShowMore((s) => !s)}>
          {showMore ? '− פחות פרטים' : '+ פרטים נוספים (אופציונלי)'}
        </button>
        {showMore && (
          <>
            <label>
              <span>אימייל</span>
              <input type="email" value={c.email} onChange={setCf('email')} disabled={busy} />
            </label>
            <label>
              <span>הערה</span>
              <input value={c.notes} onChange={setCf('notes')} disabled={busy} />
            </label>
          </>
        )}

        <div className="form-grid__full inline-toggle">
          <label className="checkbox">
            <input type="checkbox" checked={addVehicle} onChange={(e) => setAddVehicle(e.target.checked)} disabled={busy} />
            <span>הוסף רכב ללקוח עכשיו</span>
          </label>
        </div>

        {addVehicle && (
          <>
            <label>
              <span>מספר רכב *</span>
              <input value={v.car_number} onChange={setVf('car_number')} disabled={busy} aria-invalid={!!errors.car_number} />
              {errors.car_number && <small className="field-error">{errors.car_number}</small>}
            </label>
            <label>
              <span>דגם *</span>
              <input value={v.model} onChange={setVf('model')} disabled={busy} aria-invalid={!!errors.model} />
              {errors.model && <small className="field-error">{errors.model}</small>}
            </label>
            <label>
              <span>שנה *</span>
              <input type="number" value={v.year} onChange={setVf('year')} disabled={busy} aria-invalid={!!errors.year} />
              {errors.year && <small className="field-error">{errors.year}</small>}
            </label>
            <label>
              <span>ק״מ נוכחי</span>
              <input type="number" min="0" value={v.kilometers} onChange={setVf('kilometers')} disabled={busy} aria-invalid={!!errors.kilometers} />
              {errors.kilometers && <small className="field-error">{errors.kilometers}</small>}
            </label>
            <label>
              <span>קוד מערכת *</span>
              <input value={v.code} onChange={setVf('code')} disabled={busy} aria-invalid={!!errors.code} />
              {errors.code && <small className="field-error">{errors.code}</small>}
            </label>
          </>
        )}

        <div className="modal__actions form-grid__full">
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={busy}>
            ביטול
          </button>
          <button type="submit" className="btn btn--primary" disabled={busy}>
            {busy ? 'שומר...' : 'שמור לקוח'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default CustomerModal
