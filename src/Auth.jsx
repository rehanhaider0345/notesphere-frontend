import React, { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  User, Mail, Lock, Eye, EyeOff, ArrowRight, AlertTriangle, CircleCheck,
  Sparkles, Tag, Star, Moon, Sun
} from 'lucide-react'
import { useTheme } from './context/ThemeContext'
import API_BASE from './config/api'
import { saveSession } from './utils/session'
import logo from './assets/logo.png'

const safeParse = (text, fallback = null) =>
{
  try
  {
    return JSON.parse(text)
  }
  catch
  {
    console.log('INVALID JSON:', text)
    return fallback
  }
}

const floatAnim = (delay, rotate) => ({
  initial: { opacity: 0, y: 30, rotate },
  animate: { opacity: 1, y: [0, -10, 0], rotate },
  transition: {
    opacity: { duration: 0.6, delay },
    y: { duration: 6, delay, repeat: Infinity, ease: 'easeInOut' }
  }
})

function BrandPanel()
{
  return (
    <aside className="auth-brand">
      <motion.div className="blob b1" animate={{ x: [0, 30, 0], y: [0, 20, 0] }} transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }} />
      <motion.div className="blob b2" animate={{ x: [0, -20, 0], y: [0, -30, 0] }} transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }} />
      <motion.div className="blob b3" animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }} />

      <div className="auth-logo">
        <img src={logo} alt="" />
        NoteSphere
      </div>

      <div className="auth-stack" aria-hidden="true">
        <motion.div className="mini-note" style={{ left: '4%', top: 20, '--c': '#ff7675' }} {...floatAnim(0.15, -6)}>
          <span className="stripe" />
          <h4>Final Year Project</h4>
          <div className="bar" style={{ width: '90%' }} />
          <div className="bar" style={{ width: '65%' }} />
          <div className="tagrow"><i>#fyp</i><i style={{ '--t': '#e7f8ff' }}>#ideas</i></div>
        </motion.div>

        <motion.div className="mini-note" style={{ left: '38%', top: 0, '--c': '#5ec8e6' }} {...floatAnim(0.3, 4)}>
          <span className="stripe" />
          <h4>Reading list</h4>
          <div className="bar" style={{ width: '80%' }} />
          <div className="bar" style={{ width: '50%' }} />
          <div className="bar" style={{ width: '70%' }} />
        </motion.div>

        <motion.div className="mini-note" style={{ left: '20%', top: 120, width: 190, '--c': '#ffe066' }} {...floatAnim(0.45, -2)}>
          <span className="stripe" />
          <h4>Today ✦</h4>
          <div className="bar" style={{ width: '75%' }} />
          <div className="tagrow"><i style={{ '--t': '#fff6d6' }}>#todo</i></div>
        </motion.div>
      </div>

      <div className="auth-headline">
        <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.6 }}>
          Your ideas, <em>beautifully</em> organized.
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.6 }}>
          Capture thoughts in Markdown, tag them, star what matters, and find anything in a second.
        </motion.p>

        <motion.div className="auth-features" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.45 }}>
          <span><Sparkles size={14} /> Markdown</span>
          <span><Tag size={14} /> Smart tags</span>
          <span><Star size={14} /> Important notes</span>
          <span><Moon size={14} /> Dark mode</span>
        </motion.div>
      </div>

      <div className="auth-foot">© {new Date().getFullYear()} NoteSphere</div>
    </aside>
  )
}

function Auth({ onAuthSuccess })
{
  const { theme, setTheme } = useTheme()

  const [isLogin, setIsLogin] = useState(true)
  const [form, setForm] = useState({ username: '', email: '', password: '' })
  const [message, setMessage] = useState(null) // { type: 'error' | 'ok', text }
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [remember, setRemember] = useState(false)

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const switchMode = () =>
  {
    setIsLogin(v => !v)
    setMessage(null)
  }

  const handleSubmit = async (e) =>
  {
    e.preventDefault()
    setMessage(null)
    setLoading(true)

    try
    {
      const url = isLogin ? `${API_BASE}/login.php` : `${API_BASE}/signup.php`
      const payload = isLogin
        ? { username: form.username.trim(), password: form.password }
        : { ...form, username: form.username.trim(), email: form.email.trim() }

      const res = await fetch(url,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      const data = safeParse(await res.text())

      if (!data || data.status !== 'success')
      {
        setMessage({
          type: 'error',
          text: data?.message === 'Invalid login'
            ? 'Wrong username or password.'
            : data?.message || 'Something went wrong. Please try again.'
        })
        return
      }

      if (isLogin)
      {
        // never keep the password in the browser
        const { password, ...safeUser } = data.user
        saveSession(safeUser, data.session_id, remember)

        try
        {
          const themeRes = await fetch(`${API_BASE}/get_theme.php?user_id=${safeUser.user_id}`)
          const themeData = safeParse(await themeRes.text(), {})
          if (themeData?.theme) setTheme(themeData.theme)
        }
        catch (err)
        {
          console.log('Theme fetch failed:', err)
        }

        onAuthSuccess(safeUser)
      }
      else
      {
        setIsLogin(true)
        setForm(f => ({ ...f, email: '', password: '' }))
        setMessage({ type: 'ok', text: 'Account created. Sign in to continue.' })
      }
    }
    catch (err)
    {
      console.log('AUTH ERROR:', err)
      setMessage({ type: 'error', text: 'Server is waking up or unreachable. Try again in a moment.' })
    }
    finally
    {
      setLoading(false)
    }
  }

  return (
    <div className="auth">
      <BrandPanel />

      <button
        className="icon-btn auth-theme"
        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        data-tip={theme === 'dark' ? 'Light mode' : 'Dark mode'}
        data-tip-pos="bottom"
        aria-label="Toggle theme"
      >
        {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </button>

      <main className="auth-form-side">
        <motion.div
          className="auth-card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
        >
          <img className="mobile-logo" src={logo} alt="NoteSphere" />

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={isLogin ? 'login' : 'signup'}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.2 }}
            >
              <h2>{isLogin ? 'Welcome back' : 'Create your space'}</h2>
              <p className="lead">
                {isLogin
                  ? 'Sign in to pick up where you left off.'
                  : 'Start organizing your ideas in under a minute.'}
              </p>
            </motion.div>
          </AnimatePresence>

          <div className="segmented full" role="tablist">
            {[['login', 'Sign in'], ['signup', 'Sign up']].map(([key, label]) =>
            {
              const on = (key === 'login') === isLogin
              return (
                <button key={key} type="button" className={on ? 'on' : ''} onClick={() => !on && switchMode()}>
                  {on && <motion.span layoutId="auth-pill" className="seg-pill" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
                  {label}
                </button>
              )
            })}
          </div>

          <form onSubmit={handleSubmit}>
            <div className="field">
              <label className="field-label" htmlFor="username">Username</label>
              <div className="input-wrap">
                <User size={17} />
                <input
                  id="username"
                  className="input"
                  name="username"
                  placeholder="your-username"
                  value={form.username}
                  onChange={handleChange}
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            <AnimatePresence initial={false}>
              {!isLogin && (
                <motion.div
                  className="field"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.22 }}
                  style={{ overflow: 'hidden' }}
                >
                  <label className="field-label" htmlFor="email">Email</label>
                  <div className="input-wrap">
                    <Mail size={17} />
                    <input
                      id="email"
                      className="input"
                      name="email"
                      type="email"
                      placeholder="you@example.com"
                      value={form.email}
                      onChange={handleChange}
                      autoComplete="email"
                      required
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="field">
              <label className="field-label" htmlFor="password">Password</label>
              <div className="input-wrap">
                <Lock size={17} />
                <input
                  id="password"
                  className="input"
                  name="password"
                  type={showPass ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={form.password}
                  onChange={handleChange}
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  style={{ paddingRight: 46 }}
                  required
                />
                <button
                  type="button"
                  className="icon-btn sm input-action"
                  onClick={() => setShowPass(v => !v)}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {isLogin && (
              <label className="remember">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                <span className="remember-box" aria-hidden="true" />
                <span>
                  Remember me for 7 days
                  <small>Only on your own device. Otherwise you’re signed out when the tab closes.</small>
                </span>
              </label>
            )}

            <AnimatePresence>
              {message && (
                <motion.div
                  className={`auth-msg${message.type === 'ok' ? ' ok' : ''}`}
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1, x: message.type === 'error' ? [0, -6, 6, -3, 3, 0] : 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.35 }}
                >
                  {message.type === 'ok' ? <CircleCheck size={16} /> : <AlertTriangle size={16} />}
                  {message.text}
                </motion.div>
              )}
            </AnimatePresence>

            <button className="btn btn-primary btn-lg btn-block" disabled={loading} style={{ marginTop: 6 }}>
              {loading
                ? <><span className="spinner" /> {isLogin ? 'Signing in…' : 'Creating account…'}</>
                : <>{isLogin ? 'Sign in' : 'Create account'} <ArrowRight size={18} /></>}
            </button>
          </form>

          <p className="auth-switch">
            {isLogin ? "Don't have an account?" : 'Already have an account?'}
            <button type="button" onClick={switchMode}>
              {isLogin ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </motion.div>
      </main>
    </div>
  )
}

export default Auth
