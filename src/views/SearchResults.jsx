import { useEffect, useState } from 'react'
import * as api from '../lib/api'
import { formatKm } from '../lib/format'
import EmptyState from '../components/EmptyState'

// Results for the global search. One tap opens the vehicle.
function SearchResults({ term, onOpenVehicle, onNewCustomer }) {
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch on term change
    setLoading(true)
    api
      .search(term)
      .then((r) => alive && (setResults(r), setError('')))
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [term])

  if (loading) return <div className="view-loading">מחפש...</div>
  if (error) return <div className="view-error"><p>{error}</p></div>

  return (
    <div className="view">
      <h2 className="view-title">תוצאות עבור "{term}"</h2>
      {results.length === 0 ? (
        <EmptyState
          icon="🔍"
          title="לא נמצאו תוצאות"
          hint="נסה מספר רכב, טלפון, שם לקוח או דגם. אולי זה לקוח חדש?"
          actionLabel="+ לקוח חדש"
          onAction={onNewCustomer}
        />
      ) : (
        <div className="result-cards">
          {results.map((v) => (
            <button key={v.id} className="result-card" onClick={() => onOpenVehicle(v.id)}>
              <div className="result-card__main">
                <div className="result-card__title">
                  {v.model} {v.year}
                </div>
                <div className="result-card__owner">{v.customers?.name ?? 'ללא בעלים'}</div>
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
    </div>
  )
}

export default SearchResults
