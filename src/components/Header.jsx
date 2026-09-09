import { useState } from 'react'
import logo from '../assets/logo.jpeg'
import './Header.css'

const navigationItems = [
  { label: 'About', href: '#about' },
  { label: 'Courses', href: '#courses' },
  { label: 'Gallery', href: '#gallery' },
  { label: 'Contact', href: '#contact' },
]

function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [active, setActive] = useState('#about')

  return (
    <header className="site-header">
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
              {item.label}
            </a>
          ))}
          <a className="header-login" href="/login/" onClick={() => setMenuOpen(false)}>Login</a>
        </nav>

        <div className="header-actions">
          <button
            className="menu-toggle"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="main-navigation"
            onClick={() => setMenuOpen((isOpen) => !isOpen)}
          >
            <span className="menu-toggle-label">Menu</span>
            <span className="menu-icon" aria-hidden="true">
              <span />
              <span />
            </span>
          </button>
        </div>
      </div>
    </header>
  )
}

export default Header
