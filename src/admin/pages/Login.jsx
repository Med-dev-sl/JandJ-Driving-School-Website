import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import logo from '../../assets/logo.jpeg'
import FeedbackModal from '../components/FeedbackModal'
import '../styles/Admin.css'

export default function AdminLogin() {
  const { login, isAuthenticated } = useAuth()
  const nav = useNavigate()
  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [modal, setModal] = useState({ open:false, type:'success', title:'', message:'' })

  if (isAuthenticated) {
    // redirect if already logged in
    setTimeout(() => nav('/admin', { replace: true }), 0)
  }

  const closeModal = ()=>{
    const wasSuccess = modal.type==='success'
    setModal(m=>({ ...m, open:false }))
    if(wasSuccess) nav('/admin', { replace: true })
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(form)
      setModal({ open:true, type:'success', title:'Login successful', message:`Welcome back, ${form.username || 'Admin'}! You will be redirected to the dashboard.` })
      // auto-redirect after 1.4s if user doesn't close
      setTimeout(()=>{ setModal(m=> m.open ? ({...m, open:false}) : m); nav('/admin', { replace: true }) }, 1400)
    } catch (err) {
      const msg = err.message || 'Wrong password or username. Please check your credentials and try again.'
      setError(msg)
      setModal({ open:true, type:'error', title:'Login failed', message: msg.includes('Wrong') ? msg : `Wrong password. ${msg}` })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="admin-login-wrap">
      <form className="admin-login-card" onSubmit={onSubmit}>
        <div className="admin-login-head">
          <img src={logo} alt="J&J" />
          <h1>J&amp;J Admin</h1>
          <p>Sign in to manage your driving school CMS</p>
        </div>
        <div className="admin-login-body">
          {error && <div className="admin-alert error">{error}</div>}

          <div className="admin-field" style={{ marginBottom: 12 }}>
            <label>Username or Email</label>
            <input
              autoFocus
              placeholder="admin"
              value={form.username}
              onChange={e => setForm({ ...form, username: e.target.value })}
              required
            />
          </div>
          <div className="admin-field" style={{ marginBottom: 6 }}>
            <label>Password</label>
            <input
              type="password"
              placeholder="••••••••"
              value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })}
              required
            />
          </div>

          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', margin:'10px 0 16px', fontSize:12 }}>
            <label style={{ display:'flex', gap:6, alignItems:'center', color:'#475467' }}>
              <input type="checkbox" defaultChecked /> Remember me
            </label>
            <a href="/password-reset/" style={{ color:'#f99652', textDecoration:'none', fontWeight:700 }}>Forgot password?</a>
          </div>

          <button className="admin-primary-btn" style={{ width:'100%', justifyContent:'center', padding:'12px', borderRadius:0, border:'1.5px solid #f99652' }} disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
            <span className="material-icons" style={{ fontSize: 18 }}>arrow_forward</span>
          </button>
        </div>
      </form>
      <FeedbackModal
        open={modal.open}
        type={modal.type}
        title={modal.title}
        message={modal.message}
        onClose={closeModal}
      />
    </div>
  )
}