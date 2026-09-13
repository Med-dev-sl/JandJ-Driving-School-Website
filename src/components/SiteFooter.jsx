import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import logo from '../assets/logo.jpeg'
import useReveal from '../hooks/useReveal'
import { useTranslation } from '../i18n'
import './SiteFooter.css'

const BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

const FALLBACK = {
  description: 'NYS-certified driving school serving Brooklyn. Certified instructors, road test escort services, and packages for every driver.',
  logo: null,
  contact: {
    title: 'Contact Us',
    phone: '1-800-DRIVE-JJ',
    email: 'info@jjdrivingschool.com',
    address: '7420 Ridge Blvd, Suite 4B\nBrooklyn, NY 11209',
    hours: 'Mon–Sat: 8:00 AM – 7:00 PM',
  },
  quick_links: {
    title: 'Quick Links',
    items: [
      { id: 1, title: 'Home', url: '/' },
      { id: 2, title: 'About Us', url: '/about' },
      { id: 3, title: 'Programs', url: '/programs' },
      { id: 4, title: 'Gallery', url: '/gallery' },
      { id: 5, title: 'Contact', url: '/contact' },
    ],
  },
  socials: {
    title: 'Follow Us',
    items: [
      { id: 1, name: 'Facebook', url: 'https://facebook.com', material_icon: 'facebook', icon: null },
      { id: 2, name: 'Instagram', url: 'https://instagram.com', material_icon: 'camera_alt', icon: null },
      { id: 3, name: 'YouTube', url: 'https://youtube.com', material_icon: 'play_circle', icon: null },
    ],
  },
  bottom_text: '',
}

function LinkRenderer({ url, label }) {
  const content = (
    <>
      {label}
      <span className="site-footer-link-arrow material-icons" aria-hidden="true">arrow_forward</span>
    </>
  )
  return /^https?:\/\//.test(url) ? (
    <a href={url} target="_blank" rel="noopener noreferrer">{content}</a>
  ) : (
    <Link to={url}>{content}</Link>
  )
}

export default function SiteFooter() {
  const { t } = useTranslation()
  const [data, setData] = useState(null)

  useEffect(() => {
    fetch(`${BASE}/api/cms/footer/`)
      .then((r) => r.json())
      .then(setData)
      .catch(() => setData(FALLBACK))
  }, [])

  useReveal([data])

  const footer = data ?? FALLBACK
  const contact = footer.contact ?? FALLBACK.contact
  const quickLinks = footer.quick_links ?? FALLBACK.quick_links
  const socials = footer.socials ?? FALLBACK.socials
  const year = new Date().getFullYear()
  const brandLogo = footer.logo || logo
  const footerDescription = footer.description || t('mission.fallbackDescription', FALLBACK.description)
  const contactTitle = contact.title || t('footer.contactTitle', 'Contact Us')
  const quickLinksTitle = quickLinks.title || t('footer.quickLinksTitle', 'Quick Links')
  const socialTitle = socials.title || t('footer.socialTitle', 'Follow Us')
  const copyrightText = footer.bottom_text ? `© ${year} ${footer.bottom_text}` : t('footer.copyright', '© {year} J & J Driving School. All rights reserved.', { year })
  // ensure footer.hours is referenced for i18n coverage
  void t('footer.hours', 'Working hours')
  const addressLines = (contact.address || '').split('\n').filter(Boolean)
  const hoursLines = (contact.hours || '').split('\n').filter(Boolean)

  return (
    <footer className="site-footer">
      <div className="site-footer-top" aria-hidden="true" />
      <span className="site-footer-orb" aria-hidden="true" />

      <div className="site-footer-inner">
        <div className="site-footer-grid">
          {/* Brand */}
          <div className="site-footer-col site-footer-brand" data-reveal="up">
            <a href="/" className="site-footer-logo" aria-label="J and J Driving School home">
              <img src={brandLogo} alt="J & J Driving School logo" />
              <span className="site-footer-brand-name">
                <strong>J&amp;J</strong>
                <span>Driving School</span>
              </span>
            </a>
            {footerDescription && <p className="site-footer-desc">{footerDescription}</p>}

            {socials.items.length > 0 && (
              <div className="site-footer-socials">
                <p className="site-footer-social-title">{socialTitle}</p>
                <div className="site-footer-social-row">
                  {socials.items.map((s) => (
                    <a
                      key={s.id}
                      className="site-footer-social"
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={s.name}
                      title={s.name}
                    >
                      {s.icon
                        ? <img className="site-footer-social-img" src={s.icon} alt={s.name} />
                        : <span className="material-icons" aria-hidden="true">{s.material_icon || 'share'}</span>}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Quick links */}
          <div className="site-footer-col" data-reveal="up" style={{ '--reveal-delay': '80ms' }}>
            <h3 className="site-footer-heading">
              <span className="site-footer-heading-line" aria-hidden="true" />
              {quickLinksTitle}
            </h3>
            <ul className="site-footer-links">
              {(quickLinks.items || []).map((l) => (
                <li key={l.id}>
                  <LinkRenderer url={l.url} label={l.title} />
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div className="site-footer-col" data-reveal="up" style={{ '--reveal-delay': '150ms' }}>
            <h3 className="site-footer-heading">
              <span className="site-footer-heading-line" aria-hidden="true" />
              {contactTitle}
            </h3>
            <ul className="site-footer-contact">
              {contact.phone && (
                <li>
                  <span className="material-icons" aria-hidden="true">call</span>
                  <a href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}>{contact.phone}</a>
                </li>
              )}
              {contact.email && (
                <li>
                  <span className="material-icons" aria-hidden="true">mail</span>
                  <a href={`mailto:${contact.email}`}>{contact.email}</a>
                </li>
              )}
              {addressLines.length > 0 && (
                <li>
                  <span className="material-icons" aria-hidden="true">place</span>
                  <span className="site-footer-contact-multi">
                    {addressLines.map((line, i) => <span key={i}>{line}</span>)}
                  </span>
                </li>
              )}
              {hoursLines.length > 0 && (
                <li>
                  <span className="material-icons" aria-hidden="true">schedule</span>
                  <span className="site-footer-contact-multi">
                    {hoursLines.map((line, i) => <span key={i}>{line}</span>)}
                  </span>
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>

      <div className="site-footer-bottom">
        <div className="site-footer-bottom-inner">
          <p>{copyrightText}</p>
          <p className="site-footer-bottom-by">J&amp;J Driving School &middot; Safe Streets, Smart Drivers</p>
        </div>
      </div>
    </footer>
  )
}