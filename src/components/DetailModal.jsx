function formatCurrency(value) {
  const numericValue = Number(value ?? 0)
  return new Intl.NumberFormat('he-IL', {
    style: 'currency',
    currency: 'ILS',
  }).format(numericValue)
}

function formatDateTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('he-IL')
}

function formatKilometers(value) {
  const numericValue = Number(value ?? 0)
  return `${numericValue.toLocaleString('he-IL')} ק״מ`
}

function DetailModal({ vehicle, isOpen, onClose, onEdit, onDelete }) {
  if (!isOpen || !vehicle) return null

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget) {
      onClose()
    }
  }

  return (
    <div className="modal-backdrop" onClick={handleBackdropClick}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="detail-title">
        <div className="modal__header">
          <h2 id="detail-title">פרטי רכב</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="סגור חלון פרטים">
            ×
          </button>
        </div>

        <dl className="detail-grid">
          <div>
            <dt>קוד מערכת</dt>
            <dd>{vehicle.code}</dd>
          </div>
          <div>
            <dt>מספר רכב</dt>
            <dd>{vehicle.car_number}</dd>
          </div>
          <div>
            <dt>דגם</dt>
            <dd>{vehicle.model}</dd>
          </div>
          <div>
            <dt>שנה</dt>
            <dd>{vehicle.year}</dd>
          </div>
          <div>
            <dt>מחיר</dt>
            <dd>{formatCurrency(vehicle.price)}</dd>
          </div>
          <div>
            <dt>ק״מ</dt>
            <dd>{formatKilometers(vehicle.kilometers)}</dd>
          </div>
          <div>
            <dt>שם לקוח</dt>
            <dd>{vehicle.client_name}</dd>
          </div>
          <div>
            <dt>טלפון לקוח</dt>
            <dd>{vehicle.client_phone}</dd>
          </div>
          <div className="detail-grid__full">
            <dt>תיאור</dt>
            <dd>{vehicle.description || 'לא סופק תיאור'}</dd>
          </div>
          <div className="detail-grid__full">
            <dt>תאריך הוספה</dt>
            <dd>{formatDateTime(vehicle.created_at)}</dd>
          </div>
        </dl>

        <div className="modal__actions">
          <button type="button" className="btn btn--primary" onClick={onEdit}>
            ערוך
          </button>
          <button type="button" className="btn btn--danger" onClick={onDelete}>
            מחק
          </button>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            סגור
          </button>
        </div>
      </div>
    </div>
  )
}

export default DetailModal
