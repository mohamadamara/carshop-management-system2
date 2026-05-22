function formatCurrency(value) {
  const numericValue = Number(value ?? 0)
  return new Intl.NumberFormat('ar-IL', {
    style: 'currency',
    currency: 'ILS',
  }).format(numericValue)
}

function formatDateTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString()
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
          <h2 id="detail-title">تفاصيل المركبة</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="إغلاق نافذة التفاصيل">
            ×
          </button>
        </div>

        <dl className="detail-grid">
          <div>
            <dt>الكود</dt>
            <dd>{vehicle.code}</dd>
          </div>
          <div>
            <dt>الموديل</dt>
            <dd>{vehicle.model}</dd>
          </div>
          <div>
            <dt>السنة</dt>
            <dd>{vehicle.year}</dd>
          </div>
          <div>
            <dt>السعر</dt>
            <dd>{formatCurrency(vehicle.price)}</dd>
          </div>
          <div className="detail-grid__full">
            <dt>الوصف</dt>
            <dd>{vehicle.description || '—'}</dd>
          </div>
          <div className="detail-grid__full">
            <dt>تاريخ الإنشاء</dt>
            <dd>{formatDateTime(vehicle.created_at)}</dd>
          </div>
        </dl>

        <div className="modal__actions">
          <button type="button" className="btn btn--primary" onClick={onEdit}>
            تعديل
          </button>
          <button type="button" className="btn btn--danger" onClick={onDelete}>
            حذف
          </button>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            إغلاق
          </button>
        </div>
      </div>
    </div>
  )
}

export default DetailModal
