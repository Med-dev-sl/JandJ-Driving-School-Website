import { useEffect, useState } from 'react'
import './Hero.css'

export default function Hero(){
  const [banner, setBanner] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(()=>{
    const base = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
    fetch(`${base}/api/cms/banner/`)
      .then(r=> r.json())
      .then(d=> setBanner(d))
      .catch(()=> setBanner({title:'Welcome to J & J Driving School', subtitle:'Your trusted partner in safe and professional driving education.', image:null, announcement:''}))
      .finally(()=> setLoading(false))
  },[])

  if(loading) return <section className="hero hero--loading" aria-busy="true" aria-label="Loading"><div className="hero-inner"><div className="hero-loader" role="status" aria-label="Loading"><span className="loader-spinner" aria-hidden="true"></span><span className="loader-text">Loading</span></div></div></section>

  return (
    <section className={`hero ${banner?.image ? 'hero--bg' : ''}`} style={banner?.image ? {backgroundImage: `url(${banner.image})`} : undefined}>
      {banner?.image && <div className="hero-overlay" aria-hidden="true" />}
      {banner?.announcement && (
        <div className="hero-announcement">
          <span className="material-icons">campaign</span>
          <span>{banner.announcement}</span>
        </div>
      )}
      <div className="hero-inner">
        <div className="hero-content">
          <h1 className="hero-title">{banner?.title?.split(/(Confidence)/i).map((part,i)=> part.toLowerCase()==='confidence' ? <span key={i} className="hero-highlight">{part}</span> : part)}</h1>
          {banner?.subtitle && <p className="hero-subtitle">{banner.subtitle}</p>}
          <div className="hero-actions">
            <a href="#book-lesson" className="hero-cta">Book A Lesson <span aria-hidden="true">→</span></a>
            <a href="#programs" className="hero-cta hero-cta--secondary">Explore Programs</a>
          </div>
        </div>
      </div>
    </section>
  )
}