import React, { memo, useState } from 'react'
import { motion } from 'framer-motion'
import { Star, MoreHorizontal, Copy, Trash2, Pencil, Palette } from 'lucide-react'
import Menu, { MenuItem } from './ui/Menu'
import Markdown from './Markdown'
import { NOTE_COLORS, shortDate, longDate } from '../utils/format'

export const cardMotion = {
  hidden: { opacity: 0, y: 16, scale: 0.98 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 360, damping: 30 } },
  exit: { opacity: 0, scale: 0.94, transition: { duration: 0.18 } }
}

function NoteCard({
  note,
  onOpen,
  onTogglePin,
  onDelete,
  onDuplicate,
  onColor,
  onTagClick,
  activeTags = [],
  onDragStart,
  onDragEnd,
  dragging
})
{
  const [menuOpen, setMenuOpen] = useState(false)

  const stop = (fn) => (e) =>
  {
    e.stopPropagation()
    fn?.(e)
  }

  return (
    <motion.div
      layout
      variants={cardMotion}
      initial="hidden"
      animate="show"
      exit="exit"
      whileHover={{ y: -3 }}
      transition={{ layout: { type: 'spring', stiffness: 420, damping: 36 } }}
      style={{ position: 'relative', zIndex: menuOpen ? 20 : 'auto' }}
    >
      <article
        className={`note-card${note.color ? ' has-color' : ''}${dragging ? ' dragging' : ''}`}
        style={note.color ? { '--note': note.color } : undefined}
        tabIndex={0}
        role="button"
        aria-label={`Open note ${note.title || 'Untitled'}`}
        onClick={() => onOpen(note.id)}
        onKeyDown={(e) =>
        {
          if (e.key === 'Enter' && e.target === e.currentTarget) onOpen(note.id)
        }}
        draggable
        onDragStart={(e) =>
        {
          e.dataTransfer.setData('noteId', String(note.id))
          e.dataTransfer.effectAllowed = 'move'
          onDragStart?.(note.id)
        }}
        onDragEnd={() => onDragEnd?.()}
      >
        <header className="note-head">
          {note.color && <span className="note-dot" />}
          <h3 className={`note-title${note.title ? '' : ' untitled'}`}>{note.title || 'Untitled'}</h3>

          <div className={`note-actions${menuOpen || note.pinned ? ' keep' : ''}`}>
            <motion.button
              className={`icon-btn sm pin-btn${note.pinned ? ' pinned' : ''}`}
              onClick={stop(() => onTogglePin(note.id))}
              whileTap={{ scale: 0.8 }}
              animate={note.pinned ? { rotate: [0, -18, 14, 0], scale: [1, 1.25, 1] } : { rotate: 0, scale: 1 }}
              transition={{ duration: 0.4 }}
              aria-label={note.pinned ? 'Remove from important' : 'Mark as important'}
              aria-pressed={note.pinned}
              data-tip={note.pinned ? 'Unstar' : 'Mark important'}
            >
              <Star size={16} />
            </motion.button>

            <Menu
              open={menuOpen}
              onClose={() => setMenuOpen(false)}
              trigger={
                <button
                  className={`icon-btn sm${menuOpen ? ' active' : ''}`}
                  onClick={stop(() => setMenuOpen(v => !v))}
                  aria-label="More actions"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                >
                  <MoreHorizontal size={17} />
                </button>
              }
            >
              <MenuItem icon={Pencil} onClick={() => { setMenuOpen(false); onOpen(note.id) }}>Open</MenuItem>
              <MenuItem icon={Star} onClick={() => { setMenuOpen(false); onTogglePin(note.id) }}>
                {note.pinned ? 'Remove from important' : 'Mark as important'}
              </MenuItem>
              <MenuItem icon={Copy} onClick={() => { setMenuOpen(false); onDuplicate(note) }}>Duplicate</MenuItem>

              <div className="menu-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Palette size={12} /> Color
              </div>
              <div className="menu-colors">
                <button
                  className={`color-dot none${!note.color ? ' selected' : ''}`}
                  onClick={() => onColor(note, '')}
                  aria-label="No color"
                />
                {NOTE_COLORS.map(c => (
                  <button
                    key={c.value}
                    className={`color-dot${note.color === c.value ? ' selected' : ''}`}
                    style={{ '--dot': c.value }}
                    onClick={() => onColor(note, c.value)}
                    aria-label={c.name}
                    title={c.name}
                  />
                ))}
              </div>

              <div className="menu-sep" />
              <MenuItem icon={Trash2} danger onClick={() => { setMenuOpen(false); onDelete(note.id) }}>
                Move to bin
              </MenuItem>
            </Menu>
          </div>
        </header>

        <div className="note-body">
          {note.contentMd?.trim()
            ? <Markdown>{note.contentMd.slice(0, 1200)}</Markdown>
            : <span className="empty">No content yet</span>}
        </div>

        <footer className="note-foot">
          <div className="note-tags">
            {note.tags.slice(0, 3).map(tag => (
              <button
                key={tag}
                className={`chip${activeTags.includes(tag) ? ' active' : ''}`}
                onClick={stop(() => onTagClick(tag))}
              >
                <span className="hash">#</span>{tag}
              </button>
            ))}
            {note.tags.length > 3 && <span className="chip">+{note.tags.length - 3}</span>}
          </div>
          <time className="note-date" title={`Edited ${longDate(note.updatedAt)}`}>
            {shortDate(note.updatedAt)}
          </time>
        </footer>
      </article>
    </motion.div>
  )
}

export default memo(NoteCard)
