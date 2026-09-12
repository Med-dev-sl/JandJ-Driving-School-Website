export const THEME_KEY = 'jandj-site-theme'

export function getTheme() {
  try {
    return localStorage.getItem(THEME_KEY) || 'light'
  } catch {
    return 'light'
  }
}

export function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme)
  try {
    localStorage.setItem(THEME_KEY, theme)
  } catch {
    /* ignore */
  }
}

export function initTheme() {
  applyTheme(getTheme())
}

export function subscribeTheme(cb) {
  const el = document.documentElement
  const observer = new MutationObserver(() => {
    cb(el.getAttribute('data-theme') || 'light')
  })
  observer.observe(el, { attributes: true, attributeFilter: ['data-theme'] })
  return () => observer.disconnect()
}