import { useEffect, useState } from 'react'
import useReveal from '../hooks/useReveal'
import './LandingMission.css'

const FALLBACK = {
  label: 'OUR MISSION',
  title: 'Redefining Driver Education.',
  description: '',
  description_2: '',
  image: null,
  image_alt: '',
  features: [],
}

export default function LandingMission(){
  const [data, setData] = useState(null)

  useEffect(()=>{
    const base = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
    fetch(`${base}/api/cms/mission/`)
      .then(r=> r.json())
      .then(setData)
      .catch(()=> setData(FALLBACK))
  },[])

  useReveal([data])

  if(!data) return (
    <section className="lm-mission" aria-busy="true" aria-label="Loading mission section">
      <div className="lm-mission-inner">
        <div className="lm-skeleton-grid">
          <div className="skeleton lm-skeleton-media" aria-hidden="true" />
          <div className="lm-skeleton-copy" aria-hidden="true">
            <div className="skeleton-line skeleton-line--eyebrow" />
            <div className="skeleton-line skeleton-line--title" />
            <div className="skeleton-line" />
            <div className="skeleton-line skeleton-line--short" />
          </div>
        </div>
      </div>
    </section>
  )

  const { label, title, description, description_2, image, image_alt, features = [] } = data

  return (
    <section className="lm-mission" id="mission" aria-label="Our mission">
      <div className="lm-mission-inner">
        <div className="lm-mission-grid">
          <div data-reveal="left" className="lm-mission-media-wrap">
            <div className="lm-mission-frame" aria-hidden="true" />
            <div className="lm-mission-media">
              {image
                ? <img src={image} alt={image_alt || title} loading="lazy" />
                : <div className="lm-mission-placeholder" aria-hidden="true"><span className="material-icons">directions_car</span></div>}
            </div>
            <span className="lm-mission-stamp" aria-hidden="true">
              <span className="material-icons">verified</span>
              <strong>Certified</strong>
              Excellence
            </span>
          </div>

          <div className="lm-mission-copy">
            <p data-reveal="up" className="lm-mission-eyebrow">{label}</p>
            <h2 data-reveal="up" style={{'--reveal-delay':'70ms'}} className="lm-mission-title">{title}</h2>
            <span data-reveal="up" style={{'--reveal-delay':'110ms'}} className="lm-mission-rule" aria-hidden="true" />
            {description && <p data-reveal="up" style={{'--reveal-delay':'150ms'}} className="lm-mission-text">{description}</p>}
            {description_2 && <p data-reveal="up" style={{'--reveal-delay':'190ms'}} className="lm-mission-text">{description_2}</p>}

            {features.length > 0 && (
              <div className="lm-mission-features">
                {features.map((f,i)=>(
                  <div key={i} data-reveal="up" style={{'--reveal-delay':`${240 + i * 110}ms`}} className="lm-feature">
                    <span className="lm-feature-icon"><span className="material-icons" aria-hidden="true">{f.icon}</span></span>
                    <div>
                      <h3 className="lm-feature-title">{f.title}</h3>
                      {f.description && <p className="lm-feature-desc">{f.description}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}