import React, { createContext, useCallback, useContext, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, AlertTriangle, Info, X } from 'lucide-react'

const ToastContext = createContext(null)

const ICONS = { success: Check, error: AlertTriangle, info: Info }

export function ToastProvider({ children })
{
  const [toasts, setToasts] = useState([])
  const idRef = useRef(0)

  const dismiss = useCallback((id) =>
  {
    setToasts(list => list.filter(t => t.id !== id))
  }, [])

  const toast = useCallback((message, opts = {}) =>
  {
    const id = ++idRef.current
    const duration = opts.duration ?? (opts.action ? 6000 : 3200)
    const item = { id, message, type: opts.type || 'success', action: opts.action, duration }

    setToasts(list => [...list.slice(-3), item])
    setTimeout(() => dismiss(id), duration)
    return id
  }, [dismiss])

  return (
    <ToastContext.Provider value={toast}>
      {children}

      <div className="toast-stack" role="status" aria-live="polite">
        <AnimatePresence initial={false}>
          {toasts.map(t =>
          {
            const Icon = ICONS[t.type] || Check
            return (
              <motion.div
                key={t.id}
                layout
                className={`toast ${t.type}`}
                initial={{ opacity: 0, y: 24, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 40, scale: 0.94, transition: { duration: 0.18 } }}
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              >
                <span className="toast-icon"><Icon size={16} strokeWidth={2.5} /></span>
                <span className="toast-msg">{t.message}</span>

                {t.action && (
                  <button
                    className="toast-action"
                    onClick={() =>
                    {
                      t.action.onClick()
                      dismiss(t.id)
                    }}
                  >
                    {t.action.label}
                  </button>
                )}

                <button className="icon-btn sm" onClick={() => dismiss(t.id)} aria-label="Dismiss">
                  <X size={15} />
                </button>

                <motion.span
                  className="toast-progress"
                  initial={{ scaleX: 1 }}
                  animate={{ scaleX: 0 }}
                  transition={{ duration: t.duration / 1000, ease: 'linear' }}
                  style={{ right: 0 }}
                />
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
