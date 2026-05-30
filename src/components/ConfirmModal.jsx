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
        <h2 id="confirm-title">מחיקת רכב?</h2>
        <p>
          {vehicle.model} ({vehicle.code}) יימחק לצמיתות מהמסד נתונים. פעולה זו אינה ניתנת לביטול.
        </p>
        <div className="modal__actions">
          <button type="button" className="btn btn--ghost" onClick={onCancel} disabled={isDeleting}>
            ביטול
          </button>
          <button type="button" className="btn btn--danger" onClick={onConfirm} disabled={isDeleting}>
            {isDeleting ? 'מוחק...' : 'כן, מחק'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ConfirmModal
