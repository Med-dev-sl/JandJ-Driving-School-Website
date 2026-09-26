import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import useReveal from '../hooks/useReveal'
import { useTranslation } from '../i18n'
import './Programs.css'

const FALLBACK = {
  hero: {
    title: 'Our Programs',
    description: 'Flexible courses for every driver, from first-timers to refreshers.',
    banner_image: null,
    why_title: 'Why Choose Us',
    why_description: '',
  },
  reasons: [],
  programs: [],
}

export default function Programs(){
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(()=>{
    const base = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
    fetch(`${base}/api/cms/programs/`)
      .then(r=> r.json())
      .then(d=> setData(d))
      .catch(()=> setData(FALLBACK))
      .finally(()=> setLoading(false))
  },[])

  useReveal([data])

  if(loading) return (
    <section className="programs" aria-busy="true" aria-label={t('common.loading', 'Loading')}>
      <div className="programs-inner">
        <div className="skeleton skeleton-hero" aria-hidden="true">
          <div className="skeleton-line skeleton-line--eyebrow" />
          <div className="skeleton-line skeleton-line--title" />
          <div className="skeleton-line skeleton-line--desc" />
        </div>
        <div className="skeleton-grid" aria-hidden="true">
          {[0,1,2,3,4,5].map((i)=>(
            <div className="skeleton-card" key={i}>
              <div className="skeleton-card-media" />
              <div className="skeleton-card-body">
                <div className="skeleton-line skeleton-line--third" />
                <div className="skeleton-line" />
                <div className="skeleton-line skeleton-line--short" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )

  const hero = data?.hero ?? FALLBACK.hero
  const heroTitle = hero.title || t('programs.heroTitle', FALLBACK.hero.title)
  const heroDescription = hero.description || t('programs.heroDescription', FALLBACK.hero.description)
  const whyTitle = hero.why_title || t('programs.whyTitle', FALLBACK.hero.why_title)
  const reasons = data?.reasons ?? FALLBACK.reasons
  const programs = data?.programs ?? FALLBACK.programs

  const handleEnroll = (programTitle) => {
    // Course registration now via Student Portal
    window.location.href = `https://studentportal.jandjdrivingschool.org?program=${encodeURIComponent(programTitle)}`
  }

  return (
    <>
      <section className={`programs-hero${hero.banner_image ? ' programs-hero--bg' : ''}`} style={hero.banner_image ? {backgroundImage: `url(${hero.banner_image})`} : undefined}>
        <div className="programs-hero-overlay" aria-hidden="true" />
        <div className="programs-hero-pattern" aria-hidden="true" />
        <span className="programs-hero-orb programs-hero-orb--a" aria-hidden="true" />
        <span className="programs-hero-orb programs-hero-orb--b" aria-hidden="true" />
        <div className="programs-inner">
          <p data-reveal="up" className="programs-eyebrow"><span className="material-icons" aria-hidden="true">menu_book</span> {t('programs.eyebrow', 'Courses & Pricing')}</p>
          <h1 data-reveal="up" style={{'--reveal-delay':'60ms'}} className="programs-hero-title">{heroTitle}</h1>
          {heroDescription && <p data-reveal="up" style={{'--reveal-delay':'120ms'}} className="programs-hero-subtitle">{heroDescription}</p>}
        </div>
        <div data-reveal="up" className="programs-scroll-cue" aria-hidden="true"><span className="material-icons">expand_more</span> {t('common.scroll', 'Scroll')}</div>
      </section>

      {reasons.length > 0 && (
        <section className="why-choose">
          <div className="programs-inner">
            <div className="why-choose-head">
              <p data-reveal="up" className="why-choose-eyebrow"><span className="material-icons" aria-hidden="true">stars</span> {t('programs.whyEyebrow', 'The J&J Advantage')}</p>
              <h2 data-reveal="up" style={{'--reveal-delay':'60ms'}} className="why-choose-title">{whyTitle}</h2>
              {hero.why_description && <p data-reveal="up" style={{'--reveal-delay':'120ms'}} className="why-choose-desc">{hero.why_description}</p>}
            </div>
            <div className="why-choose-grid">
              {reasons.map((r, i)=>(
                <article key={r.id} data-reveal={i % 2 === 0 ? 'up' : 'zoom'} style={{'--reveal-delay':`${i * 110}ms`}} className="why-choose-card">
                  <span className="why-choose-icon" style={{color: r.icon_color || '#f99652', borderColor: r.icon_color || '#f99652'}}>
                    <span className="material-icons" aria-hidden="true">{r.icon}</span>
                  </span>
                  <h3 className="why-choose-card-title">{r.title}</h3>
                  <p className="why-choose-card-desc">{r.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      <section id="programs" className="programs">
        <div className="programs-inner">
          {programs.length === 0 ? (
            <p className="programs-empty">{t('programs.empty', 'Programs are being prepared. Check back soon.')}</p>
          ) : (
            <div className="programs-grid">
              {programs.map((p, i)=>(
                <article key={p.id} data-reveal={i % 3 === 2 ? 'zoom' : (i % 3 === 1 ? 'right' : 'up')} style={{'--reveal-delay':`${(i % 3) * 140}ms`}} className={`program-card${p.image ? '' : ' program-card--noimg'}`}>
                  <div className="program-card-media">
                    {p.image
                      ? <img src={p.image} alt={p.title} loading="lazy" />
                      : <div className="program-card-placeholder" aria-hidden="true"><span className="material-icons">directions_car</span></div>}
                    {p.tag && <span className="program-tag">{p.tag}</span>}
                  </div>
                  <div className="program-card-body">
                    <h3 className="program-card-title">{p.title}</h3>
                    <p className="program-card-desc">{p.short_description || p.description}</p>
                    <div className="program-card-meta">
                      {p.duration && <span className="program-meta-item"><span className="material-icons" aria-hidden="true">schedule</span>{p.duration || t('programs.duration', 'Duration')}</span>}
                      <span className="program-meta-item"><span className="material-icons" aria-hidden="true">sell</span>{p.price === '0.00' ? t('programs.free', 'Free') : `${p.currency === 'SLe' ? t('programs.priceSuffix', 'SLe') : '$'}${p.price}`}</span>
                    </div>
                    <button className="program-card-cta" onClick={() => handleEnroll(p.title)}>{t('programs.enroll', 'Enroll Now')} <span aria-hidden="true">→</span></button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  )
}