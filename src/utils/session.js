/*
  Where the logged-in user is kept in the browser.

  - Default: sessionStorage. The login ends when the tab is closed,
    so the next person to open the site has to sign in.
  - "Remember me": localStorage with a 7-day expiry.
*/

const KEY = 'ns-auth'
const REMEMBER_MS = 7 * 24 * 60 * 60 * 1000

const read = (store) =>
{
  try
  {
    return JSON.parse(store.getItem(KEY))
  }
  catch
  {
    return null
  }
}

export function saveSession(user, sessionId, remember)
{
  clearSession()
  const data = { user, sessionId: sessionId ? String(sessionId) : null }

  if (remember)
  {
    localStorage.setItem(KEY, JSON.stringify({ ...data, expiresAt: Date.now() + REMEMBER_MS }))
  }
  else
  {
    sessionStorage.setItem(KEY, JSON.stringify(data))
  }
}

export function loadSession()
{
  // logins saved by the old version never expired: drop them
  localStorage.removeItem('user')
  localStorage.removeItem('session_id')

  const tab = read(sessionStorage)
  if (tab?.user) return tab

  const remembered = read(localStorage)
  if (remembered?.user && remembered.expiresAt > Date.now()) return remembered

  localStorage.removeItem(KEY)
  return null
}

export function clearSession()
{
  sessionStorage.removeItem(KEY)
  localStorage.removeItem(KEY)
}

export const currentSessionId = () => loadSession()?.sessionId || null
