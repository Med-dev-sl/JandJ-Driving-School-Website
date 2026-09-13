import { createContext, useContext, useEffect, useState, useCallback } from 'react'

const STORAGE_KEY = 'jandj-lang'
const DEFAULT_LANG = 'en'

const LanguageContext = createContext(null)

export function LanguageProvider({ children }) {
  const [languages, setLanguages] = useState([])
  const [lang, setLangState] = useState(() => localStorage.getItem(STORAGE_KEY) || DEFAULT_LANG)
  const [translations, setTranslations] = useState({})
  const [direction, setDirection] = useState('ltr')
  const [loading, setLoading] = useState(true)

  const apiBase = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

  // Load languages list once
  useEffect(() => {
    fetch(`${apiBase}/api/cms/languages/`)
      .then(r => r.json())
      .then(d => {
        setLanguages(d.languages || [])
        // if stored lang not in list, fallback to default
        if (d.languages && d.languages.length) {
          const codes = d.languages.map(l => l.code)
          const stored = localStorage.getItem(STORAGE_KEY)
          if (!stored || !codes.includes(stored)) {
            const def = d.default || 'en'
            if (codes.includes(def)) {
              localStorage.setItem(STORAGE_KEY, def)
              setLangState(def)
            }
          }
        }
      })
      .catch(() => {})
  }, [apiBase])

  // Load translations for current lang
  useEffect(() => {
    setLoading(true)
    fetch(`${apiBase}/api/cms/translations/?lang=${encodeURIComponent(lang)}`)
      .then(r => r.json())
      .then(d => {
        setTranslations(d.flat || {})
        setDirection(d.direction || 'ltr')
        document.documentElement.lang = d.lang || lang
        document.documentElement.dir = d.direction || 'ltr'
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [lang, apiBase])

  const setLang = useCallback((code) => {
    localStorage.setItem(STORAGE_KEY, code)
    setLangState(code)
  }, [])

  const t = useCallback((key, fallbackOrParams, maybeParams) => {
    // t("header.nav.about") or t("header.nav.about", "About") or t("footer.copyright", {year: 2026})
    let fallback = undefined
    let params = undefined
    if (typeof fallbackOrParams === 'string') {
      fallback = fallbackOrParams
      params = maybeParams
    } else if (fallbackOrParams && typeof fallbackOrParams === 'object') {
      params = fallbackOrParams
    }
    let val = translations[key]
    if (val === undefined || val === '') val = fallback !== undefined ? fallback : key
    if (params && typeof val === 'string') {
      Object.entries(params).forEach(([k, v]) => {
        val = val.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v))
      })
    }
    return val
  }, [translations])

  const value = { lang, languages, translations, direction, loading, setLang, t }
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useTranslation() {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('useTranslation must be used within LanguageProvider')
  return ctx
}

export function useT() {
  return useTranslation().t
}
