import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './ProgramsPreview.css'

const FALLBACK = {
  hero: {
    title: 'Our Programs',
    description: 'Flexible courses for every driver, from first-timers to refreshers.',
  },
  programs: [],
}

export default function ProgramsPreview(){
  const [data, setData] = useState(null)

  useEffect(()=>{
    const base = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
    fetch(`${base}/api/cms/programs/`)
      .then(r=> r.json())
      .then(d=> setData(d))
      .catch(()=> setData(FALLBACK))
  },[])

  if(!data) return (
    <section className="programs-preview" aria-busy="true">
      <div className="programs-preview-inner"><div className="hero-loader"><span className="loader-spinner" aria-hidden="true"></span></div></div>
    </section>
  )

  const hero = data?.hero ?? FALLBACK.hero
  const programs = (data?.programs ?? FALLBACK.programs).slice(0, 4)

  return (
    <section className="programs-preview" aria-label="Our programs">
      <div className="programs-preview-inner">
        <div className="programs-preview-header">
          <div className="programs-preview-head">
            <p className="programs-preview-eyebrow"><span className="material-icons" aria-hidden="true">menu_book</span> Courses &amp; Pricing</p>
            <h2 className="programs-preview-title">{hero.title}</h2>
            {hero.description && <p className="programs-preview-desc">{hero.description}</p>}
          </div>
          <div className="programs-preview-actions">
            <Link className="programs-preview-link" to="/programs">
              View All Programs <span className="material-icons" aria-hidden="true">arrow_forward</span>
            </Link>
          </div>
        </div>

        <div className="programs-preview-grid">
          {programs.map((p)=>(
            <article key={p.id} className="programs-preview-card">
              <div className="programs-preview-media">
                {p.image
                  ? <img src={p.image} alt={p.title} loading="lazy" />
                  : <div className="programs-preview-placeholder" aria-hidden="true"><span className="material-icons">directions_car</span></div>}
                {p.tag && <span className="programs-preview-tag">{p.tag}</span>}
              </div>
              <div className="programs-preview-body">
                <h3 className="programs-preview-card-title">{p.title}</h3>
                <p className="programs-preview-card-desc">{p.short_description || p.description}</p>
                <div className="programs-preview-meta">
                  {p.duration && <span className="programs-preview-meta-item"><span className="material-icons" aria-hidden="true">schedule</span>{p.duration}</span>}
                  <span className="programs-preview-meta-item"><span className="material-icons" aria-hidden="true">sell</span>{p.price === '0.00' ? 'Free' : `${p.currency === 'SLe' ? 'SLe' : '$'}${p.price}`}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}