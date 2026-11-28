import React, { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'

export const overlayMotion = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.2 }
}

export const panelMotion = {
  initial: { opacity: 0, y: 18, scale: 0.97 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: 10, scale: 0.98, transition: { duration: 0.16 } },
  transition: { type: 'spring', stiffness: 380, damping: 30 }
}

// Locks page scroll and closes on Escape while open
export function useModalBehaviour(open, onClose)
{
  useEffect(() =>
  {
    if (!open) return
    const onKey = (e) =>
    {
      if (e.key === 'Escape') onClose?.()
    }
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () =>
    {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])
}

export default function Modal({ open, onClose, children, width = 440, label })
{
  useModalBehaviour(open, onClose)

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="modal-root" role="dialog" aria-modal="true" aria-label={label}>
          <motion.div className="modal-overlay" onClick={onClose} {...overlayMotion} />
          <motion.div className="modal-panel" style={{ maxWidth: width }} {...panelMotion}>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  )
}
