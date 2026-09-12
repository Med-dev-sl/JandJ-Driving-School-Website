import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import useReveal from '../hooks/useReveal'
import './About.css'

const FALLBACK = {
  hero: { title: 'About J & J Driving School', subtitle: '', image: null },
  mission: {
    watermark: 'MISSION',
    title: 'Cultivating the Modern Driver.',
    description: '',
    image: null,
    stat1_value: '10k+',
    stat1_label: 'Graduates',
    stat2_value: '100%',
    stat2_label: 'Certified',
  },
  pillars: { label: 'Our Pillars', title: 'The Foundation of Excellence', items: [] },
  mentors: { title: 'The Mentors', description: '', button_text: 'View All Profiles', items: [] },
  cta: { title: '', subtitle: '', primary_text: 'Explore Courses', secondary_text: 'Book Assessment' },
}

function AboutSkeleton(){
  return (
    <div className="about">
      <div className="about-skeleton-hero skeleton" aria-hidden="true">
        <div className="skeleton-line skeleton-line--eyebrow" />
        <div className="skeleton-line skeleton-line--title" />
        <div className="skeleton-line skeleton-line--desc" />
      </div>
      <div className="about-inner">
        <div className="about-skeleton-mission skeleton" aria-hidden="true">
          <div className="skeleton-line skeleton-line--third" />
          <div className="skeleton-line" />
          <div className="skeleton-line skeleton-line--short" />
        </div>
        <div className="about-skeleton-grid" aria-hidden="true">
          <div className="skeleton-card" />
          <div className="skeleton-card" />
          <div className="skeleton-card" />
        </div>
      </div>
    </div>
  )
}

export default function About(){
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(()=>{
    const base = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
    fetch(`${base}/api/cms/about/`)
      .then(r=> r.json())
      .then(d=> setData(d))
      .catch(()=> setData(FALLBACK))
      .finally(()=> setLoading(false))
  },[])

  useReveal([data])

  if(loading) return <div className="about" aria-busy="true" aria-label="Loading about page"><AboutSkeleton /></div>

  const hero = data?.hero ?? FALLBACK.hero
  const mission = data?.mission ?? FALLBACK.mission
  const pillars = data?.pillars ?? FALLBACK.pillars
  const mentors = data?.mentors ?? FALLBACK.mentors
  const cta = data?.cta ?? FALLBACK.cta

  return (
    <>
      {/* ===== Hero ===== */}
      <section className={`about-hero${hero.image ? ' about-hero--bg' : ''}`} style={hero.image ? {backgroundImage: `url(${hero.image})`} : undefined}>
        <div className="about-hero-overlay" aria-hidden="true" />
        <div className="about-hero-pattern" aria-hidden="true" />
        <span className="about-hero-orb about-hero-orb--a" aria-hidden="true" />
        <span className="about-hero-orb about-hero-orb--b" aria-hidden="true" />
        <div className="about-inner">
          <p data-reveal="up" className="about-eyebrow"><span className="material-icons" aria-hidden="true">emoji_people</span> About J&amp;J</p>
          <h1 data-reveal="up" style={{'--reveal-delay':'60ms'}} className="about-hero-title">{hero.title}</h1>
          {hero.subtitle && <p data-reveal="up" style={{'--reveal-delay':'120ms'}} className="about-hero-subtitle">{hero.subtitle}</p>}
        </div>
      </section>

      {/* ===== Mission ===== */}
      {mission && (
        <section className="about-mission">
          <div className="about-inner">
            <div className="about-mission-grid">
              <div data-reveal="up" className="about-mission-copy">
                <span className="about-mission-watermark" aria-hidden="true">{mission.watermark}</span>
                <div className="about-mission-card">
                  <h2 className="about-mission-title">{mission.title}</h2>
                  <span className="about-mission-divider" aria-hidden="true" />
                  {mission.description && <p className="about-mission-desc">{mission.description}</p>}
                  <div className="about-mission-stats">
                    <div className="about-stat">
                      <span className="about-stat-value">{mission.stat1_value}</span>
                      <span className="about-stat-label">{mission.stat1_label}</span>
                    </div>
                    <span className="about-stat-sep" aria-hidden="true" />
                    <div className="about-stat">
                      <span className="about-stat-value">{mission.stat2_value}</span>
                      <span className="about-stat-label">{mission.stat2_label}</span>
                    </div>
                  </div>
                </div>
              </div>
              <div data-reveal="right" className="about-mission-media">
                {mission.image
                  ? <img src={mission.image} alt={mission.title} loading="lazy" />
                  : <div className="about-mission-placeholder" aria-hidden="true"><span className="material-icons">directions_car</span></div>}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ===== Pillars ===== */}
      {pillars?.items?.length > 0 && (
        <section className="about-pillars">
          <span className="about-pillars-grid-bg" aria-hidden="true" />
          <div className="about-inner">
            <div className="about-section-head">
              <p data-reveal="up" className="about-section-label">{pillars.label}</p>
              <h2 data-reveal="up" style={{'--reveal-delay':'60ms'}} className="about-section-title">{pillars.title}</h2>
            </div>
            <div className="about-pillars-grid">
              {pillars.items.map((p, i)=>(
                <article key={p.id} data-reveal={i === 1 ? 'zoom' : 'up'} style={{'--reveal-delay':`${i * 120}ms`}} className="about-pillar-card">
                  <span className="about-pillar-icon"><span className="material-icons" aria-hidden="true">{p.icon}</span></span>
                  <h3 className="about-pillar-title">{p.title}</h3>
                  <p className="about-pillar-desc">{p.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ===== Mentors ===== */}
      <section className="about-mentors">
        <div className="about-inner">
          <div className="about-mentors-head">
            <div data-reveal="up">
              <h2 className="about-section-title">{mentors.title}</h2>
              {mentors.description && <p className="about-mentors-desc">{mentors.description}</p>}
            </div>
            {mentors.button_text && (
              <Link data-reveal="up" className="about-mentors-link" to="/#gallery">
                {mentors.button_text} <span className="material-icons" aria-hidden="true">arrow_forward</span>
              </Link>
            )}
          </div>
          <div className="about-mentors-grid">
            {mentors.items.map((m, i)=>(
              <article key={m.id} data-reveal="up" style={{'--reveal-delay':`${(i % 4) * 100}ms`}} className="about-mentor-card">
                <div className="about-mentor-media">
                  {m.photo
                    ? <img src={m.photo} alt={m.name} loading="lazy" />
                    : <div className="about-mentor-placeholder" aria-hidden="true"><span className="material-icons">person</span></div>}
                  {m.badge && <span className="about-mentor-badge">{m.badge}</span>}
                </div>
                <div className="about-mentor-body">
                  <h3 className="about-mentor-name">{m.name}</h3>
                  {m.role && <p className="about-mentor-role">{m.role}</p>}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ===== CTA ===== */}
      <section className="about-cta">
        <div className="about-inner">
          <div data-reveal="zoom" className="about-cta-card">
            <span className="about-cta-glow" aria-hidden="true" />
            <div className="about-cta-content">
              {cta.title && <h2 className="about-cta-title">{cta.title}</h2>}
              {cta.subtitle && <p className="about-cta-sub">{cta.subtitle}</p>}
              <div className="about-cta-actions">
                <Link className="about-cta-primary" to="/programs">
                  {cta.primary_text} <span className="material-icons" aria-hidden="true">arrow_forward</span>
                </Link>
                <a className="about-cta-secondary" href="#book-assessment">{cta.secondary_text}</a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}