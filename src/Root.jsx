import React, { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import App from './App'
import Auth from './Auth'
import { NotesProvider } from './context/NotesContext'

const readUser = () =>
{
  try
  {
    return JSON.parse(localStorage.getItem('user'))
  }
  catch
  {
    return null
  }
}

export default function Root()
{
  const [user, setUser] = useState(readUser)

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
