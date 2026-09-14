import { useEffect, useState } from 'react'
import Modal from '../Modal'
import * as api from '../../lib/api'
import { formatDateTime } from '../../lib/format'

const FIELD_LABELS = {
  code: 'קוד מערכת',
  car_number: 'מספר רכב',
  model: 'דגם',
  year: 'שנה',
  price: 'מחיר',
  kilometers: 'ק״מ',
  vin: 'מס׳ שלדה',
  engine_number: 'מס׳ מנוע',
  description: 'תיאור',
}
const OPS = { INSERT: 'נוצר', UPDATE: 'עודכן', DELETE: 'נמחק' }

function val(field, v) {
  if (v === null || v === undefined || v === '') return '—'
  return String(v)
}

// Friendly change history for one vehicle.
function HistoryModal({ vehicle, onClose }) {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    api
      .getVehicleHistory(vehicle.id)
      .then((r) => alive && setRows(r))
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [vehicle.id])

  return (
    <Modal title="היסטוריית שינויים" subtitle={`${vehicle.model} · ${vehicle.car_number}`} onClose={onClose}>
      <div className="history-body">
        {loading && <p className="history-note">טוען היסטוריה...</p>}
        {error && <p className="history-note history-note--error">{error}</p>}
        {!loading && !error && rows.length === 0 && <p className="history-note">אין רשומות היסטוריה עדיין.</p>}
        {!loading && !error && rows.length > 0 && (
          <ul className="history-list">
            {rows.map((entry) => {
              const changed = (entry.changed_fields ?? []).filter((f) => FIELD_LABELS[f])
              return (
                <li key={entry.id} className={`history-entry history-entry--${entry.operation.toLowerCase()}`}>
                  <div className="history-entry__head">
                    <span className="history-entry__op">{OPS[entry.operation] ?? entry.operation}</span>
                    <span className="history-entry__date">{formatDateTime(entry.changed_at)}</span>
                  </div>
                  {entry.operation === 'UPDATE' && changed.length > 0 && (
                    <ul className="history-changes">
                      {changed.map((f) => (
                        <li key={f}>
                          <span className="history-changes__field">{FIELD_LABELS[f]}:</span>{' '}
                          <span className="history-changes__old">{val(f, entry.old_data?.[f])}</span>{' '}
                          <span className="history-changes__arrow">←</span>{' '}
                          <span className="history-changes__new">{val(f, entry.new_data?.[f])}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>
      <div className="modal__actions">
        <button className="btn btn--ghost" onClick={onClose}>
          סגור
        </button>
      </div>
    </Modal>
  )
}

export default HistoryModal
