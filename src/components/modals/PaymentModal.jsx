import { useState } from 'react'
import Modal from '../Modal'
import { formatCurrency, PAYMENT_METHODS } from '../../lib/format'

// Record a payment. Pre-fills the remaining balance so "pay in full" is one tap.
function PaymentModal({ balance = 0, busy, onClose, onSubmit }) {
  const [amount, setAmount] = useState(balance > 0 ? String(balance) : '')
  const [method, setMethod] = useState('cash')
  const [reference, setReference] = useState('')
  const [showRef, setShowRef] = useState(false)
  const [error, setError] = useState('')
  const [dirty, setDirty] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!(Number(amount) > 0)) return setError('הכנס סכום תקין')
    await onSubmit({ amount, method, reference })
    setDirty(false)
  }

  return (
    <Modal title="תשלום חדש" subtitle={balance > 0 ? `יתרה לתשלום: ${formatCurrency(balance)}` : undefined} onClose={onClose} busy={busy} dirty={dirty}>
      <form className="form-grid" onSubmit={submit}>
        <label>
          <span>סכום *</span>
          <input
            type="number"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value)
              setDirty(true)
              if (error) setError('')
            }}
            disabled={busy}
            autoFocus
            aria-invalid={!!error}
          />
          {error && <small className="field-error">{error}</small>}
        </label>
        <label>
          <span>אמצעי תשלום</span>
          <select value={method} onChange={(e) => setMethod(e.target.value)} disabled={busy}>
            {PAYMENT_METHODS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </label>

        {balance > 0 && (
          <button type="button" className="link-button form-grid__full" onClick={() => setAmount(String(balance))}>
            שלם את מלוא היתרה ({formatCurrency(balance)})
          </button>
        )}

        <button type="button" className="link-button form-grid__full" onClick={() => setShowRef((s) => !s)}>
          {showRef ? '− הסתר' : '+ מספר אסמכתא (אופציונלי)'}
        </button>
        {showRef && (
          <label className="form-grid__full">
            <span>אסמכתא</span>
            <input value={reference} onChange={(e) => setReference(e.target.value)} disabled={busy} />
          </label>
        )}

        <div className="modal__actions form-grid__full">
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={busy}>
            ביטול
          </button>
          <button type="submit" className="btn btn--primary" disabled={busy}>
            {busy ? 'שומר...' : 'שמור תשלום'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default PaymentModal
