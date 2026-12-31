import { useEffect, useRef, useState } from 'react'
import logo from '../assets/logo.jpeg'
import { initTheme, subscribeTheme } from '../theme'
import { useTranslation } from '../i18n'
import './ChatBot.css'

const BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
const STORAGE_KEY = 'jandj-chat-v1'

const DEFAULT_CHIPS = [
  'What programs do you offer?',
  'How much does it cost?',
  'Where are you located?',
  'Book a lesson',
]

const GREETING = {
  role: 'bot',
  text: 'Hello! Welcome to **J & J Driving School**.\nI\u2019m your AI assistant, trained on everything on our site. Ask me about our programs, prices, locations, coverage areas, or booking a lesson.',
  ts: Date.now(),
}

function bold(line, key) {
  const parts = line.split(/\*\*(.+?)\*\*/g)
  return parts
    .filter((p, i) => i % 2 === 0 || p)
    .map((p, i) => (i % 2 === 1 ? <strong key={`${key}-${i}`}>{p}</strong> : <span key={`${key}-${i}`}>{p}</span>))
}

function renderText(text) {
  const lines = text.split('\n')
  const out = []
  let bullets = []
  let idx = 0

  const flush = () => {
    if (bullets.length) {
      out.push(
        <ul key={`ul-${idx}`}>
          {bullets.map((b, i) => (
            <li key={i}>{bold(b.replace(/^\*\s*/, ''), idx + '-' + i)}</li>
          ))}
        </ul>
      )
      bullets = []
      idx += 1
    }
  }

  lines.forEach((line) => {
    const trimmed = line.trim()
    if (trimmed.startsWith('* ')) {
      bullets.push(trimmed)
    } else {
      flush()
      if (trimmed) {
        out.push(<p key={`p-${idx}`}>{bold(trimmed, idx)}</p>)
        idx += 1
      }
    }
  })
  flush()

  return out
}

function AutoScroll({ children, typing }) {
  const { t } = useTranslation()
  const endRef = useRef(null)
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [children, typing])
  return (
    <div className="chat-scroll">
      {children}
      {typing && (
        <div className="chat-msg chat-msg--bot">
          <span className="chat-avatar" aria-hidden="true">
            <img src={logo} alt="" />
          </span>
          <div className="chat-bubble chat-typing" aria-label={t('chatbot.typing', 'Assistant is typing')}>
            <span />
            <span />
            <span />
          </div>
        </div>
      )}
      <div ref={endRef} />
    </div>
  )
}

export default function ChatBot() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [theme, setTheme] = useState(() => {
    initTheme()
    return document.documentElement.getAttribute('data-theme') || 'light'
  })
  const [messages, setMessages] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) return JSON.parse(saved)
    } catch {
      /* ignore */
    }
    return [{ role: 'bot', text: t('chatbot.greeting', GREETING.text), ts: Date.now() }]
  })
  const [input, setInput] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [typing, setTyping] = useState(false)
  const [tooltip, setTooltip] = useState(true)
  const [unread, setUnread] = useState(1)
  const busyRef = useRef(false)
  const inputRef = useRef(null)
  const fabRef = useRef(null)

  useEffect(() => {
    const t = setTimeout(() => setTooltip(false), 5000)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    if (open) setTooltip(false)
  }, [open])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages))
    } catch {
      /* ignore */
    }
  }, [messages])

  useEffect(() => {
    const unsubscribe = subscribeTheme((next) => setTheme(next))
    return unsubscribe
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && open) {
        setOpen(false)
        fabRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const toggle = () => {
    setOpen((o) => {
      const next = !o
      if (next) {
        setTooltip(false)
        setUnread(0)
        setTimeout(() => inputRef.current?.focus(), 220)
      }
      return next
    })
  }

  const send = async (text) => {
    const trimmed = (text ?? input).trim()
    if (!trimmed || busyRef.current) return
    busyRef.current = true
    setInput('')
    setSuggestions([])
    setMessages((m) => [...m, { role: 'user', text: trimmed, ts: Date.now() }])
    setTyping(true)
    try {
      const res = await fetch(`${BASE}/api/cms/chat/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed }),
      })
      const data = await res.json()
      if (res.ok && data.reply) {
        setMessages((m) => [...m, { role: 'bot', text: data.reply, ts: Date.now() }])
        if (data.chips && data.chips.length) {
          setSuggestions(data.chips.slice(0, 4))
        }
      } else {
        setMessages((m) => [
          ...m,
          { role: 'bot', text: 'Sorry, I ran into a connection issue. Please try again in a moment.', ts: Date.now() },
        ])
      }
    } catch {
      setMessages((m) => [
        ...m,
        { role: 'bot', text: 'Sorry, I could not reach the server. Check that the Django backend is running and try again.', ts: Date.now() },
      ])
    } finally {
      busyRef.current = false
      setTyping(false)
    }
  }

  const clearChat = () => {
    setMessages([{ role: 'bot', text: t('chatbot.greeting', GREETING.text), ts: Date.now() }])
    setSuggestions([])
  }

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send()
    }
  }

  return (
    <div className={`chatbot chatbot--${theme}`}>
      <div className={`chat-tooltip${tooltip && !open ? ' is-visible' : ''}`} aria-hidden="true">
        <span className="material-icons">auto_awesome</span>
        {t('chatbot.greeting', 'Hi! I can answer anything about J&J — try me.')}
      </div>

      <button
        ref={fabRef}
        type="button"
        className={`chat-fab${open ? ' is-open' : ''}`}
        onClick={toggle}
        aria-label={open ? t('chatbot.close', 'Close chat') : t('chatbot.open', 'Open chat assistant')}
        aria-expanded={open}
      >
        <span className="chat-fab-icon chat-fab-icon--open">
          <span className="material-icons">chat_bubble</span>
        </span>
        <span className="chat-fab-icon chat-fab-icon--close">
          <span className="material-icons">close</span>
        </span>
        {unread > 0 && !open && <span className="chat-unread">{unread}</span>}
      </button>

      {open && (
        <div className="chat-panel" role="dialog" aria-label={t('chatbot.title', 'J & J Assistant')}>
          <header className="chat-header">
            <span className="chat-avatar">
              <img src={logo} alt="" />
            </span>
            <div className="chat-header-copy">
              <strong className="chat-title">{t('chatbot.title', 'J & J Assistant')}</strong>
              <span className="chat-status">
                <span className="chat-status-dot" /> {t('chatbot.status', 'Online · trained on site data')}
              </span>
            </div>
            <div className="chat-header-actions">
              <button type="button" className="chat-icon-btn" onClick={clearChat} aria-label={t('chatbot.clear', 'Clear conversation')}>
                <span className="material-icons">delete_sweep</span>
              </button>
              <button type="button" className="chat-icon-btn" onClick={() => setOpen(false)} aria-label={t('chatbot.close', 'Close chat')}>
                <span className="material-icons">close</span>
              </button>
            </div>
          </header>

          <AutoScroll typing={typing}>
            {messages.map((m, i) => (
              <div key={i} className={`chat-msg chat-msg--${m.role === 'user' ? 'user' : 'bot'}`}>
                {m.role === 'bot' && (
                  <span className="chat-avatar">
                    <img src={logo} alt="" />
                  </span>
                )}
                <div className="chat-msg-content">
                  <div className={`chat-bubble chat-bubble--${m.role === 'user' ? 'user' : 'bot'}`}>
                    {m.role === 'user' ? m.text : renderText(m.text)}
                  </div>
                  <span className="chat-time">
                    {new Date(m.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ))}
          </AutoScroll>

          {suggestions.length > 0 && !typing && (
            <div className="chat-suggestions">
              {suggestions.map((s) => (
                <button key={s} type="button" className="chat-chip" onClick={() => send(s)}>
                  {s}
                </button>
              ))}
            </div>
          )}

          <form
            className="chat-composer"
            onSubmit={(e) => {
              e.preventDefault()
              send()
            }}
          >
            <label className="sr-only" htmlFor="chat-input">{t('chatbot.placeholder', 'Ask about programs, pricing, or schedules...')}</label>
            <textarea
              id="chat-input"
              ref={inputRef}
              className="chat-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              rows={1}
              placeholder={t('chatbot.placeholder', 'Ask about programs, pricing, or schedules...')}
              aria-label={t('chatbot.placeholder', 'Ask about programs, pricing, or schedules...')}
            />
            <button type="submit" className="chat-send" disabled={!input.trim() || typing} aria-label={t('chatbot.send', 'Send')}>
              <span className="material-icons">arrow_upward</span> <span className="sr-only">{t('chatbot.send', 'Send')}</span>
            </button>
          </form>
        </div>
      )}
    </div>
  )
}