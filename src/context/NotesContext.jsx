import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import API_BASE from '../config/api'

const NotesContext = createContext()

// ================= HELPERS =================
const readJson = async (res) =>
{
  const text = await res.text()
  try
  {
    return JSON.parse(text)
  }
  catch
  {
    console.log('INVALID JSON:', text)
    return null
  }
}

const post = async (path, body) =>
{
  const res = await fetch(`${API_BASE}/${path}`,
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })
  return readJson(res)
}

const parseTags = (tags) =>
  Array.isArray(tags)
    ? tags
    : typeof tags === 'string' && tags.length > 0
      ? tags.split(',').map(t => t.trim()).filter(Boolean)
      : []

const formatNote = (n) => ({
  id: Number(n.note_id),
  title: n.title || '',
  contentMd: n.content || '',
  color: n.color || '',
  createdAt: n.created_at || null,
  updatedAt: n.updated_at || n.created_at || null,
  deletedAt: n.deleted_at || null,
  pinned: String(n.is_pinned) === '1',
  tags: parseTags(n.tags)
})

// ================= PROVIDER =================
export function NotesProvider({ children, user })
{
  const [notes, setNotes] = useState([])
  const [binNotes, setBinNotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [binLoading, setBinLoading] = useState(true)

  const uid = user?.user_id || user?.id || null

  const fetchNotes = useCallback(async () =>
  {
    if (!uid) return setNotes([])
    try
    {
      const res = await fetch(`${API_BASE}/get_notes.php?user_id=${uid}`)
      const data = await readJson(res)
      setNotes(Array.isArray(data) ? data.map(formatNote) : [])
    }
    catch (err)
    {
      console.log('FETCH NOTES ERROR:', err)
    }
    finally
    {
      setLoading(false)
    }
  }, [uid])

  const fetchBinNotes = useCallback(async () =>
  {
    if (!uid) return setBinNotes([])
    try
    {
      const res = await fetch(`${API_BASE}/get_bin_notes.php?user_id=${uid}`)
      const data = await readJson(res)
      setBinNotes(Array.isArray(data) ? data.map(formatNote) : [])
    }
    catch (err)
    {
      console.log('BIN ERROR:', err)
    }
    finally
    {
      setBinLoading(false)
    }
  }, [uid])

  useEffect(() =>
  {
    setNotes([])
    setBinNotes([])
    setLoading(true)
    setBinLoading(true)
    if (uid)
    {
      fetchNotes()
      fetchBinNotes()
    }
  }, [uid, fetchNotes, fetchBinNotes])

  // ================= ADD =================
  // Returns the new note id (or null on failure)
  const addNote = async (note) =>
  {
    if (!uid) return null
    const data = await post('add_note.php', {
      user_id: uid,
      title: note.title || '',
      content: note.contentMd || '',
      color: note.color || '',
      tags: note.tags || []
    })

    if (data?.status !== 'success') return null

    const id = Number(data.note_id)
    if (note.pinned) await post('toggle_pin.php', { note_id: id, pinned: true })
    await fetchNotes()
    return id
  }

  // ================= UPDATE =================
  const updateNote = async (id, updated, { refresh = true } = {}) =>
  {
    const data = await post('update_note.php', {
      note_id: id,
      title: updated.title,
      content: updated.contentMd,
      color: updated.color,
      tags: updated.tags || []
    })

    const ok = data?.status === 'success'

    if (ok)
    {
      // Patch locally right away so the grid reflects the edit without waiting
      setNotes(prev => prev.map(n => n.id === id
        ? { ...n, ...updated, updatedAt: new Date().toISOString() }
        : n))
      if (refresh) fetchNotes()
    }

    return ok
  }

  // ================= PIN (optimistic) =================
  const togglePin = async (id) =>
  {
    const note = notes.find(n => n.id === id)
    if (!note) return null
    const next = !note.pinned

    setNotes(prev => prev.map(n => n.id === id ? { ...n, pinned: next } : n))
    const data = await post('toggle_pin.php', { note_id: id, pinned: next })

    if (data?.status !== 'success')
    {
      setNotes(prev => prev.map(n => n.id === id ? { ...n, pinned: !next } : n))
      return null
    }
    return next
  }

  // ================= MOVE TO BIN =================
  const deleteNote = async (id) =>
  {
    const removed = notes.find(n => n.id === id)
    setNotes(prev => prev.filter(n => n.id !== id))

    const data = await post('delete_note.php', { note_id: id })

    if (data?.status !== 'success')
    {
      if (removed) setNotes(prev => [removed, ...prev])
      return false
    }

    fetchBinNotes()
    return true
  }

  // ================= RESTORE =================
  const restoreNote = async (id) =>
  {
    setBinNotes(prev => prev.filter(n => n.id !== id))
    const data = await post('restore_note.php', { note_id: id })
    await Promise.all([fetchNotes(), fetchBinNotes()])
    return data?.status === 'restored'
  }

  // ================= DELETE FOREVER =================
  const deleteForever = async (id) =>
  {
    setBinNotes(prev => prev.filter(n => n.id !== id))
    const data = await post('permanent_delete.php', { note_id: id })
    await fetchBinNotes()
    return data?.status === 'deleted_permanently'
  }

  const emptyBin = async () =>
  {
    const ids = binNotes.map(n => n.id)
    setBinNotes([])
    await Promise.all(ids.map(id => post('permanent_delete.php', { note_id: id })))
    await fetchBinNotes()
    return ids.length
  }

  return (
    <NotesContext.Provider value={{
      notes,
      binNotes,
      loading,
      binLoading,
      addNote,
      updateNote,
      togglePin,
      deleteNote,
      restoreNote,
      deleteForever,
      emptyBin,
      fetchBinNotes,
      refreshNotes: fetchNotes
    }}>
      {children}
    </NotesContext.Provider>
  )
}

export const useNotes = () => useContext(NotesContext)
