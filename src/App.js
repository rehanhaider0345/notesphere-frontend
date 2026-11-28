import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion'
import { Plus, Star, NotebookPen, SearchX, Trash2, X, CalendarDays, LogOut } from 'lucide-react'
import { format } from 'date-fns'

import Sidebar from './components/Sidebar'
import { Topbar, ViewTools } from './components/Topbar'
import NoteCard from './components/NoteCard'
import NoteEditor from './components/NoteEditor'
import BinView from './components/BinView'
import DropZone from './components/DropZone'
import SessionsModal from './components/SessionsModal'
import ConfirmDialog from './components/ui/ConfirmDialog'
import { SkeletonGrid, EmptyState } from './components/States'
import { useNotes } from './context/NotesContext'
import { useToast } from './context/ToastContext'
import { parseDate, greeting } from './utils/format'
import API_BASE from './config/api'

const usePersisted = (key, initial) =>
{
  const [value, setValue] = useState(() => localStorage.getItem(key) ?? initial)
  useEffect(() => localStorage.setItem(key, value), [key, value])
  return [value, setValue]
}

const useMedia = (query) =>
{
  const [match, setMatch] = useState(() => window.matchMedia(query).matches)
  useEffect(() =>
  {
    const mq = window.matchMedia(query)
    const fn = (e) => setMatch(e.matches)
    mq.addEventListener('change', fn)
    return () => mq.removeEventListener('change', fn)
  }, [query])
  return match
}

const time = (v) => parseDate(v)?.getTime() || 0

const SORTERS = {
  updated: (a, b) => time(b.updatedAt) - time(a.updatedAt),
  created: (a, b) => time(b.createdAt) - time(a.createdAt),
  title: (a, b) => (a.title || 'zzz').localeCompare(b.title || 'zzz', undefined, { sensitivity: 'base' }),
  color: (a, b) => (a.color || '~').localeCompare(b.color || '~') || time(b.updatedAt) - time(a.updatedAt)
}

const matches = (note, q) =>
  !q ||
  note.title.toLowerCase().includes(q) ||
  note.contentMd.toLowerCase().includes(q) ||
  note.tags.some(t => t.toLowerCase().includes(q))

const gridMotion = {
  hidden: {},
  show: { transition: { staggerChildren: 0.045, delayChildren: 0.05 } }
}

function App({ user, setUser })
{
  const { notes, binNotes, loading, addNote, updateNote, togglePin, deleteNote, restoreNote } = useNotes()
  const toast = useToast()

  // ---------------- UI state ----------------
  const [view, setView] = useState('all') // all | important | bin
  const [search, setSearch] = useState('')
  const [activeTags, setActiveTags] = useState([])
  const [sort, setSort] = usePersisted('ns-sort', 'updated')
  const [layout, setLayout] = usePersisted('ns-layout', 'grid')
  const [collapsedPref, setCollapsedPref] = usePersisted('ns-sidebar', 'open')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editor, setEditor] = useState({ open: false, noteId: null, key: 0 })
  const [sessionsOpen, setSessionsOpen] = useState(false)
  const [logoutOpen, setLogoutOpen] = useState(false)
  const [draggingId, setDraggingId] = useState(null)
  const [scrolled, setScrolled] = useState(false)

  const searchRef = useRef(null)
  const isMobile = useMedia('(max-width: 760px)')
  const isTablet = useMedia('(max-width: 1100px)')
  const collapsed = !isMobile && (collapsedPref === 'collapsed' || (isTablet && collapsedPref !== 'open-forced'))

  useEffect(() =>
  {
    document.title = 'NoteSphere'
    const onScroll = () => setScrolled(window.scrollY > 8)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // ---------------- derived data ----------------
  const tagStats = useMemo(() =>
  {
    const map = new Map()
    notes.forEach(n => n.tags.forEach(t => map.set(t, (map.get(t) || 0) + 1)))
    return [...map.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
  }, [notes])

  const allTagNames = useMemo(() => tagStats.map(t => t.name), [tagStats])

  // drop filters for tags that no longer exist
  useEffect(() =>
  {
    setActiveTags(prev => prev.filter(t => allTagNames.includes(t)))
  }, [allTagNames])

  const q = search.trim().toLowerCase()

  const visible = useMemo(() =>
  {
    const base = view === 'important' ? notes.filter(n => n.pinned) : notes
    return base
      .filter(n => matches(n, q))
      .filter(n => activeTags.length === 0 || n.tags.some(t => activeTags.includes(t)))
      .sort(SORTERS[sort] || SORTERS.updated)
  }, [notes, view, q, activeTags, sort])

  const pinnedSection = view === 'all' ? visible.filter(n => n.pinned) : []
  const otherSection = view === 'all' ? visible.filter(n => !n.pinned) : visible

  const visibleBin = useMemo(
    () => binNotes.filter(n => matches(n, q)).sort((a, b) => time(b.deletedAt) - time(a.deletedAt)),
    [binNotes, q]
  )

  const counts = {
    all: notes.length,
    important: notes.filter(n => n.pinned).length,
    bin: binNotes.length
  }

  // ---------------- actions ----------------
  const openEditor = useCallback((noteId = null) =>
  {
    setDrawerOpen(false)
    setEditor(e => ({ open: true, noteId, key: e.key + 1 }))
  }, [])

  const closeEditor = useCallback(() => setEditor(e => ({ ...e, open: false })), [])

  const navigate = (key) =>
  {
    setView(key)
    setDrawerOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const toggleTag = useCallback((tag) =>
  {
    setView(v => (v === 'bin' ? 'all' : v))
    setActiveTags(prev => (prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]))
  }, [])

  const handlePin = useCallback(async (id) =>
  {
    const next = await togglePin(id)
    if (next === null) toast('Could not update note', { type: 'error' })
    else toast(next ? 'Marked as important' : 'Removed from important', { type: 'info' })
  }, [togglePin, toast])

  const handleDelete = useCallback(async (id) =>
  {
    if (await deleteNote(id))
    {
      toast('Note moved to bin', {
        action: {
          label: 'Undo',
          onClick: async () =>
          {
            await restoreNote(id)
            toast('Note restored')
          }
        }
      })
    }
    else toast('Could not delete note', { type: 'error' })
  }, [deleteNote, restoreNote, toast])

  const handleDuplicate = useCallback(async (note) =>
  {
    const id = await addNote({
      title: note.title ? `${note.title} (copy)` : '',
      contentMd: note.contentMd,
      color: note.color,
      tags: note.tags
    })
    toast(id ? 'Note duplicated' : 'Could not duplicate note', { type: id ? 'success' : 'error' })
  }, [addNote, toast])

  const handleColor = useCallback(async (note, color) =>
  {
    if (note.color === color) return
    await updateNote(note.id, { title: note.title, contentMd: note.contentMd, color, tags: note.tags })
  }, [updateNote])

  const logout = async () =>
  {
    const sessionId = localStorage.getItem('session_id')
    try
    {
      if (sessionId)
      {
        await fetch(`${API_BASE}/logout.php`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ session_id: Number(sessionId) })
        })
      }
    }
    catch (err)
    {
      console.log('Logout API error:', err)
    }
    localStorage.removeItem('user')
    localStorage.removeItem('session_id')
    setUser(null)
  }

  // ---------------- keyboard shortcuts ----------------
  useEffect(() =>
  {
    const onKey = (e) =>
    {
      const typing = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable
      const mod = e.metaKey || e.ctrlKey

      if (mod && e.key.toLowerCase() === 'k')
      {
        e.preventDefault()
        searchRef.current?.focus()
        searchRef.current?.select()
        return
      }
      if (typing || mod || editor.open) return

      if (e.key === '/')
      {
        e.preventDefault()
        searchRef.current?.focus()
      }
      else if (e.key.toLowerCase() === 'n')
      {
        e.preventDefault()
        openEditor()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [editor.open, openEditor])

  // ---------------- render helpers ----------------
  const cardProps = {
    onOpen: openEditor,
    onTogglePin: handlePin,
    onDelete: handleDelete,
    onDuplicate: handleDuplicate,
    onColor: handleColor,
    onTagClick: toggleTag,
    activeTags,
    onDragStart: setDraggingId,
    onDragEnd: () => setDraggingId(null)
  }

  const renderGrid = (list, gridKey) => (
    <motion.div
      key={gridKey}
      className={`notes-grid${layout === 'list' ? ' list' : ''}`}
      variants={gridMotion}
      initial="hidden"
      animate="show"
    >
      <AnimatePresence mode="popLayout">
        {list.map(note => (
          <NoteCard key={note.id} note={note} dragging={draggingId === note.id} {...cardProps} />
        ))}
      </AnimatePresence>
    </motion.div>
  )

  const titles = {
    all: 'All notes',
    important: 'Important',
    bin: 'Recycle bin'
  }

  const filtering = q || activeTags.length > 0

  const renderNotes = () =>
  {
    if (loading) return <SkeletonGrid list={layout === 'list'} />

    if (visible.length === 0)
    {
      if (filtering)
      {
        return (
          <EmptyState
            icon={SearchX}
            title="No matching notes"
            text={q ? `Nothing matches “${search.trim()}”. Try another word or clear the filters.` : 'No notes have the selected tags.'}
            action={
              <button className="btn btn-secondary" onClick={() => { setSearch(''); setActiveTags([]) }}>
                <X size={16} /> Clear filters
              </button>
            }
          />
        )
      }

      if (view === 'important')
      {
        return (
          <EmptyState
            icon={Star}
            title="No important notes yet"
            text="Tap the star on any note to keep it here and pinned to the top of your notes."
            action={<button className="btn btn-secondary" onClick={() => navigate('all')}>Browse all notes</button>}
          />
        )
      }

      return (
        <EmptyState
          icon={NotebookPen}
          title="Your first note awaits"
          text="Capture an idea, a to-do list or lecture notes. Markdown, tags and colors are all supported."
          action={
            <button className="btn btn-primary btn-lg" onClick={() => openEditor()}>
              <Plus size={18} /> Create a note
            </button>
          }
        />
      )
    }

    if (view === 'all' && pinnedSection.length > 0 && otherSection.length > 0)
    {
      return (
        <LayoutGroup>
          <div className="section-label"><Star size={13} fill="currentColor" /> Important</div>
          {renderGrid(pinnedSection, 'pinned')}
          <div className="section-gap" />
          <div className="section-label" style={{ color: 'var(--text-3)' }}>Other notes</div>
          {renderGrid(otherSection, 'others')}
        </LayoutGroup>
      )
    }

    return renderGrid(visible, view)
  }

  return (
    <div className={`shell${collapsed ? ' collapsed' : ''}${drawerOpen ? ' drawer-open' : ''}`}>
      <Sidebar
        view={view}
        onNavigate={navigate}
        counts={counts}
        tags={tagStats}
        activeTags={activeTags}
        onToggleTag={toggleTag}
        onClearTags={() => setActiveTags([])}
        onNew={() => openEditor()}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsedPref(collapsed ? 'open-forced' : 'collapsed')}
        user={user}
        onOpenSessions={() => { setDrawerOpen(false); setSessionsOpen(true) }}
        onLogout={() => setLogoutOpen(true)}
      />

      <AnimatePresence>
        {drawerOpen && isMobile && (
          <motion.div
            className="drawer-overlay"
            onClick={() => setDrawerOpen(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
        )}
      </AnimatePresence>

      <div className="main">
        <Topbar
          ref={searchRef}
          search={search}
          setSearch={setSearch}
          scrolled={scrolled}
          onOpenDrawer={() => setDrawerOpen(true)}
          placeholder={view === 'bin' ? 'Search the bin…' : 'Search notes, content or tags…'}
        />

        <main className="content">
          <AnimatePresence mode="wait">
            <motion.div
              key={view}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
            >
              <div className="page-head">
                <div>
                  <div className="page-eyebrow">
                    {view === 'all' && <><CalendarDays size={14} /> {greeting()}, {user.username} · {format(new Date(), 'EEEE, MMM d')}</>}
                    {view === 'important' && <><Star size={14} /> Starred notes, always at the top</>}
                    {view === 'bin' && <><Trash2 size={14} /> Deleted notes</>}
                  </div>
                  <h1 className="page-title">
                    {titles[view]}
                    <span className="count">
                      {view === 'bin' ? visibleBin.length : visible.length}
                    </span>
                  </h1>
                </div>

                {view !== 'bin' && (
                  <ViewTools sort={sort} setSort={setSort} layout={layout} setLayout={setLayout} />
                )}
              </div>

              {view !== 'bin' && activeTags.length > 0 && (
                <motion.div className="filter-row" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
                  <span className="label">Filtered by</span>
                  <AnimatePresence initial={false}>
                    {activeTags.map(t => (
                      <motion.span
                        key={t}
                        layout
                        className="chip active"
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                      >
                        #{t}
                        <button className="chip-remove" onClick={() => toggleTag(t)} aria-label={`Remove filter ${t}`}>
                          <X size={11} strokeWidth={3} />
                        </button>
                      </motion.span>
                    ))}
                  </AnimatePresence>
                  <button className="btn btn-ghost btn-sm" onClick={() => setActiveTags([])}>Clear all</button>
                </motion.div>
              )}

              {view === 'bin' ? <BinView notes={visibleBin} search={q} /> : renderNotes()}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <motion.button
        className="fab"
        onClick={() => openEditor()}
        whileTap={{ scale: 0.9 }}
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 400, damping: 20, delay: 0.3 }}
        aria-label="New note"
      >
        <Plus size={26} strokeWidth={2.5} />
      </motion.button>

      <DropZone
        visible={draggingId !== null}
        onDrop={(id) =>
        {
          setDraggingId(null)
          handleDelete(id)
        }}
      />

      <NoteEditor
        open={editor.open}
        noteId={editor.noteId}
        sessionKey={editor.key}
        allTags={allTagNames}
        onClose={closeEditor}
      />

      <SessionsModal open={sessionsOpen} onClose={() => setSessionsOpen(false)} user={user} />

      <ConfirmDialog
        open={logoutOpen}
        icon={LogOut}
        danger={false}
        title="Log out?"
        message="You’ll need to sign in again to see your notes."
        confirmText="Log out"
        onConfirm={logout}
        onCancel={() => setLogoutOpen(false)}
      />
    </div>
  )
}

export default App
