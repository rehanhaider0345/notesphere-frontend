import React, { forwardRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Search, X, Menu as MenuIcon, Sun, Moon, ArrowUpDown, LayoutGrid, List } from 'lucide-react'
import Menu, { MenuItem } from './ui/Menu'
import { useTheme } from '../context/ThemeContext'

export const SORTS = [
  { key: 'updated', label: 'Last edited' },
  { key: 'created', label: 'Date created' },
  { key: 'title', label: 'Title A–Z' },
  { key: 'color', label: 'Color' }
]

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

export const Topbar = forwardRef(function Topbar({ search, setSearch, onOpenDrawer, scrolled, placeholder }, inputRef)
{
  const { theme, setMode } = useTheme()

  return (
    <header className={`topbar${scrolled ? ' scrolled' : ''}`}>
      <button className="icon-btn menu-toggle" onClick={onOpenDrawer} aria-label="Open menu">
        <MenuIcon size={20} />
      </button>

      <div className="search input-wrap">
        <Search size={17} />
        <input
          ref={inputRef}
          className="input"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) =>
          {
            if (e.key === 'Escape')
            {
              setSearch('')
              e.currentTarget.blur()
            }
          }}
          placeholder={placeholder}
          aria-label="Search notes"
        />
        <AnimatePresence initial={false} mode="wait">
          {search ? (
            <motion.button
              key="clear"
              className="icon-btn sm search-clear"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.7 }}
              transition={{ duration: 0.12 }}
            >
              <X size={15} />
            </motion.button>
          ) : (
            <motion.span key="hint" className="search-hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <span className="kbd">{isMac ? '⌘' : 'Ctrl'}</span>
              <span className="kbd">K</span>
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <div className="topbar-actions">
        <button
          className="icon-btn"
          onClick={() => setMode(theme === 'dark' ? 'light' : 'dark')}
          aria-label="Toggle theme"
          data-tip={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          data-tip-pos="bottom"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={theme}
              style={{ display: 'grid' }}
              initial={{ rotate: -90, opacity: 0, scale: 0.6 }}
              animate={{ rotate: 0, opacity: 1, scale: 1 }}
              exit={{ rotate: 90, opacity: 0, scale: 0.6 }}
              transition={{ duration: 0.2 }}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </motion.span>
          </AnimatePresence>
        </button>
      </div>
    </header>
  )
})

export function ViewTools({ sort, setSort, layout, setLayout })
{
  const [open, setOpen] = useState(false)
  const current = SORTS.find(s => s.key === sort) || SORTS[0]

  return (
    <div className="page-tools">
      <Menu
        open={open}
        onClose={() => setOpen(false)}
        trigger={
          <button className="btn btn-secondary btn-sm" onClick={() => setOpen(v => !v)} aria-haspopup="menu" aria-expanded={open}>
            <ArrowUpDown size={15} />
            <span className="hide-mobile">{current.label}</span>
          </button>
        }
        style={{ right: 0, top: 'calc(100% + 6px)' }}
      >
        <div className="menu-label">Sort by</div>
        {SORTS.map(s => (
          <MenuItem
            key={s.key}
            selected={s.key === sort}
            onClick={() =>
            {
              setSort(s.key)
              setOpen(false)
            }}
          >
            {s.label}
          </MenuItem>
        ))}
      </Menu>

      <div className="segmented" role="radiogroup" aria-label="Layout">
        {[['grid', LayoutGrid, 'Grid'], ['list', List, 'List']].map(([key, Icon, label]) => (
          <button
            key={key}
            role="radio"
            aria-checked={layout === key}
            aria-label={`${label} view`}
            className={layout === key ? 'on' : ''}
            onClick={() => setLayout(key)}
            style={{ padding: '0 9px' }}
          >
            {layout === key && (
              <motion.span layoutId="layout-pill" className="seg-pill" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />
            )}
            <Icon size={15} />
          </button>
        ))}
      </div>
    </div>
  )
}
