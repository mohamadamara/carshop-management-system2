import { useCallback, useState } from 'react'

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

const FIELD_LABELS = {
  code: 'קוד מערכת',
  car_number: 'מספר רכב',
  model: 'דגם',
  year: 'שנה',
  price: 'מחיר',
  kilometers: 'ק״מ',
  client_name: 'שם לקוח',
  client_phone: 'טלפון לקוח',
  description: 'תיאור',
}

function formatFieldValue(field, value) {
  if (value === null || value === undefined || value === '') return '—'
  if (field === 'price') return formatCurrency(value)
  if (field === 'kilometers') return formatKilometers(value)
  return String(value)
}

const OPERATION_LABELS = {
  INSERT: 'נוצר',
  UPDATE: 'עודכן',
  DELETE: 'נמחק',
}

function HistoryEntry({ entry }) {
  const changedFields = (entry.changed_fields ?? []).filter((field) => FIELD_LABELS[field])

  return (
    <li className={`history-entry history-entry--${entry.operation.toLowerCase()}`}>
      <div className="history-entry__head">
        <span className="history-entry__op">{OPERATION_LABELS[entry.operation] ?? entry.operation}</span>
        <span className="history-entry__date">{formatDateTime(entry.changed_at)}</span>
      </div>

      {entry.operation === 'UPDATE' && changedFields.length > 0 && (
        <ul className="history-changes">
          {changedFields.map((field) => (
            <li key={field}>
              <span className="history-changes__field">{FIELD_LABELS[field]}:</span>{' '}
              <span className="history-changes__old">
                {formatFieldValue(field, entry.old_data?.[field])}
              </span>{' '}
              <span className="history-changes__arrow">←</span>{' '}
              <span className="history-changes__new">
                {formatFieldValue(field, entry.new_data?.[field])}
              </span>
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}

function DetailModal({ vehicle, isOpen, onClose, onEdit, onDelete, onLoadHistory }) {
  const [showHistory, setShowHistory] = useState(false)
  const [history, setHistory] = useState([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState('')
  const [trackedKey, setTrackedKey] = useState(null)

  // Reset the history view whenever a different vehicle is opened/closed
  // (React's recommended "adjust state during render" pattern, no effect needed).
  const currentKey = isOpen ? vehicle?.id ?? null : null
  if (currentKey !== trackedKey) {
    setTrackedKey(currentKey)
    setShowHistory(false)
    setHistory([])
    setHistoryError('')
  }

  const loadHistory = useCallback(async () => {
    if (!vehicle || !onLoadHistory) return
    setHistoryLoading(true)
    setHistoryError('')
    try {
      const rows = await onLoadHistory(vehicle.id)
      setHistory(rows)
    } catch (error) {
      setHistoryError(error?.message || 'שגיאה בטעינת ההיסטוריה')
    } finally {
      setHistoryLoading(false)
    }
  }, [vehicle, onLoadHistory])

  const toggleHistory = () => {
    const next = !showHistory
    setShowHistory(next)
    if (next && history.length === 0 && !historyLoading) {
      loadHistory()
    }
  }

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
            <dt>שם לקוח</dt>
            <dd>{vehicle.client_name}</dd>
          </div>
          <div>
            <dt>טלפון לקוח</dt>
            <dd>{vehicle.client_phone}</dd>
          </div>
          <div>
            <dt>מספר רכב</dt>
            <dd>{vehicle.car_number}</dd>
          </div>
          <div>
            <dt>ק״מ</dt>
            <dd>{formatKilometers(vehicle.kilometers)}</dd>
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
            <dt>קוד מערכת</dt>
            <dd>{vehicle.code}</dd>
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

        <div className="history-section">
          <button
            type="button"
            className="btn btn--ghost history-toggle"
            onClick={toggleHistory}
            aria-expanded={showHistory}
          >
            {showHistory ? 'הסתר היסטוריית שינויים' : 'הצג היסטוריית שינויים'}
          </button>

          {showHistory && (
            <div className="history-body">
              {historyLoading && <p className="history-note">טוען היסטוריה...</p>}
              {historyError && <p className="history-note history-note--error">{historyError}</p>}
              {!historyLoading && !historyError && history.length === 0 && (
                <p className="history-note">אין רשומות היסטוריה עדיין.</p>
              )}
              {!historyLoading && !historyError && history.length > 0 && (
                <ul className="history-list">
                  {history.map((entry) => (
                    <HistoryEntry key={entry.id} entry={entry} />
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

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
