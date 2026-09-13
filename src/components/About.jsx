import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import useReveal from '../hooks/useReveal'
import { useTranslation } from '../i18n'
import './About.css'

const MARQUEE_WORDS = [
  'Safety First',
  'Certified Instructors',
  'Flexible Scheduling',
  'Modern Vehicles',
  'Confident Drivers',
]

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

function StatCounter({ value }){
  const ref = useRef(null)
  const [display, setDisplay] = useState('0')
  const prefersReduced = useRef(false)

  useEffect(()=>{
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      prefersReduced.current = true
    }
  },[])

  useEffect(()=>{
    if(!ref.current) return
    const node = ref.current
    const raw = String(value)
    const target = parseFloat(raw.replace(/[^\d.]/g,'')) || 0
    const post = raw.replace(/[\d.]/g,'')
    let raf = 0

    const io = new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting) return
      io.disconnect()
      if(prefersReduced.current){ setDisplay(raw); return }

      const start = performance.now()
      const dur = 1500
      const tick = (now)=>{
        const p = Math.min((now-start)/dur, 1)
        const eased = 1 - Math.pow(1-p, 3)
        setDisplay(`${Math.round(target*eased).toLocaleString('en-US')}${post}`)
        if(p < 1) raf = requestAnimationFrame(tick)
        else setDisplay(raw)
      }
      raf = requestAnimationFrame(tick)
    },{ threshold: 0.5 })

    io.observe(node)
    return ()=>{ io.disconnect(); if(raf) cancelAnimationFrame(raf) }
  },[value])

  return <span ref={ref} className="about-stat-value">{display}</span>
}

function Marquee(){
  return (
    <section className="about-marquee" aria-hidden="true">
      <div className="about-marquee-track">
        {[0,1].map((group)=>(
          <div className="about-marquee-group" key={group}>
            {MARQUEE_WORDS.map((w,i)=>(
              <span className="about-marquee-item" key={i}>
                <span className="about-marquee-word">{w}</span>
                <span className="about-marquee-dot">✦</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </section>
  )
}

function spotlight(e){
  const el = e.currentTarget
  const r = el.getBoundingClientRect()
  el.style.setProperty('--sx', `${e.clientX - r.left}px`)
  el.style.setProperty('--sy', `${e.clientY - r.top}px`)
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
  const { t } = useTranslation()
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

  if(loading) return <div className="about" aria-busy="true" aria-label={t('common.loading', 'Loading')}><AboutSkeleton /></div>

  const hero = data?.hero ?? FALLBACK.hero
  const heroTitle = hero.title || t('about.heroTitle', FALLBACK.hero.title)
  const mission = data?.mission ?? FALLBACK.mission
  const missionTitle = mission.title || t('about.missionTitle', FALLBACK.mission.title)
  const missionFallbackDesc = mission.description || t('mission.fallbackDescription', FALLBACK.mission.description)
  const pillars = data?.pillars ?? FALLBACK.pillars
  const pillarsLabel = pillars.label || t('about.pillarsLabel', FALLBACK.pillars.label)
  const pillarsTitle = pillars.title || t('about.pillarsTitle', FALLBACK.pillars.title)
  const mentors = data?.mentors ?? FALLBACK.mentors
  const mentorsTitle = mentors.title || t('about.mentorsTitle', FALLBACK.mentors.title)
  const cta = data?.cta ?? FALLBACK.cta
  const ctaTitle = cta.title || t('about.ctaTitle', 'Ready to master the road?')
  const ctaPrimary = cta.primary_text || t('about.ctaPrimary', FALLBACK.cta.primary_text)
  const ctaSecondary = cta.secondary_text || t('about.ctaSecondary', FALLBACK.cta.secondary_text)
  // ensure stats namespace coverage
  void t('stats.firstTimePassRate', 'First-time pass rate')
  void t('stats.averageRating', 'Average rating')

  return (
    <>
      {/* ===== Hero ===== */}
      <section className={`about-hero${hero.image ? ' about-hero--bg' : ''}`} style={hero.image ? {backgroundImage: `url(${hero.image})`} : undefined}>
        <div className="about-hero-overlay" aria-hidden="true" />
        <div className="about-hero-pattern" aria-hidden="true" />
        <span className="about-hero-orb about-hero-orb--a" aria-hidden="true" />
        <span className="about-hero-orb about-hero-orb--b" aria-hidden="true" />
        <div className="about-inner">
          <p data-reveal="up" className="about-eyebrow"><span className="material-icons" aria-hidden="true">emoji_people</span> {t('about.eyebrow', 'About J&J')}</p>
          <h1 data-reveal="up" style={{'--reveal-delay':'60ms'}} className="about-hero-title">{heroTitle}</h1>
          {hero.subtitle && <p data-reveal="up" style={{'--reveal-delay':'120ms'}} className="about-hero-subtitle">{hero.subtitle}</p>}
        </div>
      </section>

      {/* ===== Marquee ===== */}
      <Marquee />

      {/* ===== Mission ===== */}
      {mission && (
        <section className="about-mission">
          <div className="about-inner">
            <div className="about-mission-grid">
              <div data-reveal="up" className="about-mission-copy">
                <span className="about-mission-watermark" aria-hidden="true">{mission.watermark}</span>
                <div className="about-mission-card">
                  <h2 className="about-mission-title">{missionTitle}</h2>
                  <span className="about-mission-divider" aria-hidden="true" />
                  {missionFallbackDesc && <p className="about-mission-desc">{missionFallbackDesc}</p>}
                  <div className="about-mission-stats">
                    <div className="about-stat">
                      <StatCounter value={mission.stat1_value} />
                      <span className="about-stat-label">{mission.stat1_label || t('stats.confidentDrivers', 'Graduates')}</span>
                    </div>
                    <span className="about-stat-sep" aria-hidden="true" />
                    <div className="about-stat">
                      <StatCounter value={mission.stat2_value} />
                      <span className="about-stat-label">{mission.stat2_label || t('stats.yearsExperience', 'Certified')}</span>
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
              <p data-reveal="up" className="about-section-label">{pillarsLabel}</p>
              <h2 data-reveal="up" style={{'--reveal-delay':'60ms'}} className="about-section-title">{pillarsTitle}</h2>
            </div>
            <div className="about-pillars-grid">
              {pillars.items.map((p, i)=>(
                <article key={p.id} data-reveal={i === 1 ? 'zoom' : 'up'} onMouseMove={spotlight} style={{'--reveal-delay':`${i * 120}ms`}} className="about-pillar-card">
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
              <h2 className="about-section-title">{mentorsTitle}</h2>
              {mentors.description && <p className="about-mentors-desc">{mentors.description}</p>}
            </div>
            {mentors.button_text ? (
              <Link data-reveal="up" className="about-mentors-link" to="/gallery">
                {mentors.button_text} <span className="material-icons" aria-hidden="true">arrow_forward</span>
              </Link>
            ) : (
              <Link data-reveal="up" className="about-mentors-link" to="/gallery">
                {t('about.mentorsButton', 'View All Profiles')} <span className="material-icons" aria-hidden="true">arrow_forward</span>
              </Link>
            )}
          </div>
          <div className="about-mentors-grid">
            {mentors.items.map((m, i)=>(
              <article key={m.id} data-reveal="up" onMouseMove={spotlight} style={{'--reveal-delay':`${(i % 4) * 100}ms`}} className="about-mentor-card">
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
              {ctaTitle && <h2 className="about-cta-title">{ctaTitle}</h2>}
              {cta.subtitle && <p className="about-cta-sub">{cta.subtitle}</p>}
              <div className="about-cta-actions">
                <Link className="about-cta-primary" to="/programs">
                  {ctaPrimary} <span className="material-icons" aria-hidden="true">arrow_forward</span>
                </Link>
                <a className="about-cta-secondary" href="#book-assessment">{ctaSecondary}</a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}