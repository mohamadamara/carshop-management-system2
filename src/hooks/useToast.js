import { useCallback, useMemo, useState } from 'react'

const TOAST_DURATION = 3500

export function useToast() {
  const [toasts, setToasts] = useState([])

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id))
  }, [])

  const pushToast = useCallback(
    ({ type, message }) => {
      const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`
      const nextToast = { id, type, message }
      setToasts((prev) => [...prev, nextToast])

      window.setTimeout(() => {
        removeToast(id)
      }, TOAST_DURATION)
    },
    [removeToast],
  )

  const api = useMemo(
    () => ({
      success(message) {
        pushToast({ type: 'success', message })
      },
      error(message) {
        pushToast({ type: 'error', message })
      },
      remove(id) {
        removeToast(id)
      },
    }),
    [pushToast, removeToast],
  )

  return { toasts, toast: api }
}
