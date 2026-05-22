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
        <h2 id="confirm-title">حذف مركبة</h2>
        <p>
          هل أنت متأكد أنك تريد حذف <strong>{vehicle.model}</strong> ({vehicle.code})؟
        </p>
        <div className="modal__actions">
          <button type="button" className="btn btn--ghost" onClick={onCancel} disabled={isDeleting}>
            إلغاء
          </button>
          <button type="button" className="btn btn--danger" onClick={onConfirm} disabled={isDeleting}>
            {isDeleting ? 'جارٍ الحذف...' : 'حذف المركبة'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ConfirmModal
