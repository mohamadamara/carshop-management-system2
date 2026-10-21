import { useEffect, useMemo, useRef, useState } from 'react'
import './App.css'
import * as api from './lib/api'
import { isSupabaseConfigured } from './lib/supabase'
import { can, ROLES } from './lib/roles'
import { useToast } from './hooks/useToast'
import Toast from './components/Toast'
import Dashboard from './views/Dashboard'
import AllVehicles from './views/AllVehicles'
import Debtors from './views/Debtors'
import SearchResults from './views/SearchResults'
import VehicleView from './views/VehicleView'
import ServiceView from './views/ServiceView'
import CustomerModal from './components/modals/CustomerModal'
import VehicleModal from './components/modals/VehicleModal'
import ServiceModal from './components/modals/ServiceModal'
import HistoryModal from './components/modals/HistoryModal'
import ConfirmDialog from './components/ConfirmDialog'
import ErrorBoundary from './components/ErrorBoundary'

function App() {
  const { toasts, toast } = useToast()

  // --- navigation stack -----------------------------------------------------
  const [stack, setStack] = useState([{ view: 'dashboard' }])
  const current = stack[stack.length - 1]

  // Absorb the phantom second click of a double-click: after any navigation we
  // briefly ignore further click-driven navigations, so double-clicking a car
  // opens it once and stays there instead of jumping away to a blank/other view.
  const navLockRef = useRef(0)
  const allowNav = () => {
    const now = Date.now()
    if (now < navLockRef.current) return false
    navLockRef.current = now + 450
    return true
  }

  const push = (entry) => setStack((s) => [...s, entry])
  const back = () => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s))
  const home = () => setStack([{ view: 'dashboard' }])
  const replace = (entry) => setStack((s) => [...s.slice(0, -1), entry])

  // --- global refresh signal ------------------------------------------------
  const [refreshKey, setRefreshKey] = useState(0)
  const bump = () => setRefreshKey((k) => k + 1)

  // --- role (placeholder for real auth) -------------------------------------
  // Everyone is treated as owner until real login is wired; the switcher UI was
  // removed on request. Role-gating still works via `role` below.
  const [role] = useState('owner')

  // --- connection status ----------------------------------------------------
  const [connection, setConnection] = useState(isSupabaseConfigured ? 'checking' : 'error')
  useEffect(() => {
    if (!isSupabaseConfigured) return
    api.ping().then(() => setConnection('connected')).catch(() => setConnection('error'))
  }, [])

  // --- search ---------------------------------------------------------------
  const searchRef = useRef(null)
  const [searchInput, setSearchInput] = useState('')
  const submitSearch = (e) => {
    e.preventDefault()
    const term = searchInput.trim()
    if (!term) return
    if (current.view === 'search') replace({ view: 'search', term })
    else push({ view: 'search', term })
  }
  const focusSearch = () => searchRef.current?.focus()

  // --- modal state ----------------------------------------------------------
  const [busy, setBusy] = useState(false)
  const [newCustomer, setNewCustomer] = useState(false)
  const [vehicleModal, setVehicleModal] = useState(null) // { mode, vehicle?, customer? }
  const [serviceModal, setServiceModal] = useState(null) // { vehicle }
  const [historyVehicle, setHistoryVehicle] = useState(null)
  const [deleteVehicle, setDeleteVehicle] = useState(null)
  const [newMenu, setNewMenu] = useState(false)

  // --- navigation helpers ---------------------------------------------------
  const openVehicle = (id) => {
    if (!allowNav()) return
    push({ view: 'vehicle', id })
  }
  const openService = (id) => {
    if (!allowNav()) return
    push({ view: 'service', id })
  }
  const openAllVehicles = () => push({ view: 'vehicles' })
  const openDebtors = () => push({ view: 'debtors' })

  // --- customer create ------------------------------------------------------
  const handleCreateCustomer = async ({ customer, vehicle }) => {
    setBusy(true)
    try {
      const created = await api.createCustomer(customer)
      let createdVehicle = null
      if (vehicle) {
        createdVehicle = await api.createVehicle({ ...vehicle, customer_id: created.id })
      }
      setNewCustomer(false)
      bump()
      toast.success('הלקוח נשמר')
      if (createdVehicle) openVehicle(createdVehicle.id)
      return { ok: true }
    } catch (e) {
      toast.error(e.message)
      return { ok: false }
    } finally {
      setBusy(false)
    }
  }

  // --- vehicle create / edit ------------------------------------------------
  const handleVehicleSubmit = async (values) => {
    setBusy(true)
    try {
      // If the owner was created inline, save the client first and link the car.
      let payload = { ...values }
      if (payload.newCustomer) {
        const created = await api.createCustomer(payload.newCustomer)
        payload.customer_id = created.id
        delete payload.newCustomer
      }

      if (vehicleModal.mode === 'edit') {
        await api.updateVehicle(vehicleModal.vehicle.id, payload)
        toast.success('הרכב עודכן')
      } else {
        const created = await api.createVehicle(payload)
        toast.success('הרכב נוסף')
        openVehicle(created.id)
      }
      setVehicleModal(null)
      bump()
      return { ok: true }
    } catch (e) {
      toast.error(e.message)
      return { ok: false }
    } finally {
      setBusy(false)
    }
  }

  // --- service create -------------------------------------------------------
  const handleServiceSubmit = async (values) => {
    setBusy(true)
    try {
      const created = await api.createService({ ...values, vehicle_id: serviceModal.vehicle.id })
      setServiceModal(null)
      bump()
      toast.success(`טיפול #${created.visit_number} נוצר`)
      openService(created.id)
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }

  // --- vehicle delete -------------------------------------------------------
  const handleDeleteVehicle = async () => {
    setBusy(true)
    try {
      await api.deleteVehicle(deleteVehicle.id)
      setDeleteVehicle(null)
      toast.success('הרכב נמחק')
      bump()
      if (current.view === 'vehicle' && current.id === deleteVehicle.id) back()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }

  const connectionLabel = useMemo(
    () => ({ connected: 'מחובר', checking: 'מתחבר...', error: 'לא מחובר' }[connection]),
    [connection],
  )

  return (
    <div className="app-shell" dir="rtl" lang="he">
      <header className="topbar">
        <div className="topbar__brand">
          {stack.length > 1 ? (
            <button className="icon-button" onClick={back} aria-label="חזור">
              ›
            </button>
          ) : null}
          <button className="brand-btn" onClick={home}>
            <span className="brand-logo">🔧</span>
            <span>קארשופ</span>
          </button>
        </div>

        <form className="topbar__search" onSubmit={submitSearch} role="search">
          <input
            ref={searchRef}
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="חפש מספר רכב, טלפון, שם לקוח, דגם..."
          />
          <button type="submit" className="btn btn--primary btn--small">
            חפש
          </button>
        </form>

        <div className="topbar__right">
          <div className="new-menu">
            <button className="btn btn--primary" onClick={() => setNewMenu((m) => !m)}>
              + חדש
            </button>
            {newMenu && (
              <div className="new-menu__list" onMouseLeave={() => setNewMenu(false)}>
                {current.view === 'vehicle' && (
                  <button
                    onClick={() => {
                      setNewMenu(false)
                      api.getVehicle(current.id).then((v) => setServiceModal({ vehicle: v }))
                    }}
                  >
                    טיפול חדש
                  </button>
                )}
                <button onClick={() => { setNewMenu(false); setNewCustomer(true) }}>לקוח חדש</button>
                {can(role, 'manageVehicles') && (
                  <button onClick={() => { setNewMenu(false); setVehicleModal({ mode: 'add' }) }}>רכב חדש</button>
                )}
              </div>
            )}
          </div>

          <span className={`connection connection--${connection}`}>
            <span className="status-dot" />
            {connectionLabel}
          </span>
        </div>
      </header>

      <main className="app-main">
        <ErrorBoundary resetKey={`${current.view}-${current.id ?? ''}`} onReset={home}>
        {current.view === 'dashboard' && (
          <Dashboard
            refreshKey={refreshKey}
            onOpenVehicle={openVehicle}
            onShowAllVehicles={openAllVehicles}
            onShowDebtors={openDebtors}
            onNewCustomer={() => setNewCustomer(true)}
            onNewVehicle={() => setVehicleModal({ mode: 'add' })}
            onFocusSearch={focusSearch}
          />
        )}

        {current.view === 'debtors' && <Debtors refreshKey={refreshKey} onOpenService={openService} />}

        {current.view === 'vehicles' && (
          <AllVehicles
            role={role}
            refreshKey={refreshKey}
            onOpenVehicle={openVehicle}
            onNewVehicle={() => setVehicleModal({ mode: 'add' })}
          />
        )}

        {current.view === 'search' && (
          <SearchResults term={current.term} onOpenVehicle={openVehicle} onNewCustomer={() => setNewCustomer(true)} />
        )}

        {current.view === 'vehicle' && (
          <VehicleView
            vehicleId={current.id}
            role={role}
            refreshKey={refreshKey}
            onNewService={(v) => allowNav() && setServiceModal({ vehicle: v })}
            onOpenService={openService}
            onEditVehicle={(v) => setVehicleModal({ mode: 'edit', vehicle: v })}
            onDeleteVehicle={(v) => setDeleteVehicle(v)}
            onShowHistory={(v) => setHistoryVehicle(v)}
          />
        )}

        {current.view === 'service' && (
          <ServiceView
            key={current.id}
            serviceId={current.id}
            role={role}
            toast={toast}
            onChanged={bump}
            onOpenVehicle={openVehicle}
          />
        )}
        </ErrorBoundary>
      </main>

      <footer className="statusbar">
        <span>
          {connection === 'connected' && 'מחובר · המערכת מוכנה'}
          {connection === 'checking' && 'מתחבר...'}
          {connection === 'error' && 'החיבור נכשל — בדוק את פרטי Supabase בקובץ .env'}
        </span>
        <span className="muted">{ROLES[role].label}</span>
      </footer>

      {newCustomer && <CustomerModal busy={busy} onClose={() => setNewCustomer(false)} onSubmit={handleCreateCustomer} />}
      {vehicleModal && (
        <VehicleModal
          mode={vehicleModal.mode}
          vehicle={vehicleModal.vehicle}
          customer={vehicleModal.customer}
          busy={busy}
          onClose={() => setVehicleModal(null)}
          onSubmit={handleVehicleSubmit}
        />
      )}
      {serviceModal && (
        <ServiceModal
          vehicle={serviceModal.vehicle}
          customer={serviceModal.vehicle?.customers ?? { name: serviceModal.vehicle?.owner_name }}
          busy={busy}
          onClose={() => setServiceModal(null)}
          onSubmit={handleServiceSubmit}
        />
      )}
      {historyVehicle && <HistoryModal vehicle={historyVehicle} onClose={() => setHistoryVehicle(null)} />}

      <ConfirmDialog
        open={!!deleteVehicle}
        busy={busy}
        title="מחיקת רכב?"
        message={deleteVehicle ? `${deleteVehicle.model} (${deleteVehicle.car_number}) יימחק לצמיתות יחד עם הטיפולים שלו.` : ''}
        confirmLabel="כן, מחק"
        onCancel={() => setDeleteVehicle(null)}
        onConfirm={handleDeleteVehicle}
      />

      <Toast toasts={toasts} onDismiss={toast.remove} />
    </div>
  )
}

export default App
