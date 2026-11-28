import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X, Star, Hash, MoreHorizontal, Trash2, PenLine, Eye, FileText, Check, AlertTriangle } from 'lucide-react'
import Markdown from './Markdown'
import Menu, { MenuItem } from './ui/Menu'
import { overlayMotion, useModalBehaviour } from './ui/Modal'
import { useNotes } from '../context/NotesContext'
import { useToast } from '../context/ToastContext'
import { NOTE_COLORS, wordCount, relative } from '../utils/format'

const AUTOSAVE_MS = 700

function useAutosize(ref, value)
{
  useLayoutEffect(() =>
  {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [ref, value])
}

function SaveStatus({ status, isNew })
{
  const map = {
    idle: { cls: '', text: isNew ? 'New draft' : 'All changes saved', icon: null },
    dirty: { cls: '', text: 'Unsaved changes', icon: null },
    saving: { cls: 'saving', text: 'Saving…', icon: null },
    saved: { cls: 'saved', text: 'Saved', icon: Check },
    error: { cls: 'error', text: 'Couldn’t save — retrying', icon: AlertTriangle }
  }
  const { cls, text, icon: Icon } = map[status] || map.idle

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={status}
        className={`save-status ${cls}`}
        initial={{ opacity: 0, y: -4 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 4 }}
        transition={{ duration: 0.15 }}
        role="status"
      >
        {Icon ? <Icon size={13} strokeWidth={3} /> : <span className="pulse" />}
        {text}
      </motion.span>
    </AnimatePresence>
  )
}

function TagEditor({ tags, setTags, allTags })
{
  const [input, setInput] = useState('')
  const [focused, setFocused] = useState(false)
  const inputRef = useRef(null)

  const suggestions = useMemo(() =>
  {
    const q = input.trim().toLowerCase()
    return allTags
      .filter(t => !tags.includes(t) && (!q || t.toLowerCase().includes(q)))
      .slice(0, 6)
  }, [allTags, tags, input])

  const add = (raw) =>
  {
    const t = raw.trim().replace(/^#/, '').replace(/,/g, '')
    if (t && !tags.includes(t)) setTags([...tags, t])
    setInput('')
    inputRef.current?.focus()
  }

  return (
    <div className="editor-meta">
      <Hash size={15} />

      <AnimatePresence initial={false}>
        {tags.map(t => (
          <motion.span
            key={t}
            className="chip active"
            layout
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.7, transition: { duration: 0.12 } }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
          >
            {t}
            <button className="chip-remove" onClick={() => setTags(tags.filter(x => x !== t))} aria-label={`Remove tag ${t}`}>
              <X size={11} strokeWidth={3} />
            </button>
          </motion.span>
        ))}
      </AnimatePresence>

      <div className="tag-input-wrap">
        <input
          ref={inputRef}
          className="tag-input"
          value={input}
          placeholder={tags.length ? 'Add tag' : 'Add tags…'}
          onChange={(e) => setInput(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 120)}
          onKeyDown={(e) =>
          {
            if (e.key === 'Enter' || e.key === ',')
            {
              e.preventDefault()
              if (input.trim()) add(input)
              else if (suggestions[0] && e.key === 'Enter') add(suggestions[0])
            }
            else if (e.key === 'Backspace' && !input && tags.length)
            {
              setTags(tags.slice(0, -1))
            }
            else if (e.key === 'Escape' && input)
            {
              e.stopPropagation()
              setInput('')
            }
          }}
          aria-label="Add tag"
        />

        <AnimatePresence>
          {focused && suggestions.length > 0 && (
            <motion.div
              className="menu tag-suggest"
              initial={{ opacity: 0, y: -4, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.97, transition: { duration: 0.1 } }}
              transition={{ duration: 0.15 }}
            >
              <div className="menu-label">Existing tags</div>
              {suggestions.map(s => (
                <button key={s} className="menu-item" onMouseDown={(e) => e.preventDefault()} onClick={() => add(s)}>
                  <Hash size={14} /> {s}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

/*
  Mounted fresh for each note (parent passes a `key`).
  Edits autosave; a new note is created on its first save.
*/
function EditorPanel({ noteId: initialId, allTags, onClose })
{
  const { notes, addNote, updateNote, togglePin, deleteNote, restoreNote } = useNotes()
  const toast = useToast()

  const existing = initialId ? notes.find(n => n.id === initialId) : null

  const [noteId, setNoteId] = useState(initialId || null)
  const [title, setTitle] = useState(existing?.title || '')
  const [content, setContent] = useState(existing?.contentMd || '')
  const [color, setColor] = useState(existing?.color || '')
  const [tags, setTags] = useState(existing?.tags || [])
  const [draftPinned, setDraftPinned] = useState(false)
  const [tab, setTab] = useState(existing?.contentMd ? 'preview' : 'write')
  const [status, setStatus] = useState('idle')
  const [menuOpen, setMenuOpen] = useState(false)

  const live = noteId ? notes.find(n => n.id === noteId) : null
  const pinned = noteId ? !!live?.pinned : draftPinned

  const titleRef = useRef(null)
  const bodyRef = useRef(null)
  useAutosize(titleRef, title)
  useAutosize(bodyRef, `${content}${tab}`)

  // ---------- autosave machinery ----------
  const latest = useRef({})
  latest.current = { title, content, color, tags, draftPinned }
  const idRef = useRef(noteId)
  const timer = useRef(null)
  const saving = useRef(false)
  const pending = useRef(false)
  const firstRun = useRef(true)
  const lastSaved = useRef('')

  const save = useCallback(async ({ refresh = false } = {}) =>
  {
    clearTimeout(timer.current)

    if (saving.current)
    {
      pending.current = true
      return
    }

    const d = latest.current
    const snap = JSON.stringify([d.title, d.content, d.color, d.tags])
    const data = { title: d.title.trim(), contentMd: d.content, color: d.color, tags: d.tags }

    // don't create an empty note, and skip saves when nothing changed
    if (!idRef.current && !data.title && !data.contentMd.trim()) return
    if (idRef.current && snap === lastSaved.current)
    {
      setStatus('saved')
      return
    }

    saving.current = true
    setStatus('saving')

    let ok
    if (!idRef.current)
    {
      const id = await addNote({ ...data, pinned: d.draftPinned })
      ok = !!id
      if (id)
      {
        idRef.current = id
        setNoteId(id)
      }
    }
    else
    {
      ok = await updateNote(idRef.current, data, { refresh })
    }

    saving.current = false
    if (ok) lastSaved.current = snap
    setStatus(ok ? 'saved' : 'error')

    if (!ok) timer.current = setTimeout(() => save(), 3000)
    else if (pending.current)
    {
      pending.current = false
      save()
    }
  }, [addNote, updateNote])

  // keep the newest save in a ref so the autosave effect only reacts to edits
  const saveRef = useRef(save)
  saveRef.current = save

  useEffect(() =>
  {
    const snap = JSON.stringify([title, content, color, tags])
    if (firstRun.current)
    {
      firstRun.current = false
      lastSaved.current = snap
      return
    }
    if (snap === lastSaved.current) return
    setStatus('dirty')
    clearTimeout(timer.current)
    timer.current = setTimeout(() => saveRef.current(), AUTOSAVE_MS)
  }, [title, content, color, tags])

  useEffect(() => () => clearTimeout(timer.current), [])

  const close = useCallback(() =>
  {
    if (status === 'dirty' || status === 'error') save({ refresh: true })
    onClose()
  }, [status, save, onClose])

  useModalBehaviour(true, menuOpen ? undefined : close)

  // Ctrl/Cmd+S saves now; Ctrl/Cmd+E toggles preview
  useEffect(() =>
  {
    const onKey = (e) =>
    {
      const mod = e.metaKey || e.ctrlKey
      if (mod && e.key.toLowerCase() === 's')
      {
        e.preventDefault()
        save({ refresh: true })
      }
      if (mod && e.key.toLowerCase() === 'e')
      {
        e.preventDefault()
        setTab(t => (t === 'write' ? 'preview' : 'write'))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [save])

  useEffect(() =>
  {
    if (!initialId) setTimeout(() => titleRef.current?.focus(), 80)
  }, [initialId])

  const handlePin = async () =>
  {
    if (!noteId) return setDraftPinned(v => !v)
    const next = await togglePin(noteId)
    if (next !== null) toast(next ? 'Marked as important' : 'Removed from important', { type: 'info' })
  }

  const handleDelete = async () =>
  {
    setMenuOpen(false)
    clearTimeout(timer.current)
    const id = idRef.current
    onClose()
    if (!id) return
    if (await deleteNote(id))
    {
      toast('Note moved to bin', {
        action: { label: 'Undo', onClick: () => restoreNote(id) }
      })
    }
  }

  const words = wordCount(content)
  const accent = color || null

  return (
    <div className="editor-root" role="dialog" aria-modal="true" aria-label={title || 'New note'}>
      <motion.div className="modal-overlay" onClick={close} {...overlayMotion} />

      <motion.div
        className={`editor${accent ? ' has-color' : ''}`}
        style={accent ? { '--note': accent } : undefined}
        initial={{ opacity: 0, y: 40, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.97, transition: { duration: 0.18 } }}
        transition={{ type: 'spring', stiffness: 320, damping: 30 }}
      >
        {accent && <motion.span className="editor-accent" layoutId="editor-accent" />}

        <div className="editor-bar">
          <SaveStatus status={status} isNew={!noteId} />
          <span className="spacer" />

          <div className="segmented" role="tablist" aria-label="Editor mode">
            {[['write', 'Write', PenLine], ['preview', 'Preview', Eye]].map(([key, label, Icon]) => (
              <button
                key={key}
                role="tab"
                aria-selected={tab === key}
                className={tab === key ? 'on' : ''}
                onClick={() => setTab(key)}
              >
                {tab === key && (
                  <motion.span layoutId="editor-tab" className="seg-pill" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />
                )}
                <Icon size={14} /> <span className="hide-mobile">{label}</span>
              </button>
            ))}
          </div>

          <motion.button
            className={`icon-btn pin-btn${pinned ? ' pinned' : ''}`}
            onClick={handlePin}
            whileTap={{ scale: 0.8 }}
            animate={pinned ? { rotate: [0, -18, 14, 0], scale: [1, 1.2, 1] } : {}}
            transition={{ duration: 0.4 }}
            aria-pressed={pinned}
            aria-label={pinned ? 'Remove from important' : 'Mark as important'}
            data-tip={pinned ? 'Important' : 'Mark important'}
            data-tip-pos="bottom"
          >
            <Star size={18} />
          </motion.button>

          <Menu
            open={menuOpen}
            onClose={() => setMenuOpen(false)}
            trigger={
              <button className={`icon-btn${menuOpen ? ' active' : ''}`} onClick={() => setMenuOpen(v => !v)} aria-label="More">
                <MoreHorizontal size={18} />
              </button>
            }
          >
            <MenuItem icon={Trash2} danger onClick={handleDelete}>
              {noteId ? 'Move to bin' : 'Discard draft'}
            </MenuItem>
          </Menu>

          <button className="icon-btn" onClick={close} aria-label="Close editor" data-tip="Close (Esc)" data-tip-pos="bottom">
            <X size={19} />
          </button>
        </div>

        <div className="editor-scroll">
          <textarea
            ref={titleRef}
            className="editor-title"
            rows={1}
            value={title}
            placeholder="Untitled note"
            onChange={(e) => setTitle(e.target.value.replace(/\n/g, ''))}
            onKeyDown={(e) =>
            {
              if (e.key === 'Enter')
              {
                e.preventDefault()
                // move focus right away so fast typing isn't lost
                if (bodyRef.current) bodyRef.current.focus()
                else
                {
                  setTab('write')
                  setTimeout(() => bodyRef.current?.focus(), 150)
                }
              }
            }}
            aria-label="Title"
          />

          <TagEditor tags={tags} setTags={setTags} allTags={allTags} />

          <AnimatePresence mode="wait" initial={false}>
            {tab === 'write' ? (
              <motion.div key="write" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
                <textarea
                  ref={bodyRef}
                  className="editor-body"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder={'Start writing…\n\nMarkdown works here: **bold**, - lists, - [ ] tasks, `code`, | tables |'}
                  aria-label="Note content"
                />
              </motion.div>
            ) : (
              <motion.div
                key="preview"
                className="editor-preview"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.12 }}
                onDoubleClick={() => setTab('write')}
                title="Double-click to edit"
              >
                {content.trim()
                  ? <Markdown className="editor-preview">{content}</Markdown>
                  : <p className="empty">Nothing to preview yet. Switch to Write to add content.</p>}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <footer className="editor-foot">
          <div className="editor-colors" role="radiogroup" aria-label="Note color">
            <button
              className={`color-dot none${!color ? ' selected' : ''}`}
              onClick={() => setColor('')}
              aria-label="No color"
              data-tip="No color"
            />
            {NOTE_COLORS.map(c => (
              <button
                key={c.value}
                className={`color-dot${color === c.value ? ' selected' : ''}`}
                style={{ '--dot': c.value }}
                onClick={() => setColor(c.value)}
                aria-label={c.name}
                data-tip={c.name}
              />
            ))}
          </div>

          <div className="meta">
            <span className="md-hint"><FileText size={13} /> Markdown supported</span>
            <span>{words} {words === 1 ? 'word' : 'words'}</span>
            {live?.updatedAt && <span className="hide-mobile">Edited {relative(live.updatedAt)}</span>}
          </div>
        </footer>
      </motion.div>
    </div>
  )
}

export default function NoteEditor({ open, noteId, sessionKey, allTags, onClose })
{
  return createPortal(
    <AnimatePresence>
      {open && <EditorPanel key={sessionKey} noteId={noteId} allTags={allTags} onClose={onClose} />}
    </AnimatePresence>,
    document.body
  )
}
