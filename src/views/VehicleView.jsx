import { useCallback, useEffect, useState } from 'react'
import * as api from '../lib/api'
import { can } from '../lib/roles'
import { formatCurrency, formatDate, formatKm, statusLabel } from '../lib/format'
import EmptyState from '../components/EmptyState'

// Vehicle page. Answers immediately: which car, whose it is, what's its status,
// and the one thing you probably came to do — start a new service.
function VehicleView({ vehicleId, role, refreshKey, onNewService, onOpenService, onEditVehicle, onDeleteVehicle, onShowHistory }) {
  const [vehicle, setVehicle] = useState(null)
  const [services, setServices] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [v, s] = await Promise.all([api.getVehicle(vehicleId), api.getServicesForVehicle(vehicleId)])
      setVehicle(v)
      setServices(s)
      setError('')
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [vehicleId])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch on mount/refresh
    load()
  }, [load, refreshKey])

  if (loading) return <div className="view-loading">טוען רכב...</div>
  if (error) return <div className="view-error"><p>{error}</p></div>
  if (!vehicle) return null

  const openService = services.find((s) => s.status === 'open')
  const currentStatus = openService ? 'בטיפול' : services.length ? 'לא בטיפול כרגע' : 'אין טיפולים'

  return (
    <div className="view">
      {/* Identity card — "I found the car" */}
      <section className="vehicle-hero">
        <div className="vehicle-hero__main">
          <h2>
            {vehicle.model} <span className="muted">{vehicle.year}</span>
          </h2>
          <div className="vehicle-hero__plate">{vehicle.car_number}</div>
          <div className="vehicle-hero__owner">
            בעלים: <strong>{vehicle.customers?.name ?? '—'}</strong>
            {vehicle.customers?.phone && <span className="muted"> · {vehicle.customers.phone}</span>}
          </div>
          <div className="vehicle-hero__meta">
            <span>{formatKm(vehicle.kilometers)}</span>
            <span>קוד: {vehicle.code}</span>
            <span className={`status-pill ${openService ? 'status-pill--open' : 'status-pill--idle'}`}>{currentStatus}</span>
          </div>
        </div>
        <div className="vehicle-hero__actions">
          <button className="btn btn--primary btn--xl" onClick={() => onNewService(vehicle)}>
            + טיפול חדש
          </button>
          {can(role, 'edit') && (
            <button className="btn btn--ghost" onClick={() => onEditVehicle(vehicle)}>
              ערוך רכב
            </button>
          )}
          <button className="btn btn--ghost" onClick={() => onShowHistory(vehicle)}>
            היסטוריית שינויים
          </button>
          {can(role, 'delete') && (
            <button className="btn btn--danger btn--ghost-danger" onClick={() => onDeleteVehicle(vehicle)}>
              מחק רכב
            </button>
          )}
        </div>
      </section>

      {/* Service history — previous visits */}
      <section className="panel">
        <div className="panel__head">
          <h3>היסטוריית טיפולים</h3>
          <span className="count-badge">{services.length}</span>
        </div>

        {services.length === 0 ? (
          <EmptyState
            icon="🧰"
            title="אין טיפולים עדיין"
            hint="לא נוצר טיפול עבור הרכב הזה."
            actionLabel="+ צור טיפול ראשון"
            onAction={() => onNewService(vehicle)}
          />
        ) : (
          <div className="service-list">
            {services.map((s) => (
              <button key={s.id} className="service-row" onClick={() => onOpenService(s.id)}>
                <div className="service-row__left">
                  <span className="service-row__visit">טיפול #{s.visit_number}</span>
                  <span className={`status-pill status-pill--${s.status}`}>{statusLabel(s.status)}</span>
                </div>
                <div className="service-row__mid">
                  <div className="service-row__problem">{s.problem || 'ללא תיאור'}</div>
                  <div className="service-row__date muted">
                    {formatDate(s.service_date)} · {formatKm(s.mileage)}
                  </div>
                </div>
                <div className="service-row__money">
                  <span>{formatCurrency(s.total)}</span>
                  {Number(s.balance) > 0 ? (
                    <span className="due">יתרה {formatCurrency(s.balance)}</span>
                  ) : Number(s.total) > 0 ? (
                    <span className="paid">שולם ✓</span>
                  ) : null}
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default VehicleView
