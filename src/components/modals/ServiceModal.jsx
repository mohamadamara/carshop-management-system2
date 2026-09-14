import { useState } from 'react'
import Modal from '../Modal'
import { formatKm, todayISO } from '../../lib/format'

// New service. Customer, vehicle and date are already known — the employee only
// answers "what does the customer need?" and confirms the mileage.
function ServiceModal({ vehicle, customer, lastMileage, busy, onClose, onSubmit }) {
  const suggestedKm = vehicle?.kilometers ?? lastMileage ?? ''
  const [problem, setProblem] = useState('')
  const [mileage, setMileage] = useState(suggestedKm)
  const [date] = useState(todayISO())
  const [dirty, setDirty] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    await onSubmit({ problem, mileage, service_date: date })
    setDirty(false)
  }

  return (
    <Modal title="טיפול חדש" subtitle={`${vehicle?.model} · ${vehicle?.car_number}`} onClose={onClose} busy={busy} dirty={dirty}>
      <form className="form-grid" onSubmit={submit}>
        <div className="prefill form-grid__full">
          <div>
            <span className="prefill__label">לקוח</span>
            <span className="prefill__value">{customer?.name ?? '—'}</span>
          </div>
          <div>
            <span className="prefill__label">רכב</span>
            <span className="prefill__value">
              {vehicle?.model} {vehicle?.year}
            </span>
          </div>
          <div>
            <span className="prefill__label">תאריך</span>
            <span className="prefill__value">{new Date(date).toLocaleDateString('he-IL')}</span>
          </div>
        </div>

        <label className="form-grid__full">
          <span>מה הלקוח צריך? *</span>
          <textarea
            rows={3}
            value={problem}
            onChange={(e) => {
              setProblem(e.target.value)
              setDirty(true)
            }}
            disabled={busy}
            autoFocus
            placeholder="לדוגמה: החלפת בלמים, רעש מהגלגל הקדמי..."
          />
        </label>

        <label>
          <span>ק״מ נוכחי</span>
          <input
            type="number"
            min="0"
            value={mileage}
            onChange={(e) => {
              setMileage(e.target.value)
              setDirty(true)
            }}
            disabled={busy}
          />
          {suggestedKm !== '' && <small className="hint">קריאה קודמת: {formatKm(suggestedKm)}</small>}
        </label>

        <div className="modal__actions form-grid__full">
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={busy}>
            ביטול
          </button>
          <button type="submit" className="btn btn--primary" disabled={busy}>
            {busy ? 'יוצר...' : 'צור טיפול'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default ServiceModal
