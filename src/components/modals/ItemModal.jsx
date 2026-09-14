import { useState } from 'react'
import Modal from '../Modal'
import { formatCurrency } from '../../lib/format'

// Add a service performed or a part used. The line total is shown live; the
// database recalculates the whole visit automatically.
function ItemModal({ kind = 'service', busy, onClose, onSubmit }) {
  const [name, setName] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [unitPrice, setUnitPrice] = useState('')
  const [errors, setErrors] = useState({})
  const [dirty, setDirty] = useState(false)

  const isPart = kind === 'part'
  const lineTotal = (Number(quantity) || 0) * (Number(unitPrice) || 0)

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!name.trim()) errs.name = isPart ? 'שם החלק הוא שדה חובה' : 'שם השירות הוא שדה חובה'
    if (!(Number(quantity) > 0)) errs.quantity = 'כמות חייבת להיות גדולה מ־0'
    if (!(Number(unitPrice) >= 0) || unitPrice === '') errs.unitPrice = 'הכנס מחיר תקין'
    if (Object.keys(errs).length) return setErrors(errs)
    await onSubmit({ kind, name, quantity, unit_price: unitPrice })
    setDirty(false)
  }

  const change = (setter, key) => (e) => {
    setter(e.target.value)
    setDirty(true)
    if (errors[key]) setErrors((p) => ({ ...p, [key]: '' }))
  }

  return (
    <Modal title={isPart ? 'הוספת חלק' : 'הוספת שירות'} onClose={onClose} busy={busy} dirty={dirty}>
      <form className="form-grid" onSubmit={submit}>
        <label className="form-grid__full">
          <span>{isPart ? 'שם החלק *' : 'שם השירות *'}</span>
          <input value={name} onChange={change(setName, 'name')} disabled={busy} autoFocus aria-invalid={!!errors.name}
            placeholder={isPart ? 'לדוגמה: רפידות בלם קדמיות' : 'לדוגמה: החלפת שמן'} />
          {errors.name && <small className="field-error">{errors.name}</small>}
        </label>
        <label>
          <span>כמות *</span>
          <input type="number" min="0" step="1" value={quantity} onChange={change(setQuantity, 'quantity')} disabled={busy} aria-invalid={!!errors.quantity} />
          {errors.quantity && <small className="field-error">{errors.quantity}</small>}
        </label>
        <label>
          <span>מחיר ליחידה *</span>
          <input type="number" min="0" step="0.01" value={unitPrice} onChange={change(setUnitPrice, 'unitPrice')} disabled={busy} aria-invalid={!!errors.unitPrice} />
          {errors.unitPrice && <small className="field-error">{errors.unitPrice}</small>}
        </label>

        <div className="form-grid__full line-preview">
          <span>סכום שורה</span>
          <strong>{formatCurrency(lineTotal)}</strong>
        </div>

        <div className="modal__actions form-grid__full">
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={busy}>
            ביטול
          </button>
          <button type="submit" className="btn btn--primary" disabled={busy}>
            {busy ? 'מוסיף...' : 'הוסף'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default ItemModal
