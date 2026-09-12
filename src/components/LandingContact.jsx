import { useEffect, useState } from 'react'
import logo from '../assets/logo.jpeg'
import useReveal from '../hooks/useReveal'
import './LandingContact.css'

const BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

const FALLBACK = {
  cards: [],
  campus: null,
  form: {
    label: 'GET IN TOUCH',
    title: 'Ready to Get Behind the Wheel?',
    description: 'Send an inquiry and our enrollment coordinator will reach out with available test dates and package options.',
    privacy: 'We respect your privacy. No spam. Instant confirmation receipt sent to your email.',
    program_options: ['Foundations Program'],
  },
}

const CONTACT_METHODS = [
  { value: 'call', label: 'Phone Call', icon: 'call' },
  { value: 'email', label: 'Email', icon: 'mail' },
  { value: 'sms', label: 'Text / SMS', icon: 'sms' },
]

function spotlight(e) {
  const el = e.currentTarget
  const r = el.getBoundingClientRect()
  el.style.setProperty('--sx', `${e.clientX - r.left}px`)
  el.style.setProperty('--sy', `${e.clientY - r.top}px`)
}

function hrefFor(card) {
  if (card.icon === 'call' || card.icon === 'phone' || card.icon === 'phone_in_talk') {
    return `tel:${card.line1.replace(/[^\d+]/g, '')}`
  }
  if (card.icon === 'mail' || card.icon === 'email') return `mailto:${card.line1}`
  return null
}

export default function LandingContact() {
  const [data, setData] = useState(null)
  const [form, setForm] = useState({
    name: '', email: '', phone: '', program: '', contact_method: 'call',
    message: '', has_learner_permit: false,
  })
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  useEffect(() => {
    fetch(`${BASE}/api/cms/contact/`)
      .then((r) => r.json())
      .then(setData)
      .catch(() => setData(FALLBACK))
  }, [])

  useReveal([data])

  const cards = data?.cards ?? FALLBACK.cards
  const campus = data?.campus ?? FALLBACK.campus
  const formSec = data?.form ?? FALLBACK.form

  const phoneCard = cards.find((c) => c.icon === 'call' || c.icon === 'phone')
  const phone = phoneCard?.line1 || '1-800-DRIVE-JJ'

  const mapsUrl = campus?.map_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${campus?.address_line1 || ''} ${campus?.address_line2 || ''}`.trim())}`

  const update = (key) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm((f) => ({ ...f, [key]: value }))
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.name.trim() || !form.email.trim() || !form.phone.trim() || !form.program.trim()) {
      setError('Please complete your full name, email, phone number and program of interest.')
      return
    }
    setSending(true)
    try {
      const res = await fetch(`${BASE}/api/cms/inquiries/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const json = await res.json()
      if (!res.ok || !json?.success) throw new Error(json?.error || 'Something went wrong')
      setForm({ name: '', email: '', phone: '', program: '', contact_method: 'call', message: '', has_learner_permit: false })
      setSent(true)
    } catch (err) {
      setError(err.message || 'Could not send your inquiry. Please try again.')
    } finally {
      setSending(false)
    }
  }

  if (!data) return (
    <section className="landing-contact" aria-busy="true" aria-label="Loading contact">
      <div className="landing-contact-inner">
        <div className="landing-contact-grid">
          <div className="landing-contact-details">
            <div className="skeleton-line skeleton-line--eyebrow" style={{ maxWidth: 180 }} />
            <div className="skeleton-line skeleton-line--title" style={{ maxWidth: 340 }} />
            <div className="skeleton-line" style={{ maxWidth: 420 }} />
            <div className="skeleton-line" style={{ maxWidth: 380 }} />
            <div className="skeleton-line" style={{ maxWidth: 400, marginBottom: 30 }} />
            <div className="skeleton-line skeleton-line--title" style={{ maxWidth: 300 }} />
            <div className="skeleton-line" style={{ maxWidth: 360 }} />
            <div className="skeleton-line" style={{ maxWidth: 320 }} />
          </div>
          <div className="skeleton ct-skeleton-card" style={{ minHeight: 520 }} />
        </div>
      </div>
    </section>
  )

  return (
    <section className="landing-contact" id="landing-contact" aria-label="Contact J & J Driving School">
      <span className="landing-contact-orb landing-contact-orb--a" aria-hidden="true" />
      <span className="landing-contact-orb landing-contact-orb--b" aria-hidden="true" />
      <div className="landing-contact-inner">
        <div className="landing-contact-grid">
          {/* ===== Details (left) ===== */}
          <aside data-reveal="left" className="landing-contact-details">
            <p className="landing-contact-eyebrow">{formSec.label}</p>
            <h2 className="landing-contact-title">{formSec.title}</h2>
            <p className="landing-contact-desc">{formSec.description}</p>

            {cards.length > 0 && (
              <div className="landing-contact-cards">
                {cards.slice(0, 4).map((card, i) => {
                  const href = hrefFor(card)
                  const inner = (
                    <>
                      <span className="landing-contact-card-icon"><span className="material-icons" aria-hidden="true">{card.icon}</span></span>
                      <p className="landing-contact-card-label">{card.label}</p>
                      <span className="landing-contact-card-line">{card.line1}</span>
                      {card.line2 && <span className="landing-contact-card-line landing-contact-card-line--sub">{card.line2}</span>}
                    </>
                  )
                  return href ? (
                    <a key={card.id} data-reveal="up" onMouseMove={spotlight} style={{ '--reveal-delay': `${i * 80}ms` }} className="landing-contact-card landing-contact-card--link" href={href}>{inner}</a>
                  ) : (
                    <article key={card.id} data-reveal="up" onMouseMove={spotlight} style={{ '--reveal-delay': `${i * 80}ms` }} className="landing-contact-card">{inner}</article>
                  )
                })}
              </div>
            )}

            {campus && (
              <div data-reveal="up" className="landing-contact-campus">
                <span className="landing-contact-campus-icon"><span className="material-icons" aria-hidden="true">place</span></span>
                <div className="landing-contact-campus-meta">
                  <strong>{campus.address_line1}</strong>
                  {campus.address_line2 && <span>{campus.address_line2}</span>}
                </div>
                <a className="landing-contact-directions" href={mapsUrl} target="_blank" rel="noopener noreferrer">
                  <span className="material-icons" aria-hidden="true">directions</span> Directions
                </a>
              </div>
            )}

            <a data-reveal="up" className="landing-contact-call" href={`tel:${phone.replace(/[^\d+]/g, '')}`}>
              <span className="material-icons" aria-hidden="true">phone_in_talk</span>
              <span><strong>Call us now</strong><small>{phone}</small></span>
            </a>
          </aside>

          {/* ===== Form (right) ===== */}
          <div data-reveal="right" className="landing-contact-form-wrap">
            <div className="landing-contact-form-card">
              {!sent ? (
                <>
                  <div className="landing-contact-form-head">
                    <span className="landing-contact-form-brand">
                      <img src={logo} alt="J & J Driving School" />
                      <span><strong>J&amp;J</strong> Driving School</span>
                    </span>
                    <p className="landing-contact-form-tag">Instant Response Intake</p>
                  </div>

                  <form className="landing-contact-form" onSubmit={onSubmit} noValidate>
                    <div className="landing-contact-row">
                      <label className="landing-contact-field">
                        <span className="landing-contact-field-label">Full Legal Name *</span>
                        <div className="landing-contact-input">
                          <span className="material-icons" aria-hidden="true">person</span>
                          <input type="text" value={form.name} onChange={update('name')} placeholder="e.g. Jane Doe" required />
                        </div>
                      </label>
                      <label className="landing-contact-field">
                        <span className="landing-contact-field-label">Email Address *</span>
                        <div className="landing-contact-input">
                          <span className="material-icons" aria-hidden="true">mail</span>
                          <input type="email" value={form.email} onChange={update('email')} placeholder="you@example.com" required />
                        </div>
                      </label>
                    </div>

                    <div className="landing-contact-row">
                      <label className="landing-contact-field">
                        <span className="landing-contact-field-label">Contact Phone *</span>
                        <div className="landing-contact-input">
                          <span className="material-icons" aria-hidden="true">call</span>
                          <input type="tel" value={form.phone} onChange={update('phone')} placeholder="(718) 555-0000" required />
                        </div>
                      </label>
                      <label className="landing-contact-field">
                        <span className="landing-contact-field-label">Program of Interest *</span>
                        <div className="landing-contact-input landing-contact-input--select">
                          <span className="material-icons" aria-hidden="true">menu_book</span>
                          <select value={form.program} onChange={update('program')} required>
                            <option value="" disabled>Select a program…</option>
                            {formSec.program_options.map((p) => <option key={p} value={p}>{p}</option>)}
                          </select>
                          <span className="material-icons landing-contact-select-arrow" aria-hidden="true">expand_more</span>
                        </div>
                      </label>
                    </div>

                    <div className="landing-contact-field">
                      <span className="landing-contact-field-label">Preferred Contact Method</span>
                      <div className="landing-contact-methods">
                        {CONTACT_METHODS.map((m) => (
                          <button
                            key={m.value}
                            type="button"
                            className={`landing-contact-method${form.contact_method === m.value ? ' is-active' : ''}`}
                            onClick={() => setForm((f) => ({ ...f, contact_method: m.value }))}
                            aria-pressed={form.contact_method === m.value}
                          >
                            <span className="material-icons" aria-hidden="true">{m.icon}</span> {m.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <label className="landing-contact-field">
                      <span className="landing-contact-field-label">Message / Additional Notes</span>
                      <div className="landing-contact-input landing-contact-input--area">
                        <textarea rows="3" value={form.message} onChange={update('message')} placeholder="Tell us about your experience, preferred times, or questions…" />
                      </div>
                    </label>

                    <label className="landing-contact-check">
                      <input type="checkbox" checked={form.has_learner_permit} onChange={update('has_learner_permit')} />
                      <span className="landing-contact-check-box"><span className="material-icons" aria-hidden="true">check</span></span>
                      <span>I have an active learner permit (NYS DMV Photo Permit or official out-of-state transfer document).</span>
                    </label>

                    {error && <p className="landing-contact-error" role="alert">{error}</p>}

                    <button className="landing-contact-submit" type="submit" disabled={sending}>
                      {sending ? 'Sending…' : 'Submit Inquiry & Request Callback'}
                      {!sending && <span className="material-icons" aria-hidden="true">arrow_forward</span>}
                    </button>
                    {formSec.privacy && <p className="landing-contact-privacy">{formSec.privacy}</p>}
                  </form>
                </>
              ) : (
                <div className="landing-contact-success">
                  <span className="landing-contact-success-check"><span className="material-icons" aria-hidden="true">task_alt</span></span>
                  <h3 className="landing-contact-success-title">Inquiry Submitted!</h3>
                  <p className="landing-contact-success-text">
                    Thanks for reaching out. Our enrollment coordinator will contact you shortly with
                    available test dates and package pricing. A confirmation has been sent to your email.
                  </p>
                  <button className="landing-contact-submit" type="button" onClick={() => setSent(false)}>
                    Send Another Message <span className="material-icons" aria-hidden="true">refresh</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}