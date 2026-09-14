import { useEffect } from 'react'

// Shared modal shell. Handles backdrop click, Escape to close, and (optionally)
// warning about unsaved changes before closing.
function Modal({ title, subtitle, onClose, children, busy = false, dirty = false, size }) {
  const requestClose = () => {
    if (busy) return
    if (dirty && !window.confirm('יש שינויים שלא נשמרו. לצאת בכל זאת?')) return
    onClose()
  }

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) requestClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busy, dirty])

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && requestClose()}>
      <div className={`modal ${size === 'lg' ? 'modal--lg' : ''}`} role="dialog" aria-modal="true">
        <div className="modal__header">
          <div>
            <h2>{title}</h2>
            {subtitle && <p className="hint">{subtitle}</p>}
          </div>
          <button type="button" className="icon-button" onClick={requestClose} disabled={busy} aria-label="סגור">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export default Modal
