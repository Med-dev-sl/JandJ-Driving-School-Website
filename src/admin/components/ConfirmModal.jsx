import { AnimatePresence, motion } from 'framer-motion'

export default function ConfirmModal({ open, title='Confirm logout', message='Are you sure you want to logout? You will be redirected to the login page.', confirmText='Yes, logout', cancelText='No, stay', onConfirm, onCancel, variant='danger' }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="admin-modal-overlay"
          initial={{ opacity:0 }}
          animate={{ opacity:1 }}
          exit={{ opacity:0 }}
          onClick={onCancel}
          aria-modal="true"
          role="dialog"
        >
          <motion.div
            className="admin-modal-card"
            initial={{ opacity:0, scale:0.96, y:12 }}
            animate={{ opacity:1, scale:1, y:0 }}
            exit={{ opacity:0, scale:0.98, y:8 }}
            transition={{ duration:0.26, ease:[0.2,0.8,0.2,1] }}
            onClick={e=>e.stopPropagation()}
          >
            <div className="admin-modal-icon error" style={{ borderColor: variant==='danger' ? '#b42318' : '#f99652' }}>
              <span className="material-icons">logout</span>
            </div>
            <h3 className="admin-modal-title">{title}</h3>
            <p className="admin-modal-message">{message}</p>
            <div style={{ display:'flex', gap:10, marginTop:16 }}>
              <button className="admin-btn" style={{ flex:1, borderRadius:0, border:'1.5px solid #e6e8ec' }} onClick={onCancel}>
                {cancelText}
              </button>
              <button className="admin-btn primary" style={{ flex:1, borderRadius:0, border: variant==='danger' ? '1.5px solid #b42318' : '1.5px solid #f99652', background: variant==='danger' ? '#b42318' : '#f99652' }} onClick={onConfirm}>
                {confirmText}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
