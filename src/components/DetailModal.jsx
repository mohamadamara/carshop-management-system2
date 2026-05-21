function formatCurrency(value) {
  const numericValue = Number(value ?? 0)
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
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
          <h2 id="detail-title">Vehicle Details</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close details modal">
            ×
          </button>
        </div>

        <dl className="detail-grid">
          <div>
            <dt>Code</dt>
            <dd>{vehicle.code}</dd>
          </div>
          <div>
            <dt>Model</dt>
            <dd>{vehicle.model}</dd>
          </div>
          <div>
            <dt>Year</dt>
            <dd>{vehicle.year}</dd>
          </div>
          <div>
            <dt>Price</dt>
            <dd>{formatCurrency(vehicle.price)}</dd>
          </div>
          <div className="detail-grid__full">
            <dt>Description</dt>
            <dd>{vehicle.description || '—'}</dd>
          </div>
          <div className="detail-grid__full">
            <dt>Created At</dt>
            <dd>{formatDateTime(vehicle.created_at)}</dd>
          </div>
        </dl>

        <div className="modal__actions">
          <button type="button" className="btn btn--primary" onClick={onEdit}>
            Edit
          </button>
          <button type="button" className="btn btn--danger" onClick={onDelete}>
            Delete
          </button>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

export default DetailModal
