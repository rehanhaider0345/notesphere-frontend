import React, { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { RotateCcw, Trash2, Info, Clock, Trash } from 'lucide-react'
import { useNotes } from '../context/NotesContext'
import { useToast } from '../context/ToastContext'
import ConfirmDialog from './ui/ConfirmDialog'
import Markdown from './Markdown'
import { SkeletonGrid, EmptyState } from './States'
import { cardMotion } from './NoteCard'
import { relative, longDate } from '../utils/format'

export default function BinView({ notes, search })
{
  const { binNotes, binLoading, restoreNote, deleteForever, emptyBin } = useNotes()
  const toast = useToast()
  const [confirm, setConfirm] = useState(null) // { type: 'one', note } | { type: 'all' }

  const restore = async (note) =>
  {
    await restoreNote(note.id)
    toast(`“${note.title || 'Untitled'}” restored`)
  }

  const runConfirm = async () =>
  {
    if (confirm?.type === 'all')
    {
      const n = await emptyBin()
      toast(`${n} ${n === 1 ? 'note' : 'notes'} permanently deleted`)
    }
    else if (confirm?.note)
    {
      await deleteForever(confirm.note.id)
      toast('Note permanently deleted')
    }
    setConfirm(null)
  }

  if (binLoading) return <SkeletonGrid count={4} />

  return (
    <>
      {notes.length > 0 && (
        <motion.div className="bin-banner" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}>
          <Info size={18} />
          <span style={{ flex: 1 }}>Notes in the bin stay here until you restore them or delete them forever.</span>
          <button className="btn btn-soft-danger btn-sm" onClick={() => setConfirm({ type: 'all' })}>
            <Trash size={15} /> Empty bin
          </button>
        </motion.div>
      )}

      {notes.length === 0 ? (
        <EmptyState
          icon={Trash2}
          title={search ? 'Nothing in the bin matches' : 'Your bin is empty'}
          text={search ? 'Try a different search term.' : 'Deleted notes land here, so you can bring them back if you change your mind.'}
        />
      ) : (
        <motion.div className="notes-grid" initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.04 } } }}>
          <AnimatePresence mode="popLayout">
            {notes.map(note => (
              <motion.div key={note.id} layout variants={cardMotion} exit="exit">
                <article
                  className={`note-card bin-card${note.color ? ' has-color' : ''}`}
                  style={note.color ? { '--note': note.color } : undefined}
                >
                  <header className="note-head" style={{ marginBottom: 4 }}>
                    {note.color && <span className="note-dot" />}
                    <h3 className={`note-title${note.title ? '' : ' untitled'}`}>{note.title || 'Untitled'}</h3>
                  </header>
                  <div className="bin-meta" title={longDate(note.deletedAt)}>
                    <Clock size={13} /> Deleted {relative(note.deletedAt)}
                  </div>
                  <div className="note-body" style={{ maxHeight: 110 }}>
                    {note.contentMd?.trim()
                      ? <Markdown>{note.contentMd.slice(0, 600)}</Markdown>
                      : <span className="empty">No content</span>}
                  </div>
                  <div className="bin-actions">
                    <button className="btn btn-secondary btn-sm" onClick={() => restore(note)}>
                      <RotateCcw size={15} /> Restore
                    </button>
                    <button className="btn btn-soft-danger btn-sm" onClick={() => setConfirm({ type: 'one', note })}>
                      <Trash2 size={15} /> Delete
                    </button>
                  </div>
                </article>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      <ConfirmDialog
        open={!!confirm}
        title={confirm?.type === 'all' ? 'Empty the bin?' : 'Delete forever?'}
        message={
          confirm?.type === 'all'
            ? `All ${binNotes.length} notes in the bin will be permanently deleted. This can’t be undone.`
            : `“${confirm?.note?.title || 'Untitled'}” will be permanently deleted. This can’t be undone.`
        }
        confirmText={confirm?.type === 'all' ? 'Empty bin' : 'Delete forever'}
        onConfirm={runConfirm}
        onCancel={() => setConfirm(null)}
      />
    </>
  )
}
