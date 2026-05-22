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
    if (connectionStatus === 'connected') return 'متصل'
    if (connectionStatus === 'checking') return 'جاري الفحص...'
    return 'خطأ'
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
        toast.success('تم تحديث المركبة')
        setDetailVehicle((prev) => (prev?.id === editingVehicle.id ? { ...prev, ...values } : prev))
      } else {
        await createVehicle(values)
        toast.success('تمت إضافة المركبة')
      }

      setIsFormOpen(false)
      setEditingVehicle(null)
      return { ok: true }
    } catch (error) {
      const message = error?.message || 'فشل في حفظ المركبة.'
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
      toast.success('تم حذف المركبة')

      if (selectedVehicle?.id === deletingVehicle.id) {
        setSelectedVehicle(null)
      }
      if (detailVehicle?.id === deletingVehicle.id) {
        setDetailVehicle(null)
      }

      setDeletingVehicle(null)
    } catch (error) {
      toast.error(error?.message || 'فشل في حذف المركبة.')
    }
  }

  const countLabel = `${filteredVehicles.length} من ${vehicles.length} مركبة`

  return (
    <div className="app-shell" dir="rtl" lang="ar">
      <header className="topbar">
        <div>
          <h1>نظام إدارة متجر السيارات</h1>
          <p className="hint">انقر نقراً مزدوجاً على أي صف لعرض التفاصيل</p>
        </div>
        <div className={`connection connection--${connectionStatus}`}>
          <span className="status-dot" />
          حالة Supabase: {connectionLabel}
        </div>
      </header>

      <section className="toolbar">
        <input
          type="search"
          placeholder="ابحث حسب الكود أو الموديل أو السنة..."
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          className="search-input"
        />
        <div className="toolbar__actions">
          <span className="record-count">{countLabel}</span>
          <button type="button" className="btn btn--ghost" onClick={fetchVehicles} disabled={isLoading || isMutating}>
            تحديث
          </button>
          <button type="button" className="btn btn--primary" onClick={openAddModal}>
            إضافة مركبة
          </button>
        </div>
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
          حالة قاعدة البيانات: <strong>{connectionLabel}</strong>
        </span>
        <span>
          عدد السجلات: <strong>{vehicles.length}</strong>
        </span>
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
