import React from 'react'
import { motion } from 'framer-motion'
import { Plus, NotebookPen, Star, Trash2, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import ProfileMenu from './ProfileMenu'
import logo from '../assets/logo.png'

const NAV = [
  { key: 'all', label: 'All notes', icon: NotebookPen },
  { key: 'important', label: 'Important', icon: Star },
  { key: 'bin', label: 'Recycle bin', icon: Trash2 }
]

function NavItem({ active, icon: Icon, label, count, onClick, collapsed, layoutGroup = 'nav' })
{
  return (
    <button
      className={`nav-item${active ? ' active' : ''}`}
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      data-tip={collapsed ? label : undefined}
      data-tip-pos="right"
    >
      <span className="nav-bg-hover" />
      {active && (
        <motion.span
          layoutId={`${layoutGroup}-active`}
          className="nav-active"
          transition={{ type: 'spring', stiffness: 480, damping: 38 }}
        />
      )}
      {Icon}
      <span className="hide-collapsed">{label}</span>
      {count !== undefined && <span className="nav-count hide-collapsed">{count}</span>}
    </button>
  )
}

export default function Sidebar({
  view,
  onNavigate,
  counts,
  tags,
  activeTags,
  onToggleTag,
  onClearTags,
  onNew,
  collapsed,
  onToggleCollapse,
  user,
  onOpenSessions,
  onLogout
})
{
  return (
    <aside className="sidebar" aria-label="Sidebar">
      <div className="brand">
        <span className="brand-mark"><img src={logo} alt="" /></span>
        <span className="brand-name hide-collapsed">Note<b>Sphere</b></span>
        <button
          className="icon-btn sm collapse-btn"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          data-tip={collapsed ? 'Expand' : undefined}
          data-tip-pos="right"
        >
          {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
        </button>
      </div>

      <button
        className="btn btn-primary new-note-btn"
        onClick={onNew}
        data-tip={collapsed ? 'New note' : undefined}
        data-tip-pos="right"
      >
        <Plus size={18} strokeWidth={2.5} />
        <span className="hide-collapsed">New note</span>
        <span className="kbd hide-collapsed hide-mobile">N</span>
      </button>

      <nav className="nav-section">
        {NAV.map(({ key, label, icon: Icon }) => (
          <NavItem
            key={key}
            active={view === key}
            icon={<Icon size={18} />}
            label={label}
            count={counts[key]}
            collapsed={collapsed}
            onClick={() => onNavigate(key)}
          />
        ))}
      </nav>

      <div className="nav-heading hide-collapsed">
        Tags
        {activeTags.length > 0 && <button onClick={onClearTags}>Clear</button>}
      </div>

      <div className="nav-section tag-list hide-collapsed">
        {tags.length === 0 && <div className="sidebar-empty">Tags you add to notes show up here.</div>}

        {tags.map(({ name, count }) =>
        {
          const on = activeTags.includes(name)
          return (
            <button
              key={name}
              className={`nav-item tag-item${on ? ' active' : ''}`}
              onClick={() => onToggleTag(name)}
              aria-pressed={on}
              style={{ height: 36 }}
            >
              <span className="nav-bg-hover" />
              {on && <span className="nav-active" />}
              <span className="tag-hash">#</span>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{name}</span>
              <span className="nav-count">{count}</span>
            </button>
          )
        })}
      </div>

      <ProfileMenu user={user} onOpenSessions={onOpenSessions} onLogout={onLogout} />
    </aside>
  )
}
