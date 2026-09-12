import { useEffect, useState } from 'react'
import './Programs.css'

const FALLBACK = {
  hero: {
    title: 'Our Programs',
    subtitle: 'Flexible courses for every driver, from first-timers to refreshers.',
  },
  programs: [],
}

export default function Programs(){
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

  if(loading) return <section className="programs" aria-busy="true" aria-label="Loading programs"><div className="programs-inner"><div className="hero-loader" role="status" aria-label="Loading"><span className="loader-spinner" aria-hidden="true"></span><span className="loader-text">Loading</span></div></div></section>

  const hero = data?.hero ?? FALLBACK.hero
  const programs = data?.programs ?? FALLBACK.programs

  return (
    <>
      <section className="programs-hero">
        <div className="programs-hero-pattern" aria-hidden="true" />
        <div className="programs-inner">
          <p className="programs-eyebrow"><span className="material-icons" aria-hidden="true">menu_book</span> Courses &amp; Pricing</p>
          <h1 className="programs-hero-title">{hero.title}</h1>
          {hero.subtitle && <p className="programs-hero-subtitle">{hero.subtitle}</p>}
        </div>
      </section>

      <section id="programs" className="programs">
        <div className="programs-inner">
          {programs.length === 0 ? (
            <p className="programs-empty">Programs are being prepared. Check back soon.</p>
          ) : (
            <div className="programs-grid">
              {programs.map((p)=>(
                <article key={p.id} className={`program-card${p.image ? '' : ' program-card--noimg'}`}>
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
                      {p.duration && <span className="program-meta-item"><span className="material-icons" aria-hidden="true">schedule</span>{p.duration}</span>}
                      <span className="program-meta-item"><span className="material-icons" aria-hidden="true">sell</span>{p.price === '0.00' ? 'Free' : `$${p.price}`}</span>
                    </div>
                    <a className="program-card-cta" href="#book-lesson">Enroll Now <span aria-hidden="true">→</span></a>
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