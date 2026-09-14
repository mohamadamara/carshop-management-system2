import { useEffect, useMemo, useState } from 'react'
import './App.css'
import ConfirmModal from './components/ConfirmModal'
import DetailModal from './components/DetailModal'
import FormModal from './components/FormModal'
import Toast from './components/Toast'
import VehicleTable from './components/VehicleTable'
import { useToast } from './hooks/useToast'
import { useVehicles } from './hooks/useVehicles'

function App() {
  const {
    vehicles,
    filteredVehicles,
    searchTerm,
    sort,
    isLoading,
    loadError,
    isMutating,
    connectionStatus,
    setSearchTerm,
    fetchVehicles,
    createVehicle,
    updateVehicle,
    deleteVehicle,
    fetchVehicleHistory,
    changeSort,
  } = useVehicles()

  const { toasts, toast } = useToast()

  const [selectedVehicle, setSelectedVehicle] = useState(null)
  const [detailVehicle, setDetailVehicle] = useState(null)
  const [editingVehicle, setEditingVehicle] = useState(null)
  const [deletingVehicle, setDeletingVehicle] = useState(null)
  const [isFormOpen, setIsFormOpen] = useState(false)

  useEffect(() => {
    fetchVehicles()
  }, [fetchVehicles])

  const connectionLabel = useMemo(() => {
    if (connectionStatus === 'connected') return 'מחובר'
    if (connectionStatus === 'checking') return 'מתחבר...'
    return 'מצב הדגמה'
  }, [connectionStatus])

  const openAddModal = () => {
    setEditingVehicle(null)
    setIsFormOpen(true)
  }

  const openEditModal = (vehicle) => {
    setEditingVehicle(vehicle)
    setIsFormOpen(true)
  }

  const closeFormModal = () => {
    if (isMutating) return
    setIsFormOpen(false)
    setEditingVehicle(null)
  }

  const handleFormSubmit = async (values) => {
    try {
      if (editingVehicle) {
        await updateVehicle(editingVehicle.id, values)
        toast.success('הרכב עודכן בהצלחה')
        setDetailVehicle((prev) => (prev?.id === editingVehicle.id ? { ...prev, ...values } : prev))
      } else {
        await createVehicle(values)
        toast.success('הרכב נוסף בהצלחה')
      }

      setIsFormOpen(false)
      setEditingVehicle(null)
      return { ok: true }
    } catch (error) {
      const message = error?.message || 'השמירה נכשלה'
      if (error?.code === 'DUPLICATE_CODE') {
        return { fieldErrors: { code: message } }
      }
      toast.error(message)
      return { ok: false }
    }
  }

  const handleDeleteRequest = (vehicle) => {
    setDeletingVehicle(vehicle)
  }

  const handleConfirmDelete = async () => {
    if (!deletingVehicle) return

    try {
      await deleteVehicle(deletingVehicle.id)
      toast.success('הרכב נמחק')

      if (selectedVehicle?.id === deletingVehicle.id) {
        setSelectedVehicle(null)
      }
      if (detailVehicle?.id === deletingVehicle.id) {
        setDetailVehicle(null)
      }

      setDeletingVehicle(null)
    } catch (error) {
      toast.error(error?.message || 'המחיקה נכשלה')
    }
  }

  const countLabel = `${filteredVehicles.length} מתוך ${vehicles.length} רכבים`

  return (
    <div className="app-shell" dir="rtl" lang="he">
      <header className="topbar">
        <div>
          <h1>קארשופ</h1>
          <p className="hint">מערכת ניהול</p>
        </div>
        <div className={`connection connection--${connectionStatus}`}>
          <span className="status-dot" />
          {connectionLabel}
        </div>
      </header>

      <section className="toolbar">
        <div className="search-wrap">
          <input
            type="search"
            placeholder="חיפוש לפי קוד, דגם או שנה..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            className="search-input"
          />
        </div>
        <button
          type="button"
          className="btn btn--ghost btn-refresh"
          onClick={fetchVehicles}
          disabled={isLoading || isMutating}
        >
          רענן
        </button>
        <button type="button" className="btn btn--primary btn-primary btn-add" onClick={openAddModal}>
          + הוסף רכב
        </button>
        <span className="record-count count-badge">{countLabel}</span>
      </section>

      <VehicleTable
        vehicles={filteredVehicles}
        totalCount={vehicles.length}
        selectedId={selectedVehicle?.id ?? null}
        sort={sort}
        isLoading={isLoading}
        loadError={loadError}
        onSort={changeSort}
        onSelect={setSelectedVehicle}
        onDoubleClick={setDetailVehicle}
        onEdit={openEditModal}
        onDelete={handleDeleteRequest}
        onRetry={fetchVehicles}
      />

      <footer className="statusbar">
        <span>
          {connectionStatus === 'checking' && 'מתחבר...'}
          {connectionStatus === 'connected' && `מחובר · ${vehicles.length} רשומות`}
          {connectionStatus === 'error' && 'החיבור נכשל — בדוק את פרטי Supabase'}
        </span>
        <span>לחץ פעמיים על שורה לצפייה בפרטים המלאים</span>
      </footer>

      <FormModal
        isOpen={isFormOpen}
        mode={editingVehicle ? 'edit' : 'add'}
        vehicle={editingVehicle}
        isSaving={isMutating}
        onClose={closeFormModal}
        onSubmit={handleFormSubmit}
      />

      <DetailModal
        isOpen={Boolean(detailVehicle)}
        vehicle={detailVehicle}
        onLoadHistory={fetchVehicleHistory}
        onClose={() => setDetailVehicle(null)}
        onEdit={() => {
          if (!detailVehicle) return
          openEditModal(detailVehicle)
        }}
        onDelete={() => {
          if (!detailVehicle) return
          handleDeleteRequest(detailVehicle)
        }}
      />

      <ConfirmModal
        isOpen={Boolean(deletingVehicle)}
        vehicle={deletingVehicle}
        isDeleting={isMutating}
        onCancel={() => setDeletingVehicle(null)}
        onConfirm={handleConfirmDelete}
      />

      <Toast toasts={toasts} onDismiss={toast.remove} />
    </div>
  )
}

export default App
