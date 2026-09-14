import { useEffect, useState } from 'react'
import * as api from '../lib/api'
import { can } from '../lib/roles'
import { formatKm } from '../lib/format'
import EmptyState from '../components/EmptyState'

// Full list of every vehicle in the shop — the old "browse everything" screen.
function AllVehicles({ role, refreshKey, onOpenVehicle, onNewVehicle }) {
  const [vehicles, setVehicles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('')

  useEffect(() => {
    let alive = true
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch on mount/refresh
    setLoading(true)
    api
      .listVehicles()
      .then((v) => alive && (setVehicles(v), setError('')))
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [refreshKey])

  if (loading) return <div className="view-loading">טוען רכבים...</div>
  if (error) return <div className="view-error"><p>{error}</p></div>

  const q = filter.trim().toLowerCase()
  const shown = !q
    ? vehicles
    : vehicles.filter((v) =>
        [v.car_number, v.model, v.code, v.owner_name, v.owner_phone]
          .some((f) => String(f ?? '').toLowerCase().includes(q)),
      )

  return (
    <div className="view">
      <div className="panel__head">
        <h2 className="view-title">כל הרכבים</h2>
        <div className="list-tools">
          <span className="count-badge">{vehicles.length}</span>
          {can(role, 'manageVehicles') && (
            <button className="btn btn--primary btn--small" onClick={onNewVehicle}>
              + רכב חדש
            </button>
          )}
        </div>
      </div>

      {vehicles.length === 0 ? (
        <EmptyState
          icon="🚗"
          title="אין רכבים במערכת"
          hint="הוסף רכב כדי להתחיל."
          actionLabel="+ רכב חדש"
          onAction={onNewVehicle}
        />
      ) : (
        <>
          <input
            className="list-filter"
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="סנן לפי מספר רכב, דגם, שם לקוח..."
          />
          {shown.length === 0 ? (
            <p className="empty-inline">לא נמצאו רכבים התואמים לסינון.</p>
          ) : (
            <div className="result-cards">
              {shown.map((v) => (
                <button key={v.id} className="result-card" onClick={() => onOpenVehicle(v.id)}>
                  <div className="result-card__main">
                    <div className="result-card__title">
                      {v.model} {v.year}
                    </div>
                    <div className="result-card__owner">{v.owner_name ?? 'ללא בעלים'}</div>
                  </div>
                  <div className="result-card__meta">
                    <span>{v.car_number}</span>
                    <span>{formatKm(v.kilometers)}</span>
                  </div>
                  <span className="result-card__go">פתח ›</span>
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default AllVehicles
