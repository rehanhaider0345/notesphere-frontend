import React, { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check } from 'lucide-react'

// Closes when clicking outside `ref` or pressing Escape
export function useDismiss(ref, open, onClose)
{
  useEffect(() =>
  {
    if (!open) return
    const onDown = (e) =>
    {
      if (ref.current && !ref.current.contains(e.target)) onClose()
    }
    const onKey = (e) =>
    {
      if (e.key === 'Escape')
      {
        e.stopPropagation()
        onClose()
      }
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey, true)
    return () =>
    {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey, true)
    }
  }, [ref, open, onClose])
}

/*
  <Menu open onClose trigger={<button/>} className="align-left" style={{...}}>
    <MenuItem icon={Star} onClick>Label</MenuItem>
  </Menu>
*/
export default function Menu({ open, onClose, trigger, children, className = '', style, up = false })
{
  const ref = useRef(null)
  useDismiss(ref, open, onClose)

  return (
    <div className="menu-anchor" ref={ref}>
      {trigger}
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            className={`menu ${className}`}
            style={style}
            initial={{ opacity: 0, scale: 0.94, y: up ? 6 : -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: up ? 4 : -4, transition: { duration: 0.12 } }}
            transition={{ type: 'spring', stiffness: 520, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function MenuItem({ icon: Icon, children, onClick, selected, danger, shortcut })
{
  return (
    <button
      role="menuitem"
      className={`menu-item${selected ? ' selected' : ''}${danger ? ' danger' : ''}`}
      onClick={onClick}
    >
      {Icon && <Icon size={16} />}
      <span>{children}</span>
      {selected && <Check size={15} className="check" />}
      {!selected && shortcut && <span className="kbd" style={{ marginLeft: 'auto' }}>{shortcut}</span>}
    </button>
  )
}
