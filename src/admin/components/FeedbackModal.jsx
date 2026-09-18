import { AnimatePresence, motion } from 'framer-motion'

export default function FeedbackModal({ open, type='success', title, message, onClose, autoCloseMs }) {
  // type: 'success' | 'error'
  const isSuccess = type === 'success'
  // auto close for success
  // eslint-disable-next-line react-hooks/rules-of-hooks
  if (open && autoCloseMs && isSuccess) {
    // simple timeout via setTimeout outside React - handled by caller
  }
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="admin-modal-overlay"
          initial={{ opacity:0 }}
          animate={{ opacity:1 }}
          exit={{ opacity:0 }}
          onClick={onClose}
          aria-modal="true"
          role="dialog"
        >
          <motion.div
            className={`admin-modal-card ${isSuccess ? 'success' : 'error'}`}
            initial={{ opacity:0, scale:0.96, y:12 }}
            animate={{ opacity:1, scale:1, y:0 }}
            exit={{ opacity:0, scale:0.98, y:8 }}
            transition={{ duration:0.28, ease:[0.2,0.8,0.2,1] }}
            onClick={e=>e.stopPropagation()}
          >
            <div className={`admin-modal-icon ${isSuccess ? 'success' : 'error'}`}>
              <span className="material-icons">{isSuccess ? 'check_circle' : 'error'}</span>
            </div>
            <h3 className="admin-modal-title">{title || (isSuccess ? 'Success' : 'Error')}</h3>
            <p className="admin-modal-message">{message}</p>
            <button className={`admin-btn ${isSuccess ? 'primary' : ''}`} style={{ width:'100%', justifyContent:'center', marginTop:12, borderRadius:0, border: isSuccess ? '1.5px solid #0f5132' : '1.5px solid #b42318' }} onClick={onClose}>
              {isSuccess ? 'Continue' : 'Try again'}
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// Reusable hook-like helper to create modal state is left to caller
