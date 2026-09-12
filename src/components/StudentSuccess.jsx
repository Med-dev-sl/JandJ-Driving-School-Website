import { useEffect, useState } from 'react'
import useReveal from '../hooks/useReveal'
import './StudentSuccess.css'

const STAR_KEYS = [1, 2, 3, 4, 5]

const FALLBACK = {
  label: 'STUDENT SUCCESS',
  title: 'Stories from Our Graduates',
  description: '',
  items: [],
}

function StudentCard({ t }) {
  return (
    <article className="ss-card">
      <div className="ss-stars" aria-label={`${t.rating || 5} out of 5 stars`}>
        {STAR_KEYS.map((i) => (
          <span className="material-icons" aria-hidden="true" key={i}>star</span>
        ))}
      </div>
      <p className="ss-quote">“{t.quote}”</p>
      <div className="ss-author">
        {t.photo
          ? <img className="ss-avatar" src={t.photo} alt={t.name} loading="lazy" />
          : <span className="ss-avatar ss-avatar--initials" aria-hidden="true">{t.initials}</span>}
        <div className="ss-author-info">
          <h3 className="ss-name">{t.name}</h3>
          {t.program && <p className="ss-program">{t.program}</p>}
        </div>
      </div>
    </article>
  )
}

export default function StudentSuccess() {
  const [data, setData] = useState(null)

  useEffect(() => {
    const base = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
    fetch(`${base}/api/cms/testimonials/`)
      .then((r) => r.json())
      .then(setData)
      .catch(() => setData(FALLBACK))
  }, [])

  useReveal([data])

  if (!data) return (
    <section className="student-success" aria-busy="true" aria-label="Loading student success">
      <div className="student-success-inner">
        <div className="skeleton-line skeleton-line--eyebrow" style={{ margin: '0 auto 14px' }} aria-hidden="true" />
        <div className="skeleton-line skeleton-line--title" style={{ maxWidth: 420, margin: '0 auto 32px' }} aria-hidden="true" />
        <div className="student-success-skeleton-grid" aria-hidden="true">
          <div className="skeleton ss-card" /><div className="skeleton ss-card" /><div className="skeleton ss-card" />
        </div>
      </div>
    </section>
  )

  const { label, title, description, items = [] } = data
  const loop = [...items, ...items]

  return (
    <section className="student-success" id="success" aria-label="Student success stories">
      <div className="student-success-inner">
        <header className="student-success-head">
          <p data-reveal="up" className="student-success-eyebrow">{label}</p>
          <h2 data-reveal="up" style={{ '--reveal-delay': '70ms' }} className="student-success-title">{title}</h2>
          {description && <p data-reveal="up" style={{ '--reveal-delay': '120ms' }} className="student-success-desc">{description}</p>}
        </header>
      </div>

      {items.length > 0 && (
        <div className="ss-track">
          <div className="ss-slider">
            {loop.map((t, i) => <StudentCard key={`${t.id}-${i}`} t={t} />)}
          </div>
        </div>
      )}
    </section>
  )
}