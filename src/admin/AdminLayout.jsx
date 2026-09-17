import { useState } from 'react'
import { Outlet, Navigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useAuth } from './context/AuthContext'
import Sidebar from './components/Sidebar'
import './styles/Admin.css'

export default function AdminLayout() {
  const { isAuthenticated } = useAuth()
  const [open, setOpen] = useState(false)

  if (!isAuthenticated) return <Navigate to="/admin/login" replace />

  return (
    <div className="admin-root">
      <div className="admin-layout">
        <Sidebar open={open} onClose={() => setOpen(false)} />
        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity:0 }}
              animate={{ opacity:1 }}
              exit={{ opacity:0 }}
              transition={{ duration:0.2 }}
              onClick={() => setOpen(false)}
              style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.32)', backdropFilter:'blur(2px)', zIndex: 30 }}
            />
          )}
        </AnimatePresence>
        <div className="admin-main">
          {/* Outlet renders directly — page-level PageMotion handles entrance.
              Previous AnimatePresence mode="wait" with key={location.pathname}
              blocked rendering until exit finished → blank on navigate, visible only after refresh. */}
          <Outlet context={{ setOpen }} />
        </div>
      </div>
    </div>
  )
}
