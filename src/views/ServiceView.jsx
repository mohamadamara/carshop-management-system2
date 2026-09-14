import { useCallback, useEffect, useState } from 'react'
import * as api from '../lib/api'
import { can } from '../lib/roles'
import { formatCurrency, formatDate, formatKm, paymentMethodLabel, statusLabel } from '../lib/format'
import MoneyBox from '../components/MoneyBox'
import ItemModal from '../components/modals/ItemModal'
import PaymentModal from '../components/modals/PaymentModal'
import ConfirmDialog from '../components/ConfirmDialog'

// One service visit. Everything about it in one place, with money always clear.
function ServiceView({ serviceId, role, onChanged, onOpenVehicle, toast }) {
  const [service, setService] = useState(null)
  const [items, setItems] = useState([])
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const [itemKind, setItemKind] = useState(null) // 'service' | 'part' | null
  const [payOpen, setPayOpen] = useState(false)
  const [confirm, setConfirm] = useState(null) // { type, id }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [s, it, p] = await Promise.all([
        api.getService(serviceId),
        api.getServiceItems(serviceId),
        api.getPayments(serviceId),
      ])
      setService(s)
      setItems(it)
      setPayments(p)
      setError('')
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [serviceId])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch on mount
    load()
  }, [load])

  const refresh = async () => {
    await load()
    onChanged?.()
  }

  if (loading) return <div className="view-loading">טוען טיפול...</div>
  if (error) return <div className="view-error"><p>{error}</p></div>
  if (!service) return null

  const vehicle = service.vehicles
  const customer = vehicle?.customers
  const services = items.filter((i) => i.kind === 'service')
  const parts = items.filter((i) => i.kind === 'part')
  const locked = service.status !== 'open'

  const addItem = async (payload) => {
    setBusy(true)
    try {
      await api.addServiceItem(serviceId, payload)
      setItemKind(null)
      await refresh()
      toast.success(payload.kind === 'part' ? 'החלק נוסף' : 'השירות נוסף')
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }

  const addPay = async (payload) => {
    setBusy(true)
    try {
      await api.addPayment(serviceId, payload)
      setPayOpen(false)
      await refresh()
      toast.success('התשלום נשמר')
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }

  const doConfirm = async () => {
    setBusy(true)
    try {
      if (confirm.type === 'item') await api.deleteServiceItem(confirm.id)
      if (confirm.type === 'payment') await api.deletePayment(confirm.id)
      if (confirm.type === 'complete') await api.updateServiceStatus(serviceId, 'completed')
      if (confirm.type === 'cancel') await api.updateServiceStatus(serviceId, 'cancelled')
      if (confirm.type === 'reopen') await api.updateServiceStatus(serviceId, 'open')
      setConfirm(null)
      await refresh()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="view">
      {/* Context — never wonder "which car is this?" */}
      <section className="service-context">
        <div>
          <h2>
            טיפול #{service.visit_number}{' '}
            <span className={`status-pill status-pill--${service.status}`}>{statusLabel(service.status)}</span>
          </h2>
          <button className="link-button" onClick={() => onOpenVehicle(vehicle.id)}>
            {vehicle?.model} {vehicle?.year} · {vehicle?.car_number} ›
          </button>
          <div className="muted">
            לקוח: {customer?.name ?? '—'} · {formatDate(service.service_date)} · {formatKm(service.mileage)}
          </div>
        </div>
      </section>

      {service.problem && (
        <section className="panel panel--soft">
          <div className="panel__head">
            <h3>בקשת הלקוח</h3>
          </div>
          <p className="request-text">{service.problem}</p>
        </section>
      )}

      {/* Services performed */}
      <section className="panel">
        <div className="panel__head">
          <h3>שירותים</h3>
          {!locked && (
            <button className="btn btn--small btn--primary" onClick={() => setItemKind('service')}>
              + הוסף שירות
            </button>
          )}
        </div>
        {services.length === 0 ? (
          <p className="empty-inline">לא נוספו שירותים.</p>
        ) : (
          <ItemLines lines={services} locked={locked} onDelete={(id) => setConfirm({ type: 'item', id })} />
        )}
      </section>

      {/* Parts used */}
      <section className="panel">
        <div className="panel__head">
          <h3>חלקים</h3>
          {!locked && (
            <button className="btn btn--small btn--primary" onClick={() => setItemKind('part')}>
              + הוסף חלק
            </button>
          )}
        </div>
        {parts.length === 0 ? (
          <p className="empty-inline">לא נוספו חלקים.</p>
        ) : (
          <ItemLines lines={parts} locked={locked} onDelete={(id) => setConfirm({ type: 'item', id })} />
        )}
      </section>

      {/* Money — always clear */}
      <section className="panel">
        <MoneyBox total={service.total} paid={service.paid} balance={service.balance} />
        <div className="payments">
          <div className="panel__head">
            <h3>תשלומים</h3>
            {can(role, 'payments') && !locked && (
              <button className="btn btn--small btn--primary" onClick={() => setPayOpen(true)}>
                + הוסף תשלום
              </button>
            )}
          </div>
          {payments.length === 0 ? (
            <p className="empty-inline">טרם התקבל תשלום.</p>
          ) : (
            <ul className="payment-list">
              {payments.map((p) => (
                <li key={p.id}>
                  <span className="payment-amt">{formatCurrency(p.amount)}</span>
                  <span className="muted">{paymentMethodLabel(p.method)}</span>
                  <span className="muted">{formatDate(p.paid_at)}</span>
                  {can(role, 'payments') && !locked && (
                    <button className="link-danger" onClick={() => setConfirm({ type: 'payment', id: p.id })}>
                      מחק
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Workflow actions */}
      <section className="service-footer">
        {service.status === 'open' ? (
          <>
            <button className="btn btn--primary btn--lg" onClick={() => setConfirm({ type: 'complete' })}>
              ✓ סיים טיפול
            </button>
            {can(role, 'delete') && (
              <button className="btn btn--ghost" onClick={() => setConfirm({ type: 'cancel' })}>
                בטל טיפול
              </button>
            )}
          </>
        ) : service.status === 'completed' ? (
          <button className="btn btn--ghost" onClick={() => setConfirm({ type: 'reopen' })}>
            פתח מחדש
          </button>
        ) : (
          <button className="btn btn--ghost" onClick={() => setConfirm({ type: 'reopen' })}>
            שחזר טיפול
          </button>
        )}
      </section>

      {itemKind && <ItemModal kind={itemKind} busy={busy} onClose={() => setItemKind(null)} onSubmit={addItem} />}
      {payOpen && <PaymentModal balance={Number(service.balance)} busy={busy} onClose={() => setPayOpen(false)} onSubmit={addPay} />}

      <ConfirmDialog
        open={!!confirm}
        busy={busy}
        tone={confirm?.type === 'complete' || confirm?.type === 'reopen' ? 'primary' : 'danger'}
        title={CONFIRM_TEXT[confirm?.type]?.title ?? ''}
        message={CONFIRM_TEXT[confirm?.type]?.message ?? ''}
        confirmLabel={CONFIRM_TEXT[confirm?.type]?.confirm ?? 'אישור'}
        onCancel={() => setConfirm(null)}
        onConfirm={doConfirm}
      />
    </div>
  )
}

const CONFIRM_TEXT = {
  item: { title: 'למחוק שורה?', message: 'השורה תוסר מהטיפול והסכום יעודכן.', confirm: 'מחק' },
  payment: { title: 'למחוק תשלום?', message: 'התשלום יימחק והיתרה תעודכן.', confirm: 'מחק' },
  complete: { title: 'לסיים את הטיפול?', message: 'הטיפול יסומן כהושלם. תוכל לפתוח אותו מחדש בעת הצורך.', confirm: 'סיים טיפול' },
  cancel: { title: 'לבטל את הטיפול?', message: 'הטיפול יסומן כמבוטל.', confirm: 'בטל טיפול' },
  reopen: { title: 'לפתוח מחדש?', message: 'הטיפול יחזור למצב פעיל.', confirm: 'פתח מחדש' },
}

function ItemLines({ lines, locked, onDelete }) {
  return (
    <ul className="item-lines">
      {lines.map((l) => (
        <li key={l.id}>
          <span className="item-name">{l.name}</span>
          <span className="muted item-qty">
            {Number(l.quantity)} × {formatCurrency(l.unit_price)}
          </span>
          <span className="item-total">{formatCurrency(l.line_total)}</span>
          {!locked && (
            <button className="link-danger" onClick={() => onDelete(l.id)}>
              ✕
            </button>
          )}
        </li>
      ))}
    </ul>
  )
}

export default ServiceView
