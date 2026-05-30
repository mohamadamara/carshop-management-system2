function formatCurrency(value) {
  const numericValue = Number(value ?? 0)
  return new Intl.NumberFormat('he-IL', {
    style: 'currency',
    currency: 'ILS',
  }).format(numericValue)
}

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

  const columns = [
    { key: 'code', label: 'קוד מערכת' },
    { key: 'car_number', label: 'מספר רכב' },
    { key: 'model', label: 'דגם' },
    { key: 'year', label: 'שנה' },
    { key: 'price', label: 'מחיר' },
    { key: 'kilometers', label: 'ק״מ' },
    { key: 'client_name', label: 'לקוח' },
    { key: 'client_phone', label: 'טלפון' },
  ]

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
                <td colSpan={10} className="no-results">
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
                  <td>{vehicle.code}</td>
                  <td>{vehicle.car_number}</td>
                  <td>{vehicle.model}</td>
                  <td>{vehicle.year}</td>
                  <td>{formatCurrency(vehicle.price)}</td>
                  <td>{formatKilometers(vehicle.kilometers)}</td>
                  <td>{vehicle.client_name}</td>
                  <td>{vehicle.client_phone}</td>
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
