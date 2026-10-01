import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import ConfirmModal from './ConfirmModal'
import logo from '../../assets/logo.jpeg'

const navGroups = [
  {
    label: 'Overview',
    items: [
      { to: '/admin', label: 'Dashboard', icon: 'dashboard', end: true },
      { to: '/admin/schedules', label: 'Schedules', icon: 'calendar_month' },
      { to: '/admin/inquiries', label: 'Inquiries', icon: 'mail' },
      { to: '/admin/students', label: 'Registrations', icon: 'how_to_reg' },
      { to: '/admin/id-cards', label: 'ID Cards', icon: 'badge' },
      { to: '/admin/certificates', label: 'Certificates', icon: 'workspace_premium' },
      { to: '/admin/payments', label: 'Payments', icon: 'payments' },
      { to: '/admin/pin-tokens', label: 'PIN Tokens', icon: 'pin' },
    ],
  },
  {
    label: 'Content (CMS)',
    items: [
      { to: '/admin/courses', label: 'Programs / Courses', icon: 'menu_book' },
      { to: '/admin/banners', label: 'Banners & Heroes', icon: 'image' },
      { to: '/admin/about', label: 'About Page', icon: 'info' },
      { to: '/admin/gallery', label: 'Gallery', icon: 'photo_library' },
      { to: '/admin/testimonials', label: 'Testimonials', icon: 'reviews' },
      { to: '/admin/contact', label: 'Contact Page', icon: 'contact_mail' },
    ],
  },
  {
    label: 'Settings',
    items: [
      { to: '/admin/footer', label: 'Footer & Socials', icon: 'public' },
      { to: '/admin/languages', label: 'Languages', icon: 'language' },
      { to: '/admin/statistics', label: 'Statistics', icon: 'bar_chart' },
      { to: '/admin/users', label: 'Users & Groups', icon: 'group' },
    ],
  },
]

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const initials = (user?.username?.[0] || 'A').toUpperCase()
  const handleLogout = ()=>{
    setConfirmOpen(false)
    logout()
    navigate('/admin/login', { replace: true })
  }
  return (
    <motion.aside
      initial={{ x: 0 }}
      className={`admin-sidebar ${open ? 'is-open' : ''}`}
    >
      <motion.div className="admin-sidebar-brand" initial={{ opacity:0, y:-8 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.4, ease:[0.2,0.8,0.2,1] }}>
        <motion.img src={logo} alt="" animate={{ rotate: [0, -2, 2, 0] }} transition={{ duration:6, repeat: Infinity, ease:'easeInOut' }} />
        <div>
          <strong>J&amp;J Admin</strong>
          <div style={{ fontSize: 12, color: '#9aa1b1' }}>Driving School CMS</div>
        </div>
      </motion.div>

      <motion.div className="admin-sidebar-nav" initial="hidden" animate="show" variants={{ hidden:{}, show:{ transition:{ staggerChildren:0.04, delayChildren:0.12 } } }}>
        {navGroups.map(g => (
          <motion.div key={g.label} className="admin-nav-section" variants={{ hidden:{opacity:0, y:6}, show:{opacity:1, y:0, transition:{duration:0.32}} }}>
            <div className="admin-nav-label">{g.label}</div>
            {g.items.map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
                onClick={onClose}
              >
                <motion.span className="material-icons" whileHover={{ scale:1.12, rotate:2 }} transition={{ type:'spring', stiffness:400 }}>{item.icon}</motion.span>
                {item.label}
              </NavLink>
            ))}
          </motion.div>
        ))}
      </motion.div>

      <motion.div className="admin-sidebar-footer" initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:0.4 }}>
        <motion.div className="admin-sidebar-user" whileHover={{ scale:1.01, y:-1 }} transition={{ type:'spring', stiffness:300 }}>
          <div className="admin-avatar">{initials}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <strong style={{ display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user?.username || 'Admin'}</strong>
            <span>{user?.role || 'Staff'}</span>
          </div>
          <motion.button whileTap={{ scale:0.94 }} className="admin-icon-btn" style={{ background: '#fff', borderColor: '#e6e8ec' }} onClick={()=>setConfirmOpen(true)} title="Logout">
            <span className="material-icons" style={{ fontSize: 18 }}>logout</span>
          </motion.button>
        </motion.div>
        <a href="/admin" style={{ display: 'block', marginTop: 10, fontSize: 11, color: '#6b7280', textAlign: 'center', textDecoration: 'none' }}>
          v1.1.0 • Portal
        </a>
      </motion.div>
      <ConfirmModal
        open={confirmOpen}
        title="Confirm logout"
        message="Are you sure you want to logout? You will be redirected to the login page."
        confirmText="Yes, logout"
        cancelText="No, stay"
        onConfirm={handleLogout}
        onCancel={()=>setConfirmOpen(false)}
        variant="danger"
      />
    </motion.aside>
  )
}
