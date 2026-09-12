import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import useReveal from '../hooks/useReveal'
import './Gallery.css'

const BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'trainers', label: 'Our Trainers' },
  { value: 'vehicles', label: 'Training Vehicles' },
  { value: 'success', label: 'Student Success' },
  { value: 'bts', label: 'Behind the Scenes' },
]

const CATEGORY_ICONS = {
  trainers: 'emoji_people',
  vehicles: 'directions_car',
  success: 'military_tech',
  bts: 'theaters',
}

const FALLBACK = {
  hero: { label: 'VISUAL ARCHIVE', title: 'Life Behind the Wheel', description: '', image: null },
  items: [
    { id: 1, category: 'trainers', category_label: 'Our Trainers', image: null, alt: '', title: 'Mastering Precision Steering', description: 'Coach Marcus guiding student through complex parallel parking maneuvers.', is_video: false, video: null, video_url: '', duration: '' },
    { id: 2, category: 'vehicles', category_label: 'Training Vehicles', image: null, alt: '', title: 'Inside Our Dual-Control BMWs', description: 'Take a virtual walkaround of our safety-engineered fleet.', is_video: true, video: null, video_url: '', duration: '02:15' },
    { id: 3, category: 'success', category_label: 'Student Success', image: null, alt: '', title: 'First-Try Pass Celebration', description: 'Sarah celebrating her license achievement after completing the elite course.', is_video: false, video: null, video_url: '', duration: '' },
  ],
}

function youtubeEmbed(url) {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]+)/)
  return m ? `https://www.youtube.com/embed/${m[1]}` : null
}

function vimeoEmbed(url) {
  const m = url.match(/vimeo\.com\/(\d+)/)
  return m ? `https://player.vimeo.com/video/${m[1]}` : null
}

function spotlight(e) {
  const el = e.currentTarget
  const r = el.getBoundingClientRect()
  el.style.setProperty('--sx', `${e.clientX - r.left}px`)
  el.style.setProperty('--sy', `${e.clientY - r.top}px`)
}

function tilt(e) {
  const el = e.currentTarget
  const r = el.getBoundingClientRect()
  const x = (e.clientX - r.left) / r.width - 0.5
  const y = (e.clientY - r.top) / r.height - 0.5
  el.style.setProperty('--mx', `${x * -12}px`)
  el.style.setProperty('--my', `${y * -9}px`)
}

export default function Gallery() {
  const [data, setData] = useState(null)
  const [filter, setFilter] = useState('all')
  const [active, setActive] = useState(null)

  useEffect(() => {
    fetch(`${BASE}/api/cms/gallery/`)
      .then((r) => r.json())
      .then(setData)
      .catch(() => setData(FALLBACK))
  }, [])

  useEffect(() => {
    document.body.style.overflow = active ? 'hidden' : ''
    const onEsc = (e) => { if (e.key === 'Escape') setActive(null) }
    if (active) document.addEventListener('keydown', onEsc)
    return () => {
      document.body.style.overflow = ''
      document.removeEventListener('keydown', onEsc)
    }
  }, [active])

  useReveal([data, filter])

  if (!data) return (
    <main className="gallery" aria-busy="true" aria-label="Loading gallery">
      <div className="gallery-inner">
        <div className="gallery-hero gallery-hero--skeleton">
          <div className="skeleton-line skeleton-line--eyebrow" style={{ maxWidth: 160 }} />
          <div className="skeleton-line skeleton-line--title" style={{ maxWidth: 360 }} />
          <div className="skeleton-line" style={{ maxWidth: 460 }} />
          <div className="skeleton-line" style={{ maxWidth: 420 }} />
        </div>
        <div className="gallery-skeleton-grid">
          {[1, 2, 3].map((i) => <div className="skeleton gallery-skeleton-card" key={i} />)}
        </div>
      </div>
    </main>
  )

  const hero = data.hero ?? FALLBACK.hero
  const items = data.items ?? FALLBACK.items
  const filtered = filter === 'all' ? items : items.filter((i) => i.category === filter)

  return (
    <>
      {/* ===== Hero ===== */}
      <section className={`gallery-hero${hero.image ? ' gallery-hero--bg' : ''}`} style={hero.image ? { backgroundImage: `url(${hero.image})` } : undefined}>
        <div className="gallery-hero-overlay" aria-hidden="true" />
        {!hero.image && <div className="gallery-hero-pattern" aria-hidden="true" />}
        <span className="gallery-hero-orb gallery-hero-orb--a" aria-hidden="true" />
        <span className="gallery-hero-orb gallery-hero-orb--b" aria-hidden="true" />
        <div className="gallery-inner">
          <p data-reveal="up" className="gallery-hero-eyebrow">
            <span className="material-icons" aria-hidden="true">photo_camera</span> {hero.label}
          </p>
          <h1 data-reveal="up" style={{ '--reveal-delay': '70ms' }} className="gallery-hero-title">{hero.title}</h1>
          {hero.description && <p data-reveal="up" style={{ '--reveal-delay': '130ms' }} className="gallery-hero-desc">{hero.description}</p>}
        </div>
        <div data-reveal="up" className="gallery-scroll-cue" aria-hidden="true"><span className="material-icons">expand_more</span> Scroll</div>
      </section>

      {/* ===== Filter tabs ===== */}
      <section className="gallery-grid-section">
        <div className="gallery-inner">
          <div className="gallery-filter-bar" role="tablist" aria-label="Filter gallery">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                role="tab"
                aria-selected={filter === f.value}
                className={`gallery-tab${filter === f.value ? ' is-active' : ''}`}
                onClick={() => setFilter(f.value)}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* ===== Media grid ===== */}
          {filtered.length > 0 ? (
            <div className="gallery-grid">
              {filtered.map((item, i) => (
                <article
                  key={item.id}
                  data-reveal={i % 3 === 2 ? 'zoom' : (i % 3 === 1 ? 'right' : 'up')}
                  style={{ '--reveal-delay': `${(i % 3) * 100}ms` }}
                  className="gallery-card"
                  onMouseMove={spotlight}
                  onClick={() => setActive(item)}
                >
                  <div className="gallery-card-media" onMouseMove={tilt}>
                    {item.image
                      ? <img src={item.image} alt={item.alt || item.title} loading="lazy" />
                      : (
                        <div className="gallery-card-placeholder">
                          <span className="material-icons" aria-hidden="true">{CATEGORY_ICONS[item.category] || 'photo'}</span>
                          <span className="gallery-card-placeholder-tag">{item.category_label}</span>
                        </div>
                      )}
                  </div>

                  {item.is_video && (
                    <>
                      {item.duration && (
                        <span className="gallery-duration">
                          <span className="material-icons" aria-hidden="true">play_arrow</span> {item.duration}
                        </span>
                      )}
                      <span className="gallery-play" aria-hidden="true">
                        <span className="material-icons">play_arrow</span>
                      </span>
                    </>
                  )}

                  <div className="gallery-card-overlay">
                    <span className="gallery-category-label">{item.category_label}</span>
                    <h3 className="gallery-card-title">{item.title}</h3>
                    {item.description && <p className="gallery-card-desc">{item.description}</p>}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="gallery-empty">No media in this category yet — check back soon.</p>
          )}
        </div>
      </section>

      {/* ===== CTA banner ===== */}
      <section className="gallery-cta">
        <div className="gallery-inner">
          <div data-reveal="zoom" className="gallery-cta-card">
            <span className="gallery-cta-orb" aria-hidden="true" />
            <div className="gallery-cta-copy">
              <p className="gallery-cta-eyebrow">Start Your Journey</p>
              <h2 className="gallery-cta-title">Ready to Take the Wheel with Confidence?</h2>
              <p className="gallery-cta-desc">Book your first lesson today and experience elite instruction tailored to your exact pace and goals.</p>
            </div>
            <div className="gallery-cta-actions">
              <Link to="/contact" className="gallery-cta-btn gallery-cta-btn--primary">Schedule Lesson</Link>
              <Link to="/programs" className="gallery-cta-btn gallery-cta-btn--ghost">Explore Courses</Link>
            </div>
          </div>
        </div>
      </section>

      {/* ===== Media modal ===== */}
      {active && (
        <div className="gallery-modal" role="dialog" aria-modal="true" aria-label={active.body || active.title}>
          <div className="gallery-modal-backdrop" onClick={() => setActive(null)} aria-hidden="true" />
          <div className="gallery-modal-card">
            <button className="gallery-modal-close" type="button" onClick={() => setActive(null)} aria-label="Close">
              <span className="material-icons" aria-hidden="true">close</span>
            </button>

            {active.is_video ? (
              <div className="gallery-modal-video">
                {active.video ? (
                  <video src={active.video} controls autoPlay playsInline />
                ) : (youtubeEmbed(active.video_url) || vimeoEmbed(active.video_url)) ? (
                  <iframe
                    src={youtubeEmbed(active.video_url) || vimeoEmbed(active.video_url)}
                    title={active.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <div className="gallery-modal-placeholder">
                    <span className="material-icons" aria-hidden="true">play_circle_filled</span>
                    <p>Video coming soon.</p>
                  </div>
                )}
              </div>
            ) : active.image ? (
              <img className="gallery-modal-image" src={active.image} alt={active.alt || active.title} />
            ) : null}

            <div className="gallery-modal-meta">
              <span className="gallery-category-label">{active.category_label}</span>
              <h3 className="gallery-modal-title">{active.title}</h3>
              {active.description && <p className="gallery-modal-desc">{active.description}</p>}
            </div>
          </div>
        </div>
      )}
    </>
  )
}