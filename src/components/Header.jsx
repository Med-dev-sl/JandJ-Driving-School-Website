import { useState } from 'react'
import logo from '../assets/logo.jpeg'
import './Header.css'

const navigationItems = [
  { label: 'Home', href: '#home' },
  { label: 'Lessons', href: '#lessons' },
  { label: 'About us', href: '#about' },
]

function Header() {
  const [menuOpen, setMenuOpen] = useState(false)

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

        <nav
          id="main-navigation"
          className={`main-navigation${menuOpen ? ' is-open' : ''}`}
          aria-label="Main navigation"
        >
          {navigationItems.map((item) => (
            <a key={item.label} href={item.href} onClick={() => setMenuOpen(false)}>
              {item.label}
            </a>
          ))}
          <a className="header-cta" href="#book-lesson" onClick={() => setMenuOpen(false)}>
            Book a lesson <span aria-hidden="true">-&gt;</span>
          </a>
        </nav>
      </div>
    </header>
  )
}

export default Header
