import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { History, Laptop, Smartphone, Globe, X, Trash2 } from 'lucide-react'
import Modal from './ui/Modal'
import { longDate, relative } from '../utils/format'
import { useToast } from '../context/ToastContext'
import API_BASE from '../config/api'
import { currentSessionId } from '../utils/session'

const describeDevice = (ua = '') =>
{
  const mobile = /Mobile|Android|iPhone|iPad/i.test(ua)
  const browser =
    /Edg\//.test(ua) ? 'Edge'
      : /OPR\//.test(ua) ? 'Opera'
        : /Chrome\//.test(ua) ? 'Chrome'
          : /Firefox\//.test(ua) ? 'Firefox'
            : /Safari\//.test(ua) ? 'Safari'
              : null
  const os =
    /Windows/.test(ua) ? 'Windows'
      : /Android/.test(ua) ? 'Android'
        : /iPhone|iPad/.test(ua) ? 'iOS'
          : /Mac OS X/.test(ua) ? 'macOS'
            : /Linux/.test(ua) ? 'Linux'
              : null

  return {
    icon: mobile ? Smartphone : browser ? Laptop : Globe,
    label: browser && os ? `${browser} on ${os}` : browser || os || 'Unknown device'
  }
}

export default function SessionsModal({ open, onClose, user })
{
  const toast = useToast()
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const currentId = String(currentSessionId() || '')

  useEffect(() =>
  {
    if (!open || !user?.user_id) return
    setLoading(true)
    fetch(`${API_BASE}/get_sessions.php?user_id=${user.user_id}`)
      .then(res => res.json())
      .then(data => setSessions(Array.isArray(data) ? data : []))
      .catch(() => setSessions([]))
      .finally(() => setLoading(false))
  }, [open, user])

  const clearAll = async () =>
  {
    try
    {
      const res = await fetch(`${API_BASE}/clear_sessions.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user.user_id })
      })
      const data = await res.json()
      if (data.status === 'success')
      {
        setSessions([])
        toast('Session history cleared')
      }
    }
    catch
    {
      toast('Could not clear history', { type: 'error' })
    }
  }

  return (
    <Modal open={open} onClose={onClose} width={560} label="Session history">
      <div className="modal-head">
        <div className="modal-icon"><History size={22} /></div>
        <div style={{ flex: 1 }}>
          <h3 className="modal-title">Session history</h3>
          <p className="modal-sub">Every sign-in to your account, newest first.</p>
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
      </div>

      <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: '55vh', overflowY: 'auto' }}>
        {loading && [0, 1, 2].map(i => (
          <div key={i} className="skeleton" style={{ height: 64, borderRadius: 14 }} />
        ))}

        {!loading && sessions.length === 0 && (
          <div style={{ textAlign: 'center', padding: '30px 0', color: 'var(--text-3)' }}>
            No sessions recorded yet.
          </div>
        )}

        {!loading && sessions.map((s, i) =>
        {
          const { icon: Icon, label } = describeDevice(s.device_info)
          const current = String(s.session_id) === currentId
          const active = !s.logout_time

          return (
            <motion.div
              key={s.session_id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.04, 0.4) }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                padding: '12px 14px',
                borderRadius: 14,
                border: '1px solid var(--border)',
                background: current ? 'var(--accent-soft)' : 'var(--surface-2)'
              }}
            >
              <span className="modal-icon" style={{ width: 38, height: 38, borderRadius: 11 }}>
                <Icon size={18} />
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                  {label}
                  {current && <span className="chip active" style={{ height: 20, fontSize: 11 }}>This device</span>}
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--text-3)' }} title={longDate(s.login_time)}>
                  Signed in {relative(s.login_time)}
                  {s.logout_time && ` · signed out ${relative(s.logout_time)}`}
                </div>
              </div>
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: active ? 'var(--success)' : 'var(--text-3)',
                  boxShadow: active ? '0 0 0 4px color-mix(in srgb, var(--success) 18%, transparent)' : 'none'
                }}
                title={active ? 'Active' : 'Ended'}
              />
            </motion.div>
          )
        })}
      </div>

      <div className="modal-foot">
        {sessions.length > 0 && (
          <button className="btn btn-soft-danger" onClick={clearAll} style={{ marginRight: 'auto' }}>
            <Trash2 size={16} /> Clear history
          </button>
        )}
        <button className="btn btn-secondary" onClick={onClose}>Done</button>
      </div>
    </Modal>
  )
}
