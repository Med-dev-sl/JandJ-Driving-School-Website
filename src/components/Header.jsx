import { useState, useEffect, useRef } from 'react'
import logo from '../assets/logo.jpeg'
import './Header.css'

const navigationItems = [
  { label: 'About', href: '#about', icon: 'info' },
  { label: 'Courses', href: '#courses', icon: 'menu_book' },
  { label: 'Gallery', href: '#gallery', icon: 'photo_library' },
  { label: 'Contact', href: '#contact', icon: 'contact_mail' },
]

function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [active, setActive] = useState('#about')
  const headerRef = useRef(null)

  useEffect(()=>{
    const onClickOutside = (e)=>{
      if(menuOpen && headerRef.current && !headerRef.current.contains(e.target)){
        setMenuOpen(false)
      }
    }
    const onEsc = (e)=>{ if(e.key==='Escape') setMenuOpen(false) }
    const onResize = ()=>{ if(window.innerWidth>760) setMenuOpen(false) }
    document.addEventListener('click', onClickOutside)
    document.addEventListener('keydown', onEsc)
    window.addEventListener('resize', onResize)
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return ()=>{
      document.removeEventListener('click', onClickOutside)
      document.removeEventListener('keydown', onEsc)
      window.removeEventListener('resize', onResize)
      document.body.style.overflow = ''
    }
  },[menuOpen])

  return (
    <header ref={headerRef} className="site-header">
      <div className="header-pattern" aria-hidden="true" />
      <div className="header-inner">
        <a className="brand" href="#home" aria-label="J and J Driving School home">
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
            <a
              key={item.label}
              href={item.href}
              className={active === item.href ? 'active' : ''}
              onClick={() => {
                setActive(item.href)
                setMenuOpen(false)
              }}
            >
              <span className="material-icons nav-item-icon" aria-hidden="true">{item.icon}</span>
              {item.label}
            </a>
          ))}
          <a className="header-login" href="/login/" onClick={() => setMenuOpen(false)}><span className="material-icons" aria-hidden="true">login</span> Login</a>
        </nav>

        <div className="header-actions">
          <button
            className="menu-toggle modern"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="main-navigation"
            aria-label="Toggle menu"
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
