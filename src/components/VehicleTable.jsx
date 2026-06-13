
import { useEffect, useState } from 'react'

function formatKilometers(value) {
  const numericValue = Number(value ?? 0)
  return `${numericValue.toLocaleString('he-IL')} ק״מ`
}

function truncateDescription(value) {
  if (!value) return '—'
  return value.length > 60 ? `${value.slice(0, 60)}...` : value
}

function SortIndicator({ active, direction }) {
  if (!active) return <span className="sort-indicator">↕</span>
  return <span className="sort-indicator">{direction === 'asc' ? '↑' : '↓'}</span>
}

function VehicleTable({
  vehicles,
  totalCount,
  selectedId,
  sort,
  isLoading,
  loadError,
  onSort,
  onSelect,
  onDoubleClick,
  onEdit,
  onDelete,
  onRetry,
}) {
  if (isLoading) {
    return (
      <section className="table-card">
        <div className="table-loading">טוען רכבים...</div>
      </section>
    )
  }

  if (loadError) {
    return (
      <section className="table-card table-error">
        <p>שגיאה בטעינת הרכבים: {loadError}</p>
        <button type="button" className="btn btn--primary" onClick={onRetry}>
          רענן
        </button>
      </section>
    )
  }

  if (!totalCount) {
    return (
      <section className="table-card table-empty">
        <p>אין רכבים במלאי</p>
        <small>לחץ על 'הוסף רכב' כדי להתחיל</small>
      </section>
    )
  }

  const [isMobile, setIsMobile] = useState(window.innerWidth < 768)

  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < 768)
    window.addEventListener('resize', handler)
    return () => window.removeEventListener('resize', handler)
  }, [])

  const columns = [
    { key: 'client_name', label: 'שם לקוח' },
    { key: 'client_phone', label: 'טלפון לקוח' },
    { key: 'car_number', label: 'מספר רכב' },
    { key: 'kilometers', label: 'ק״מ' },
    { key: 'model', label: 'דגם' },
    { key: 'year', label: 'שנה' },
    { key: 'code', label: 'קוד מערכת' },
    { key: 'description', label: 'תיאור' },
  ]

  if (isMobile) {
    return (
      <section className="table-card">
        <div className="vehicle-cards">
          {vehicles.length === 0 ? (
            <div className="table-empty">
              <p>לא נמצאו רכבים התואמים לחיפוש</p>
              <small>נסה מילת חיפוש אחרת</small>
            </div>
          ) : (
            vehicles.map((vehicle) => (
              <div
                key={vehicle.id}
                className={`vehicle-card ${selectedId === vehicle.id ? 'selected' : ''}`}
                onClick={() => onSelect(vehicle)}
                onDoubleClick={() => onDoubleClick(vehicle)}
              >
                <div className="vc-header">
                  <div className="vc-name">{vehicle.client_name}</div>
                  <div className="vc-code">{vehicle.code}</div>
                </div>
                <div className="vc-row">
                  <span className="vc-label">מספר רכב</span>
                  <span className="vc-value">{vehicle.car_number}</span>
                </div>
                <div className="vc-row">
                  <span className="vc-label">דגם</span>
                  <span className="vc-value">
                    {vehicle.model} {vehicle.year}
                  </span>
                </div>
                <div className="vc-row">
                  <span className="vc-label">ק״מ</span>
                  <span className="vc-value">{formatKilometers(vehicle.kilometers)}</span>
                </div>
                <div className="vc-row">
                  <span className="vc-label">טלפון</span>
                  <span className="vc-value">{vehicle.client_phone}</span>
                </div>
                {vehicle.description && <div className="vc-desc">{vehicle.description}</div>}
                <div className="vc-actions">
                  <button
                    type="button"
                    className="btn btn--ghost btn--small"
                    onClick={(event) => {
                      event.stopPropagation()
                      onEdit(vehicle)
                    }}
                  >
                    ערוך
                  </button>
                  <button
                    type="button"
                    className="btn btn--danger btn--small"
                    onClick={(event) => {
                      event.stopPropagation()
                      onDelete(vehicle)
                    }}
                  >
                    מחק
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
        <div className="hint">לחץ פעמיים על שורה לצפייה בפרטים</div>
      </section>
    )
  }

  return (
    <section className="table-card">
      <div className="table-wrap">
        <table className="vehicle-table">
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column.key}>
                  <button type="button" className="th-button" onClick={() => onSort(column.key)}>
                    {column.label}
                    <SortIndicator active={sort.key === column.key} direction={sort.direction} />
                  </button>
                </th>
              ))}
              <th>פעולות</th>
            </tr>
          </thead>
          <tbody>
            {vehicles.length === 0 ? (
              <tr>
                <td colSpan={9} className="no-results">
                  <p>לא נמצאו רכבים התואמים לחיפוש</p>
                  <small>נסה מילת חיפוש אחרת</small>
                </td>
              </tr>
            ) : (
              vehicles.map((vehicle) => (
                <tr
                  key={vehicle.id}
                  className={selectedId === vehicle.id ? 'selected' : ''}
                  onClick={() => onSelect(vehicle)}
                  onDoubleClick={() => onDoubleClick(vehicle)}
                >
                  <td>{vehicle.client_name}</td>
                  <td>{vehicle.client_phone}</td>
                  <td>{vehicle.car_number}</td>
                  <td>{formatKilometers(vehicle.kilometers)}</td>
                  <td>{vehicle.model}</td>
                  <td>{vehicle.year}</td>
                  <td>{vehicle.code}</td>
                  <td>{truncateDescription(vehicle.description)}</td>
                  <td className="actions-cell">
                    <button type="button" className="btn btn--small" onClick={() => onEdit(vehicle)}>
                      ערוך
                    </button>
                    <button type="button" className="btn btn--small btn--danger" onClick={() => onDelete(vehicle)}>
                      מחק
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="hint">לחץ פעמיים על שורה לצפייה בפרטים</div>
    </section>
  )
}

export default VehicleTable
