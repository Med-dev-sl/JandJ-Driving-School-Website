import { useState, useEffect } from 'react'
import { getTheme, applyTheme, initTheme, subscribeTheme } from '../theme'
import './ThemeToggle.css'

export default function ThemeToggle() {
  const [theme, setTheme] = useState(() => {
    initTheme()
    return getTheme()
  })
  const [hint, setHint] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setHint(true), 900)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    const unsubscribe = subscribeTheme((next) => setTheme(next))
    return unsubscribe
  }, [])

  const toggle = () => {
    applyTheme(theme === 'light' ? 'dark' : 'light')
    setTheme(theme === 'light' ? 'dark' : 'light')
    setHint(false)
  }

  return (
    <button
      type="button"
      className={`theme-fab theme-fab--${theme}`}
      onClick={toggle}
      aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
      title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
    >
      <span className="theme-hint" aria-hidden="true">
        <span className="material-icons">auto_awesome</span> {theme === 'light' ? 'Dark mode' : 'Light mode'}
      </span>
      <span className="theme-fab-icons" aria-hidden="true">
        <span className="theme-sun material-icons">light_mode</span>
        <span className="theme-moon material-icons">dark_mode</span>
      </span>
    </button>
  )
}