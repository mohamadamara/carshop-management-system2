function ConfirmModal({ vehicle, isOpen, isDeleting, onCancel, onConfirm }) {
  if (!isOpen || !vehicle) return null

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget && !isDeleting) {
      onCancel()
    }
  }

  return (
    <div className="modal-backdrop" onClick={handleBackdropClick}>
      <div className="modal modal--confirm" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
        <h2 id="confirm-title">Delete Vehicle</h2>
        <p>
          Are you sure you want to delete <strong>{vehicle.model}</strong> ({vehicle.code})?
        </p>
        <div className="modal__actions">
          <button type="button" className="btn btn--ghost" onClick={onCancel} disabled={isDeleting}>
            Cancel
          </button>
          <button type="button" className="btn btn--danger" onClick={onConfirm} disabled={isDeleting}>
            {isDeleting ? 'Deleting...' : 'Delete Vehicle'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ConfirmModal
