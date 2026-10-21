import { useEffect, useState } from 'react'
import * as api from '../lib/api'
import { formatCurrency, formatDate, statusLabel } from '../lib/format'
import EmptyState from '../components/EmptyState'

// Every customer who still owes money, biggest debt first. Each customer shows
// their unpaid visits — tap one to open it and record the payment.
function Debtors({ refreshKey, onOpenService }) {
  const [debtors, setDebtors] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('')

  useEffect(() => {
    let alive = true
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch on mount/refresh
    setLoading(true)
    api
      .listDebtors()
      .then((d) => alive && (setDebtors(d), setError('')))
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [refreshKey])

  if (loading) return <div className="view-loading">טוען חובות...</div>
  if (error) return <div className="view-error"><p>{error}</p></div>

  const totalOwed = debtors.reduce((sum, d) => sum + d.owed, 0)

  const q = filter.trim().toLowerCase()
  const shown = !q
    ? debtors
    : debtors.filter((d) =>
        [d.name, d.phone, ...d.services.flatMap((s) => [s.vehicles?.car_number, s.vehicles?.model])]
          .some((f) => String(f ?? '').toLowerCase().includes(q)),
      )

  return (
    <div className="view">
      <div className="panel__head">
        <h2 className="view-title">לקוחות חייבים</h2>
        <div className="list-tools">
          <span className="count-badge">{debtors.length}</span>
        </div>
      </div>

      {debtors.length === 0 ? (
        <EmptyState icon="✅" title="אין חובות פתוחים" hint="כל הלקוחות שילמו את מלוא הסכום." />
      ) : (
        <>
          <div className="debtors-total">
            <span>סה״כ לגבייה</span>
            <strong>{formatCurrency(totalOwed)}</strong>
          </div>

          <input
            className="list-filter"
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="סנן לפי שם לקוח, טלפון, מספר רכב..."
          />

          {shown.length === 0 ? (
            <p className="empty-inline">לא נמצאו לקוחות התואמים לסינון.</p>
          ) : (
            <div className="debtor-list">
              {shown.map((d) => (
                <section key={d.key} className="panel debtor-card">
                  <div className="debtor-card__head">
                    <div>
                      <div className="debtor-card__name">{d.name ?? 'ללא בעלים'}</div>
                      {d.phone && (
                        <a className="debtor-card__phone" href={`tel:${d.phone}`}>
                          📞 {d.phone}
                        </a>
                      )}
                    </div>
                    <div className="debtor-card__owed">
                      <span className="muted">חייב</span>
                      <strong>{formatCurrency(d.owed)}</strong>
                    </div>
                  </div>

                  <div className="service-list">
                    {d.services.map((s) => (
                      <button key={s.id} className="service-row" onClick={() => onOpenService(s.id)}>
                        <div className="service-row__left">
                          <span className="service-row__visit">טיפול #{s.visit_number}</span>
                          <span className={`status-pill status-pill--${s.status}`}>{statusLabel(s.status)}</span>
                        </div>
                        <div className="service-row__mid">
                          <div className="service-row__problem">
                            {s.vehicles ? `${s.vehicles.model} ${s.vehicles.year} · ${s.vehicles.car_number ?? ''}` : '—'}
                          </div>
                          <div className="service-row__date muted">
                            {formatDate(s.service_date)}
                            {s.problem ? ` · ${s.problem}` : ''}
                          </div>
                        </div>
                        <div className="service-row__money">
                          <span>{formatCurrency(s.total)}</span>
                          {Number(s.paid) > 0 && <span className="paid">שולם {formatCurrency(s.paid)}</span>}
                          <span className="due">יתרה {formatCurrency(s.balance)}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default Debtors
