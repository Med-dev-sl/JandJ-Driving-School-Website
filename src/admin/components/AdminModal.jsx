import { motion, AnimatePresence } from 'framer-motion'

export default function AdminModal({ open, onClose, title, subtitle, children, footer, width='min(640px, 96vw)' }) {
  if (!open) return null
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="admin-modal-overlay"
          initial={{ opacity:0 }}
          animate={{ opacity:1 }}
          exit={{ opacity:0 }}
          onClick={onClose}
          style={{ zIndex: 60 }}
        >
          <motion.div
            className="admin-modal-card"
            initial={{ opacity:0, scale:0.96, y:14 }}
            animate={{ opacity:1, scale:1, y:0 }}
            exit={{ opacity:0, scale:0.98, y:8 }}
            transition={{ duration:0.26, ease:[0.2,0.8,0.2,1] }}
            onClick={e=>e.stopPropagation()}
            style={{ width, maxHeight:'90vh', overflow:'auto', textAlign:'left', padding:0 }}
          >
            <div style={{ padding:'16px 18px', borderBottom:'1px solid #e6e8ec', display:'flex', justifyContent:'space-between', alignItems:'center', background:'#fff' }}>
              <div>
                <h3 style={{ margin:0, fontSize:15, fontWeight:800, letterSpacing:'-0.01em' }}>{title}</h3>
                {subtitle && <p style={{ margin:'2px 0 0', fontSize:12, color:'#6b7280' }}>{subtitle}</p>}
              </div>
              <button className="admin-btn" style={{ borderRadius:0, border:'1.5px solid #e6e8ec' }} onClick={onClose} aria-label="Close">
                <span className="material-icons" style={{fontSize:18}}>close</span>
              </button>
            </div>
            <div style={{ padding:18 }}>
              {children}
            </div>
            {footer && <div style={{ padding:'12px 18px', borderTop:'1px solid #e6e8ec', background:'#fcfcfd', display:'flex', justifyContent:'flex-end', gap:8 }}>{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
