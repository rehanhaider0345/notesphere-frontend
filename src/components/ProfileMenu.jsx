import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { ChevronsUpDown, History, LogOut, Sun, Moon, Monitor } from 'lucide-react'
import Menu, { MenuItem } from './ui/Menu'
import { useTheme } from '../context/ThemeContext'
import { initials } from '../utils/format'
import API_BASE from '../config/api'

const THEMES = [
  { key: 'light', label: 'Light', icon: Sun },
  { key: 'dark', label: 'Dark', icon: Moon },
  { key: 'system', label: 'Auto', icon: Monitor }
]

export function ThemeSwitch({ user, id = 'theme' })
{
  const { mode, setMode } = useTheme()

  const change = (value) =>
  {
    setMode(value)
    if (user?.user_id)
    {
      fetch(`${API_BASE}/update_theme.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user.user_id, theme: value })
      }).catch(err => console.log('Theme update failed:', err))
    }
  }

  return (
    <div className="segmented full" role="radiogroup" aria-label="Theme">
      {THEMES.map(({ key, label, icon: Icon }) => (
        <button
          key={key}
          role="radio"
          aria-checked={mode === key}
          className={mode === key ? 'on' : ''}
          onClick={() => change(key)}
        >
          {mode === key && (
            <motion.span layoutId={`${id}-pill`} className="seg-pill" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />
          )}
          <Icon size={14} /> {label}
        </button>
      ))}
    </div>
  )
}

export default function ProfileMenu({ user, onOpenSessions, onLogout })
{
  const [open, setOpen] = useState(false)
  const name = user?.username || 'You'

  return (
    <div className="profile">
      <Menu
        open={open}
        onClose={() => setOpen(false)}
        up
        className="drop-up"
        trigger={
          <button
            className={`profile-btn${open ? ' open' : ''}`}
            onClick={() => setOpen(v => !v)}
            aria-haspopup="menu"
            aria-expanded={open}
          >
            <span className="avatar">{initials(name)}</span>
            <span className="profile-meta hide-collapsed">
              <div className="profile-name">{name}</div>
              <div className="profile-mail">{user?.email}</div>
            </span>
            <ChevronsUpDown size={16} className="hide-collapsed" style={{ color: 'var(--text-3)' }} />
          </button>
        }
      >
        <div className="menu-label">Appearance</div>
        <div style={{ padding: '4px 4px 8px' }}>
          <ThemeSwitch user={user} id="profile-theme" />
        </div>
        <div className="menu-sep" />
        <MenuItem
          icon={History}
          onClick={() =>
          {
            setOpen(false)
            onOpenSessions()
          }}
        >
          Session history
        </MenuItem>
        <MenuItem
          icon={LogOut}
          danger
          onClick={() =>
          {
            setOpen(false)
            onLogout()
          }}
        >
          Log out
        </MenuItem>
      </Menu>
    </div>
  )
}
