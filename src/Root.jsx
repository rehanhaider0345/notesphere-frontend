import React, { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import App from './App'
import Auth from './Auth'
import { NotesProvider } from './context/NotesContext'
import { loadSession } from './utils/session'

export default function Root()
{
  const [user, setUser] = useState(() => loadSession()?.user || null)

  // Logging out in another tab ends this one too; a remembered login also expires while open
  useEffect(() =>
  {
    const recheck = () =>
    {
      if (!loadSession()) setUser(null)
    }
    window.addEventListener('storage', recheck)
    const timer = setInterval(recheck, 60 * 1000)
    return () =>
    {
      window.removeEventListener('storage', recheck)
      clearInterval(timer)
    }
  }, [])

  return (
    <NotesProvider user={user}>
      <AnimatePresence mode="wait">
        <motion.div
          key={user ? 'app' : 'auth'}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
        >
          {user
            ? <App user={user} setUser={setUser} />
            : <Auth onAuthSuccess={setUser} />}
        </motion.div>
      </AnimatePresence>
    </NotesProvider>
  )
}
