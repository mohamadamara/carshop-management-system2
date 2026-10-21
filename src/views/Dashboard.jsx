import { useEffect, useState } from 'react'
import * as api from '../lib/api'
import { formatCurrency } from '../lib/format'
import EmptyState from '../components/EmptyState'

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'בוקר טוב'
  if (h < 18) return 'צהריים טובים'
  return 'ערב טוב'
}

// The dashboard answers only one question: "what do I need to know right now?"
function Dashboard({ refreshKey, onOpenVehicle, onShowAllVehicles, onShowDebtors, onNewCustomer, onNewVehicle, onFocusSearch }) {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch on mount/refresh
    setLoading(true)
    api
      .dashboard()
      .then((s) => alive && (setStats(s), setError('')))
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [refreshKey])

  if (loading) return <div className="view-loading">טוען...</div>
  if (error)
    return (
      <div className="view-error">
        <p>{error}</p>
      </div>
    )

  if (stats?.isEmpty) {
    return (
      <div className="view">
        <EmptyState
          icon="👋"
          title="ברוכים הבאים למערכת"
          hint="בואו נתחיל — הוסיפו את הלקוח הראשון או רכב ראשון."
          actionLabel="+ הוסף לקוח ראשון"
          onAction={onNewCustomer}
        />
      </div>
    )
  }

  return (
    <div className="view">
      <div className="dash-greeting">
        <h2>{greeting()} 👋</h2>
        <p className="hint">הנה מצב המוסך כרגע</p>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-card__num">{stats.inService}</div>
          <div className="stat-card__label">רכבים בטיפול</div>
        </div>
        <button
          className={`stat-card stat-card--link ${stats.outstandingCount ? 'stat-card--warn' : ''}`}
          onClick={onShowDebtors}
        >
          <div className="stat-card__num">{stats.outstandingCount}</div>
          <div className="stat-card__label">לקוחות חייבים · הצג ›</div>
          {stats.outstandingTotal > 0 && (
            <div className="stat-card__sub">{formatCurrency(stats.outstandingTotal)}</div>
          )}
        </button>
        <div className="stat-card">
          <div className="stat-card__num">{stats.completedToday}</div>
          <div className="stat-card__label">הושלמו היום</div>
        </div>
        <button className="stat-card stat-card--link" onClick={onShowAllVehicles}>
          <div className="stat-card__num">{stats.vehicleCount}</div>
          <div className="stat-card__label">רכבים · הצג הכל ›</div>
        </button>
      </div>

      <div className="quick-actions">
        <button className="btn btn--primary btn--lg" onClick={onFocusSearch}>
          🔍 חפש רכב / לקוח
        </button>
        <button className="btn btn--ghost btn--lg" onClick={onShowAllVehicles}>
          🚗 כל הרכבים
        </button>
        <button className="btn btn--ghost btn--lg" onClick={onShowDebtors}>
          💰 לקוחות חייבים
        </button>
        <button className="btn btn--ghost btn--lg" onClick={onNewCustomer}>
          + לקוח חדש
        </button>
        <button className="btn btn--ghost btn--lg" onClick={onNewVehicle}>
          + רכב חדש
        </button>
      </div>

      <section className="panel">
        <div className="panel__head">
          <h3>רכבים אחרונים</h3>
          <button className="link-button" onClick={onShowAllVehicles}>
            הצג הכל ›
          </button>
        </div>
        {stats.recentVehicles.length === 0 ? (
          <EmptyState icon="🚗" title="אין רכבים עדיין" hint="הוסף רכב כדי להתחיל." actionLabel="+ רכב חדש" onAction={onNewVehicle} />
        ) : (
          <div className="mini-cards">
            {stats.recentVehicles.map((v) => (
              <button key={v.id} className="mini-card" onClick={() => onOpenVehicle(v.id)}>
                <div className="mini-card__title">
                  {v.model} {v.year}
                </div>
                <div className="mini-card__sub">{v.car_number}</div>
                <div className="mini-card__owner">{v.owner_name ?? '—'}</div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default Dashboard
