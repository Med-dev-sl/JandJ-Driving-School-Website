import { useState, useEffect, useRef } from 'react'
import { NavLink } from 'react-router-dom'
import logo from '../assets/logo.jpeg'
import { useTranslation } from '../i18n'
import LanguageSwitcher from './LanguageSwitcher'
import './Header.css'

function Header() {
  const { t } = useTranslation()
  const [menuOpen, setMenuOpen] = useState(false)
  const headerRef = useRef(null)

  const navigationItems = [
    { label: t('header.nav.about', 'About'), href: '/about', icon: 'info' },
    { label: t('header.nav.programs', 'Programs'), href: '/programs', icon: 'menu_book' },
    { label: t('header.nav.gallery', 'Gallery'), href: '/gallery', icon: 'photo_library' },
    { label: t('header.nav.contact', 'Contact'), href: '/contact', icon: 'contact_mail' },
  ]

  useEffect(()=>{
    const onClickOutside = (e)=>{
      if(menuOpen && headerRef.current && !headerRef.current.contains(e.target)){
        setMenuOpen(false)
      }
    }
    const onEsc = (e)=>{ if(e.key==='Escape') setMenuOpen(false) }
    const onResize = ()=>{ if(window.innerWidth>1024) setMenuOpen(false) }
    document.addEventListener('click', onClickOutside)
    document.addEventListener('keydown', onEsc)
    window.addEventListener('resize', onResize)
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    document.body.classList.toggle('nav-open', menuOpen)
    return ()=>{
      document.removeEventListener('click', onClickOutside)
      document.removeEventListener('keydown', onEsc)
      window.removeEventListener('resize', onResize)
      document.body.style.overflow = ''
      document.body.classList.remove('nav-open')
    }
  },[menuOpen])

  return (
    <header ref={headerRef} className="site-header">
      <div className="header-pattern" aria-hidden="true" />
      <div className="header-inner">
        <a className="brand" href="/" aria-label="J and J Driving School home">
          <img className="brand-logo" src={logo} alt="" />
          <span className="brand-name">
            <strong>J&amp;J</strong>
            <span>Driving School</span>
          </span>
        </a>

        <nav
          id="main-navigation"
          className={`main-navigation${menuOpen ? ' is-open' : ''}`}
          aria-label="Main navigation"
        >
          <div className="drawer-header" aria-hidden="true">
            <img src={logo} alt="" className="drawer-logo" />
            <span className="drawer-brand-name"><strong>J&amp;J</strong> Driving School</span>
          </div>
          {navigationItems.map((item) => (
            <NavLink
              key={item.label}
              to={item.href}
              className={({ isActive }) => isActive ? 'active' : ''}
              onClick={() => setMenuOpen(false)}
            >
              <span className="material-icons nav-item-icon" aria-hidden="true">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
          <a className="header-login" href="/studentportal/login" onClick={() => setMenuOpen(false)}><span className="material-icons" aria-hidden="true">login</span> {t('header.nav.login', 'Login')}</a>
        </nav>

        <div className="header-actions">
          <LanguageSwitcher />
          <button
            className="menu-toggle modern"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="main-navigation"
            aria-label={t('header.menu.open', 'Toggle menu')}
            onClick={(e) => { e.stopPropagation(); setMenuOpen((isOpen) => !isOpen)}}
          >
            <span className="material-icons menu-icon-modern" aria-hidden="true">{menuOpen ? 'close' : 'menu'}</span>
          </button>
        </div>
        {menuOpen && <div className="nav-backdrop" onClick={()=> setMenuOpen(false)} aria-hidden="true" />}
      </div>
    </header>
  )
}

export default Header
