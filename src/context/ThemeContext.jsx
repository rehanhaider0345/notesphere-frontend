import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'

const ThemeContext = createContext(null)

const MODES = ['light', 'dark', 'system']
const media = () => window.matchMedia('(prefers-color-scheme: dark)')

const readMode = () =>
{
  const saved = localStorage.getItem('theme')
  return MODES.includes(saved) ? saved : 'system'
}

export function ThemeProvider({ children })
{
  // mode = what the user picked; theme = what is actually shown
  const [mode, setModeState] = useState(readMode)
  const [systemDark, setSystemDark] = useState(() => media().matches)

  useEffect(() =>
  {
    const mq = media()
    const onChange = (e) => setSystemDark(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const theme = mode === 'system' ? (systemDark ? 'dark' : 'light') : mode

  useEffect(() =>
  {
    const root = document.documentElement
    root.classList.add('theme-switching')
    root.setAttribute('data-theme', theme)
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#120e11' : '#f6f2ef')
    const t = setTimeout(() => root.classList.remove('theme-switching'), 400)
    return () => clearTimeout(t)
  }, [theme])

  const setMode = useCallback((value) =>
  {
    const next = MODES.includes(value) ? value : 'system'
    localStorage.setItem('theme', next)
    setModeState(next)
  }, [])

  return (
    <ThemeContext.Provider value={{ mode, theme, setMode, setTheme: setMode }}>
      {children}
    </ThemeContext.Provider>
  )
}

export const useTheme = () =>
{
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider')
  return ctx
}
