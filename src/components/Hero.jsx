import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from '../i18n'
import './Hero.css'

export default function Hero(){
  const { t, lang } = useTranslation()
  const [banner, setBanner] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(()=>{
    const base = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
    fetch(`${base}/api/cms/banner/`)
      .then(r=> r.json())
      .then(d=> setBanner(d))
      .catch(()=> setBanner({title: t('hero.title', 'Welcome to J & J Driving School'), subtitle: t('hero.subtitle', 'Your trusted partner in safe and professional driving education.'), image:null, announcement: t('hero.announcement.fallback', '')}))
      .finally(()=> setLoading(false))
  },[t])

  // CMS banner is English-only; when a non-English language is active, prefer translated UI strings
  const displayTitle = lang !== 'en' ? t('hero.title', banner?.title || 'Welcome to J & J Driving School') : (banner?.title || t('hero.title', 'Welcome to J & J Driving School'))
  const displaySubtitle = lang !== 'en' ? t('hero.subtitle', banner?.subtitle || 'Your trusted partner in safe and professional driving education.') : (banner?.subtitle || t('hero.subtitle', 'Your trusted partner in safe and professional driving education.'))

  if(loading) return <section className="hero hero--loading" aria-busy="true" aria-label={t('hero.loading', 'Loading')}><div className="hero-inner"><div className="hero-loader" role="status" aria-label={t('hero.loading', 'Loading')}><span className="loader-spinner" aria-hidden="true"></span><span className="loader-text">{t('hero.loading', 'Loading')}</span></div></div></section>

  return (
    <section className={`hero ${banner?.image ? 'hero--bg' : ''}`} style={banner?.image ? {backgroundImage: `url(${banner.image})`} : undefined}>
      {banner?.image && <div className="hero-overlay" aria-hidden="true" />}
      {(banner?.announcement || t('hero.announcement.fallback', '')) && (
        <div className="hero-announcement">
          <span className="material-icons">campaign</span>
          <span>{banner?.announcement || t('hero.announcement.fallback', '')}</span>
        </div>
      )}
      <div className="hero-inner">
        <div className="hero-content">
          <h1 className="hero-title">{displayTitle.split(/(Confidence|Confiance|Confianza|Vertrauen|Confiança|الثقة|信心|自信|信頼|신뢰|Доверие|Confidenza)/i).map((part,i)=> part.toLowerCase()==='confidence' || ['confiance','confianza','vertrauen','confiança','الثقة','信心','自信','信頼','신뢰','доверие','confidenza'].includes(part.toLowerCase()) ? <span key={i} className="hero-highlight">{part}</span> : part)}</h1>
          {displaySubtitle && <p className="hero-subtitle">{displaySubtitle}</p>}
          <div className="hero-actions">
            <a href="/studentportal" className="hero-cta">{t('hero.cta.book', 'Book A Lesson')} <span aria-hidden="true">→</span></a>
            <Link to="/programs" className="hero-cta hero-cta--secondary">{t('hero.cta.explore', 'Explore Programs')}</Link>
          </div>
        </div>
      </div>
    </section>
  )
}