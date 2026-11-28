import React from 'react'
import { motion } from 'framer-motion'

// Loading placeholders shaped like note cards
export function SkeletonGrid({ count = 8, list = false })
{
  return (
    <div className={`notes-grid${list ? ' list' : ''}`} aria-busy="true" aria-label="Loading notes">
      {Array.from({ length: count }).map((_, i) => (
        <motion.div
          key={i}
          className="skeleton-card"
          style={list ? { minHeight: 64, flexDirection: 'row', alignItems: 'center' } : undefined}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: i * 0.05 }}
        >
          <div className="skeleton" style={{ height: 18, width: list ? '30%' : `${55 + ((i * 17) % 35)}%` }} />
          {!list && (
            <>
              <div className="skeleton" style={{ height: 10, width: '92%', marginTop: 8 }} />
              <div className="skeleton" style={{ height: 10, width: '80%' }} />
              <div className="skeleton" style={{ height: 10, width: `${40 + ((i * 23) % 40)}%` }} />
              <div style={{ display: 'flex', gap: 6, marginTop: 'auto' }}>
                <div className="skeleton" style={{ height: 22, width: 56, borderRadius: 99 }} />
                <div className="skeleton" style={{ height: 22, width: 44, borderRadius: 99 }} />
              </div>
            </>
          )}
          {list && <div className="skeleton" style={{ height: 10, flex: 1 }} />}
        </motion.div>
      ))}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, text, action })
{
  return (
    <motion.div
      className="empty-state"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }}
    >
      <div className="empty-art" aria-hidden="true">
        <motion.div className="sheet s1" animate={{ rotate: [-9, -12, -9] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}>
          <i /><i /><i style={{ width: '75%' }} /><i style={{ width: '55%' }} />
        </motion.div>
        <motion.div className="sheet s2" animate={{ rotate: [7, 10, 7] }} transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}>
          <i /><i /><i style={{ width: '65%' }} />
        </motion.div>
        <motion.div
          className="badge"
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 16, delay: 0.15 }}
        >
          <Icon size={24} />
        </motion.div>
      </div>
      <h3>{title}</h3>
      <p>{text}</p>
      {action}
    </motion.div>
  )
}
