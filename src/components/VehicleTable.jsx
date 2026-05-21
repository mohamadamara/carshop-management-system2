function formatCurrency(value) {
  const numericValue = Number(value ?? 0)
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(numericValue)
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
        <div className="table-loading">Loading vehicles...</div>
      </section>
    )
  }

  if (loadError) {
    return (
      <section className="table-card table-error">
        <p>Failed to load vehicles: {loadError}</p>
        <button type="button" className="btn btn--primary" onClick={onRetry}>
          Retry
        </button>
      </section>
    )
  }

  if (!totalCount) {
    return (
      <section className="table-card table-empty">
        <p>No vehicles available. Add your first vehicle to get started.</p>
      </section>
    )
  }

  const columns = [
    { key: 'code', label: 'Code' },
    { key: 'model', label: 'Model' },
    { key: 'year', label: 'Year' },
    { key: 'price', label: 'Price' },
    { key: 'description', label: 'Description' },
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
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {vehicles.length === 0 ? (
              <tr>
                <td colSpan={6} className="no-results">
                  No vehicles match the current search.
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
                  <td>{vehicle.model}</td>
                  <td>{vehicle.year}</td>
                  <td>{formatCurrency(vehicle.price)}</td>
                  <td title={vehicle.description || ''}>{truncateDescription(vehicle.description)}</td>
                  <td className="actions-cell">
                    <button type="button" className="btn btn--small" onClick={() => onEdit(vehicle)}>
                      Edit
                    </button>
                    <button type="button" className="btn btn--small btn--danger" onClick={() => onDelete(vehicle)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default VehicleTable
