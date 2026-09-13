import { useState, useRef, useEffect } from 'react'
import { useTranslation } from '../i18n'
import './LanguageSwitcher.css'

export default function LanguageSwitcher() {
  const { lang, languages, setLang, t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const ref = useRef(null)

  const current = languages.find(l => l.code === lang) || languages.find(l => l.is_default) || { flag: '🌍', native_name: 'English', code: 'en' }

  useEffect(() => {
    const onClickOutside = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    const onEsc = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('click', onClickOutside)
    document.addEventListener('keydown', onEsc)
    return () => { document.removeEventListener('click', onClickOutside); document.removeEventListener('keydown', onEsc) }
  }, [])

  const filtered = languages.filter(l => {
    if (!query) return true
    const q = query.toLowerCase()
    return l.name.toLowerCase().includes(q) || l.native_name.toLowerCase().includes(q) || l.code.toLowerCase().includes(q)
  })

  return (
    <div className="lang-switcher" ref={ref}>
      <button
        className="lang-trigger"
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t('common.language', 'Language')}
        onClick={() => setOpen(o => !o)}
      >
        <span className="lang-flag" aria-hidden="true">{current.flag}</span>
        <span className="lang-code">{current.code.toUpperCase()}</span>
        <span className="material-icons lang-chevron" aria-hidden="true">{open ? 'expand_less' : 'expand_more'}</span>
      </button>

      {open && (
        <div className="lang-dropdown" role="listbox" aria-label={t('common.selectLanguage', 'Select language')}>
          <div className="lang-search">
            <span className="material-icons" aria-hidden="true">search</span>
            <input
              autoFocus
              type="text"
              placeholder={t('common.search', 'Search')}
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
          </div>
          <div className="lang-list">
            {filtered.map(l => (
              <button
                key={l.code}
                role="option"
                aria-selected={l.code === lang}
                className={`lang-option${l.code === lang ? ' is-active' : ''}`}
                onClick={() => { setLang(l.code); setOpen(false); setQuery('') }}
              >
                <span className="lang-option-flag" aria-hidden="true">{l.flag}</span>
                <span className="lang-option-name">
                  <strong>{l.native_name}</strong>
                  <small>{l.name} · {l.code.toUpperCase()}</small>
                </span>
                {l.code === lang && <span className="material-icons lang-check" aria-hidden="true">check</span>}
              </button>
            ))}
            {filtered.length === 0 && <div className="lang-empty">No languages found.</div>}
          </div>
          <div className="lang-count">{filtered.length} / {languages.length} languages</div>
        </div>
      )}
    </div>
  )
}
