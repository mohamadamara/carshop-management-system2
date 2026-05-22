function formatCurrency(value) {
  const numericValue = Number(value ?? 0)
  return new Intl.NumberFormat('ar-IL', {
    style: 'currency',
    currency: 'ILS',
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
        <div className="table-loading">جارٍ تحميل المركبات...</div>
      </section>
    )
  }

  if (loadError) {
    return (
      <section className="table-card table-error">
        <p>فشل في تحميل المركبات: {loadError}</p>
        <button type="button" className="btn btn--primary" onClick={onRetry}>
          إعادة المحاولة
        </button>
      </section>
    )
  }

  if (!totalCount) {
    return (
      <section className="table-card table-empty">
        <p>لا توجد مركبات حالياً. أضف أول مركبة للبدء.</p>
      </section>
    )
  }

  const columns = [
    { key: 'code', label: 'الكود' },
    { key: 'model', label: 'الموديل' },
    { key: 'year', label: 'السنة' },
    { key: 'price', label: 'السعر' },
    { key: 'description', label: 'الوصف' },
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
              <th>الإجراءات</th>
            </tr>
          </thead>
          <tbody>
            {vehicles.length === 0 ? (
              <tr>
                <td colSpan={6} className="no-results">
                  لا توجد مركبات تطابق البحث الحالي.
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
                      تعديل
                    </button>
                    <button type="button" className="btn btn--small btn--danger" onClick={() => onDelete(vehicle)}>
                      حذف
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
