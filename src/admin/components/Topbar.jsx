import { motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'

export default function Topbar({ title, subtitle, onMenu, actions }) {
  const { logout } = useAuth()
  return (
    <motion.div className="admin-topbar" initial={{ opacity:0, y:-8 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.32, ease:[0.2,0.8,0.2,1] }}>
      <motion.div style={{ display: 'flex', alignItems: 'center', gap: 12 }} initial={{ opacity:0, x:-8 }} animate={{ opacity:1, x:0 }} transition={{ delay:0.08 }}>
        <motion.button whileTap={{ scale:0.94 }} className="admin-icon-btn admin-mobile-toggle" onClick={onMenu} aria-label="Open menu">
          <span className="material-icons">menu</span>
        </motion.button>
        <div className="admin-topbar-left">
          <motion.h1 initial={{ opacity:0, y:6 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.12 }}>{title}</motion.h1>
          {subtitle && <motion.p initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:0.18 }}>{subtitle}</motion.p>}
        </div>
      </motion.div>

      <motion.div className="admin-topbar-actions" initial={{ opacity:0, x:8 }} animate={{ opacity:1, x:0 }} transition={{ delay:0.16 }}>
        <motion.label className="admin-search" whileFocus={{ scale:1.01 }} transition={{ type:'spring', stiffness:300 }}>
          <span className="material-icons" style={{ fontSize: 18, color: '#9aa1b1' }}>search</span>
          <input placeholder="Search courses, students, inquiries…" />
          <span className="admin-kbd">⌘K</span>
        </motion.label>
        <motion.a whileHover={{ y:-1, scale:1.03 }} whileTap={{ scale:0.96 }} href="/" className="admin-icon-btn" title="View site">
          <span className="material-icons">open_in_new</span>
        </motion.a>
        <motion.button whileHover={{ y:-1 }} whileTap={{ scale:0.96 }} className="admin-icon-btn" title="Notifications">
          <span className="material-icons">notifications</span>
        </motion.button>
        <motion.div initial={{ opacity:0, scale:0.96 }} animate={{ opacity:1, scale:1 }} transition={{ delay:0.22 }}>{actions}</motion.div>
        <button className="admin-icon-btn" onClick={logout} title="Logout" style={{ display: 'none' }}>
          <span className="material-icons">logout</span>
        </button>
      </motion.div>
    </motion.div>
  )
}
