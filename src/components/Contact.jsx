import { useEffect, useState } from 'react'
import logo from '../assets/logo.jpeg'
import useReveal from '../hooks/useReveal'
import { useTranslation } from '../i18n'
import './Contact.css'

const BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

const FALLBACK = {
  hero: {
    title: 'Get in Touch with J & J Driving School',
    subtitle: '',
    image: null,
    call_btn_text: 'Call 1-800-DRIVE-JJ',
    call_btn_phone: '1-800-DRIVE-JJ',
    consult_btn_text: 'Book Consultation',
  },
  form: {
    label: 'INSTANT RESPONSE INTAKE',
    title: 'Send an Inquiry or Schedule a Consultation',
    description: '',
    privacy: 'We respect your privacy. No spam. Instant confirmation receipt sent to your email.',
    program_options: ['Foundations Program'],
  },
  cards: [],
  campus: null,
  desk: { label: 'DESK SERVICES AVAILABLE ON-SITE', services: [] },
  service_areas: { title: '', description: '', areas: [], note: '' },
  fleet: { title: '', description: '' },
  faq: { label: '', title: '', description: '', items: [] },
  cta: { label: '', title: '', description: '', phone: '', map_text: '' },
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

function ContactMarquee({ items }) {
  if (!items || items.length === 0) return null
  const loop = [...items, ...items]
  return (
    <section className="ct-marquee" aria-hidden="true">
      <div className="ct-marquee-track">
        {[0, 1].map((group) => (
          <div className="ct-marquee-group" key={group}>
            {loop.map((item, i) => (
              <span className="ct-marquee-item" key={i}>
                <span className="ct-marquee-icon material-icons" aria-hidden="true">{item.icon}</span>
                <span className="ct-marquee-word">{item.text}</span>
                <span className="ct-marquee-dot">✦</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </section>
  )
}

function SuccessModal({ open, onClose }) {
  const { t } = useTranslation()
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    const onEsc = (e) => { if (e.key === 'Escape') onClose() }
    if (open) document.addEventListener('keydown', onEsc)
    return () => {
      document.body.style.overflow = ''
      document.removeEventListener('keydown', onEsc)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="ct-modal" role="dialog" aria-modal="true" aria-label={t('contact.form.success', 'Inquiry submitted')}>
      <div className="ct-modal-backdrop" onClick={onClose} aria-hidden="true" />
      <div className="ct-modal-card">
        <button className="ct-modal-close" type="button" onClick={onClose} aria-label={t('common.close', 'Close')}>
          <span className="material-icons" aria-hidden="true">close</span>
        </button>
        <div className="ct-modal-brand">
          <img src={logo} alt="J & J Driving School" />
          <span className="ct-modal-brand-name"><strong>J&amp;J</strong> Driving School</span>
        </div>
        <span className="ct-modal-check">
          <span className="material-icons" aria-hidden="true">task_alt</span>
        </span>
        <h3 className="ct-modal-title">{t('contact.form.success', 'Inquiry Submitted!')}</h3>
        <p className="ct-modal-text">
          {t('contact.form.successDetail', 'Thanks for reaching out. Our enrollment coordinator will contact you shortly with available test dates and package pricing. A confirmation has been sent to your email.')}
        </p>
        <button className="ct-modal-cta" type="button" onClick={onClose}>
          {t('contact.form.back', 'Back to Page')} <span className="material-icons" aria-hidden="true">arrow_forward</span>
        </button>
      </div>
    </div>
  )
}

function FaqItem({ item, index, open, onToggle }) {
  return (
    <div className={`ct-faq-item${open ? ' is-open' : ''}`} onMouseMove={spotlight}>
      <button className="ct-faq-q" type="button" aria-expanded={open} onClick={onToggle}>
        <span className="ct-faq-num">{String(index + 1).padStart(2, '0')}</span>
        <span className="ct-faq-question">{item.question}</span>
        <span className="ct-faq-icon" aria-hidden="true"><span className="material-icons">add</span></span>
      </button>
      <div className="ct-faq-a"><p>{item.answer}</p></div>
    </div>
  )
}

export default function Contact() {
  const { t } = useTranslation()
  const [data, setData] = useState(null)
  const [openFaq, setOpenFaq] = useState(0)
  const [form, setForm] = useState({
    name: '', email: '', phone: '', program: '', contact_method: 'call',
    message: '', has_learner_permit: false,
  })
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)

  useEffect(() => {
    fetch(`${BASE}/api/cms/contact/`)
      .then((r) => r.json())
      .then(setData)
      .catch(() => setData(FALLBACK))
  }, [])

  useReveal([data])

  if (!data) return (
    <main className="app-shell">
      <section className="contact" aria-busy="true" aria-label="Loading contact page">
        <div className="contact-inner">
          <div className="skeleton ct-skeleton-hero" />
          <div className="ct-skeleton-cards">{[1, 2, 3, 4].map((i) => <div className="skeleton ct-skeleton-card" key={i} />)}</div>
        </div>
      </section>
    </main>
  )

  const hero = data?.hero ?? FALLBACK.hero
  const formSec = data?.form ?? FALLBACK.form
  const heroTitle = hero.title || t('contact.heroTitle', FALLBACK.hero.title)
  const formTitle = formSec.title || t('contact.formTitle', FALLBACK.form.title)
  const formPrivacy = formSec.privacy || t('contact.form.privacy', FALLBACK.form.privacy)
  const campus = data?.campus
  const desk = data?.desk ?? FALLBACK.desk
  const areas = data?.service_areas ?? FALLBACK.service_areas
  const fleet = data?.fleet ?? FALLBACK.fleet
  const faq = data?.faq ?? FALLBACK.faq
  const cta = data?.cta ?? FALLBACK.cta
  const cards = data?.cards ?? FALLBACK.cards

  const marqueeItems = Array.from(
    new Map(cards.filter((c) => c.line1).map((c) => [c.line1, { icon: c.icon, text: c.line1 }])).values()
  )

  const mapsUrl = campus?.map_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${campus?.address_line1 || ''} ${campus?.address_line2 || ''}`.trim())}`

  const update = (key) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm((f) => ({ ...f, [key]: value }))
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.name.trim() || !form.email.trim() || !form.phone.trim() || !form.program.trim()) {
      setError(t('contact.form.errorRequired', 'Please complete your full name, email, phone number and program of interest.'))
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
      setModalOpen(true)
    } catch (err) {
      setError(err.message || t('contact.form.errorGeneric', 'Could not send your inquiry. Please try again.'))
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      {/* ===== Hero ===== */}
      <section className={`ct-hero${hero.image ? ' ct-hero--bg' : ''}`} style={hero.image ? { backgroundImage: `url(${hero.image})` } : undefined}>
        <div className="ct-hero-overlay" aria-hidden="true" />
        <div className="ct-hero-pattern" aria-hidden="true" />
        <span className="ct-hero-orb ct-hero-orb--a" aria-hidden="true" />
        <span className="ct-hero-orb ct-hero-orb--b" aria-hidden="true" />
        <div className="contact-inner">
          <p data-reveal="up" className="ct-hero-eyebrow"><span className="material-icons" aria-hidden="true">contact_support</span> {t('contact.eyebrow', 'Contact Us')}</p>
          <h1 data-reveal="up" style={{ '--reveal-delay': '70ms' }} className="ct-hero-title">{heroTitle}</h1>
          {hero.subtitle && <p data-reveal="up" style={{ '--reveal-delay': '130ms' }} className="ct-hero-subtitle">{hero.subtitle}</p>}
          <div className="ct-hero-actions">
            <a data-reveal="up" style={{ '--reveal-delay': '190ms' }} className="ct-hero-btn ct-hero-btn--primary" href={`tel:${hero.call_btn_phone}`}>
              <span className="material-icons" aria-hidden="true">phone_in_talk</span> {hero.call_btn_text || t('contact.heroCall', 'Call 1-800-DRIVE-JJ')}
            </a>
            <a data-reveal="up" style={{ '--reveal-delay': '250ms' }} className="ct-hero-btn ct-hero-btn--ghost" href="#inquiry-form">
              <span className="material-icons" aria-hidden="true">edit_calendar</span> {hero.consult_btn_text || t('contact.heroConsult', 'Book Consultation')}
            </a>
          </div>
        </div>
      </section>

      {/* ===== Contact cards ===== */}
      {cards.length > 0 && (
        <section className="ct-cards-section">
          <div className="contact-inner">
            <div className="ct-cards-grid">
              {cards.map((card, i) => (
                <article key={card.id} data-reveal="up" onMouseMove={spotlight} style={{ '--reveal-delay': `${i * 90}ms` }} className="ct-card">
                  <span className="ct-card-icon"><span className="material-icons" aria-hidden="true">{card.icon}</span></span>
                  <p className="ct-card-label">{card.label}</p>
                  <h3 className="ct-card-title">{card.title}</h3>
                  {card.description && <p className="ct-card-desc">{card.description}</p>}
                  <div className="ct-card-lines">
                    <span className="ct-card-line">{card.line1}</span>
                    {card.line2 && <span className="ct-card-line">{card.line2}</span>}
                  </div>
</article>
            ))}
            </div>
          </div>
        </section>
      )}

      {/* ===== Marquee ===== */}
      {marqueeItems.length > 0 && <ContactMarquee items={marqueeItems} />}

      {/* ===== Inquiry form ===== */}
      <section className="ct-form-section" id="inquiry-form">
        <div className="contact-inner">
          <div data-reveal="zoom" className="ct-form-card">
            <p className="ct-form-label">{formSec.label || t('contact.formLabel', 'INSTANT RESPONSE INTAKE')}</p>
            <h2 className="ct-form-title">{formTitle}</h2>
            {formSec.description && <p className="ct-form-desc">{formSec.description}</p>}

            <form className="ct-form" onSubmit={onSubmit} noValidate>
              <div className="ct-field-row">
                <label className="ct-field">
                  <span className="ct-field-label">{t('contact.form.name', 'Full name')} *</span>
                  <div className="ct-input">
                    <span className="material-icons" aria-hidden="true">person</span>
                    <input type="text" value={form.name} onChange={update('name')} placeholder={t('contact.form.namePlaceholder', 'e.g. Jane Doe')} required />
                  </div>
                </label>
                <label className="ct-field">
                  <span className="ct-field-label">{t('contact.form.email', 'Email')} *</span>
                  <div className="ct-input">
                    <span className="material-icons" aria-hidden="true">mail</span>
                    <input type="email" value={form.email} onChange={update('email')} placeholder="you@example.com" required />
                  </div>
                </label>
              </div>

              <div className="ct-field-row">
                <label className="ct-field">
                  <span className="ct-field-label">{t('contact.form.phone', 'Phone')} *</span>
                  <div className="ct-input">
                    <span className="material-icons" aria-hidden="true">call</span>
                    <input type="tel" value={form.phone} onChange={update('phone')} placeholder="(718) 555-0000" required />
                  </div>
                </label>
                <label className="ct-field">
                  <span className="ct-field-label">{t('contact.form.program', 'Program of interest')} *</span>
                  <div className="ct-input ct-input--select">
                    <span className="material-icons" aria-hidden="true">menu_book</span>
                    <select value={form.program} onChange={update('program')} required>
                      <option value="" disabled>{t('contact.form.programPlaceholder', 'Select a program…')}</option>
                      {formSec.program_options.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                    <span className="material-icons ct-select-arrow" aria-hidden="true">expand_more</span>
                  </div>
                </label>
              </div>

              <div className="ct-field">
                <span className="ct-field-label">{t('contact.form.contactMethod', 'Preferred Contact Method')}</span>
                <div className="ct-methods">
                  {CONTACT_METHODS.map((m) => (
                    <button
                      key={m.value}
                      type="button"
                      className={`ct-method${form.contact_method === m.value ? ' is-active' : ''}`}
                      onClick={() => setForm((f) => ({ ...f, contact_method: m.value }))}
                      aria-pressed={form.contact_method === m.value}
                    >
                      <span className="material-icons" aria-hidden="true">{m.icon}</span> {t(`contact.method.${m.value}`, m.label)}
                    </button>
                  ))}
                </div>
              </div>

              <label className="ct-field">
                <span className="ct-field-label">{t('contact.form.message', 'Message')}</span>
                <div className="ct-input ct-input--area">
                  <textarea rows="4" value={form.message} onChange={update('message')} placeholder={t('contact.form.messagePlaceholder', 'Tell us about your experience, preferred times, or questions…')} />
                </div>
              </label>

              <label className="ct-check">
                <input type="checkbox" checked={form.has_learner_permit} onChange={update('has_learner_permit')} />
                <span className="ct-check-box"><span className="material-icons" aria-hidden="true">check</span></span>
                <span>{t('contact.form.learnerPermit', 'I have an active learner permit (NYS DMV Photo Permit or official out-of-state transfer document).')}</span>
              </label>

              {error && <p className="ct-form-error" role="alert">{error}</p>}

              <button className="ct-submit" type="submit" disabled={sending}>
                {sending ? t('contact.form.sending', 'Sending…') : t('contact.form.submit', 'Send Inquiry')}
                {!sending && <span className="material-icons" aria-hidden="true">arrow_forward</span>}
              </button>
              {formPrivacy && <p className="ct-form-privacy">{formPrivacy}</p>}
            </form>
          </div>
        </div>
      </section>

      {/* ===== Main campus & dispatch ===== */}
      {campus && (
        <section className="ct-campus">
          <div className="contact-inner">
            <div className="ct-campus-grid">
              <div data-reveal="left" className="ct-campus-main">
                <p className="ct-campus-label">{campus.label}</p>
                <h2 className="ct-campus-title">{campus.title}</h2>
                <p className="ct-campus-subtitle">{campus.subtitle}</p>
                {campus.description && <p className="ct-campus-desc">{campus.description}</p>}
                <div className="ct-map">
                  {campus.map_url
                    ? <iframe title="J & J Driving School Map" src={campus.map_url} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
                    : (
                      <div className="ct-map-placeholder">
                        <span className="material-icons" aria-hidden="true">location_on</span>
                        <strong>{campus.address_line1}</strong>
                        <span>{campus.address_line2}</span>
                      </div>
                    )}
                </div>
                <div className="ct-campus-address">
                  <span className="material-icons" aria-hidden="true">place</span>
                  <div>
                    <strong>{campus.address_line1}</strong>
                    <span>{campus.address_line2}</span>
                  </div>
                  <a className="ct-directions" href={mapsUrl} target="_blank" rel="noopener noreferrer">
                    <span className="material-icons" aria-hidden="true">directions</span> {campus.directions_text}
                  </a>
                </div>
              </div>

              <div data-reveal="right" className="ct-campus-side">
                <div className="ct-desk">
                  <p className="ct-desk-label"><span className="material-icons" aria-hidden="true">verified_user</span>{desk.label}</p>
                  <ul className="ct-desk-list">
                    {desk.services.map((s, i) => (
                      <li key={i}><span className="material-icons" aria-hidden="true">check_circle</span>{s}</li>
                    ))}
                  </ul>
                </div>

                <div className="ct-fleet">
                  <span className="ct-fleet-icon"><span className="material-icons" aria-hidden="true">minor_crash</span></span>
                  <div>
                    <h3 className="ct-fleet-title">{fleet.title}</h3>
                    {fleet.description && <p className="ct-fleet-desc">{fleet.description}</p>}
                  </div>
                </div>
              </div>
            </div>

            {(areas.areas.length > 0) && (
              <div className="ct-areas">
                <h3 className="ct-areas-title"><span className="material-icons" aria-hidden="true">local_shipping</span>{areas.title}</h3>
                {areas.description && <p className="ct-areas-desc">{areas.description}</p>}
                <div className="ct-areas-chips">
                  {areas.areas.map((a, i) => <span key={i} className="ct-area-chip"><span className="material-icons" aria-hidden="true">location_on</span>{a}</span>)}
                  {areas.note && <span className="ct-area-chip ct-area-chip--note">{areas.note}</span>}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ===== FAQ ===== */}
      {faq.items.length > 0 && (
        <section className="ct-faq">
          <div className="contact-inner">
            <div className="ct-faq-head">
              <p data-reveal="up" className="ct-faq-label">{faq.label}</p>
              <h2 data-reveal="up" style={{ '--reveal-delay': '70ms' }} className="ct-faq-title">{faq.title}</h2>
              {faq.description && <p data-reveal="up" style={{ '--reveal-delay': '120ms' }} className="ct-faq-desc">{faq.description}</p>}
            </div>
            <div className="ct-faq-list">
              {faq.items.map((item, i) => (
                <div key={item.id} data-reveal="up" style={{ '--reveal-delay': `${(i % 3) * 70}ms` }}>
                  <FaqItem item={item} index={i} open={openFaq === i} onToggle={() => setOpenFaq(openFaq === i ? -1 : i)} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ===== Immediate assistance ===== */}
      {cta.title && (
        <section className="ct-cta">
          <div className="contact-inner">
            <div data-reveal="zoom" className="ct-cta-card">
              <span className="ct-cta-glow" aria-hidden="true" />
              <span className="ct-cta-icon"><span className="material-icons" aria-hidden="true">support_agent</span></span>
              <p className="ct-cta-label">{cta.label}</p>
              <h2 className="ct-cta-title">{cta.title}</h2>
              {cta.description && <p className="ct-cta-desc">{cta.description}</p>}
              <div className="ct-cta-actions">
                <a className="ct-cta-btn ct-cta-btn--primary" href={`tel:${cta.phone}`}>
                  <span className="material-icons" aria-hidden="true">phone_enabled</span> {cta.phone}
                </a>
                <a className="ct-cta-btn ct-cta-btn--ghost" href={mapsUrl} target="_blank" rel="noopener noreferrer">
                  <span className="material-icons" aria-hidden="true">map</span> {cta.map_text}
                </a>
              </div>
            </div>
          </div>
        </section>
      )}

      <SuccessModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  )
}