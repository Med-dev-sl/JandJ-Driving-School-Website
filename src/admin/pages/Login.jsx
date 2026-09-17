import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import logo from '../../assets/logo.jpeg'
import '../styles/Admin.css'

export default function AdminLogin() {
  const { login, isAuthenticated } = useAuth()
  const nav = useNavigate()
  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (isAuthenticated) {
    // redirect if already logged in
    setTimeout(() => nav('/admin', { replace: true }), 0)
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(form)
      nav('/admin', { replace: true })
    } catch (err) {
      setError(err.message || 'Invalid credentials. Please try again.')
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

          <button className="admin-primary-btn" style={{ width:'100%', justifyContent:'center', padding:'12px' }} disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
            <span className="material-icons" style={{ fontSize: 18 }}>arrow_forward</span>
          </button>

          <div style={{ textAlign:'center', marginTop:14, fontSize:12, color:'#6b7280' }}>
            <Link to="/" style={{ color:'#6b7280', textDecoration:'none' }}>← Back to website</Link>
            <span style={{ margin:'0 8px', opacity:.4 }}>•</span>
            <a href="/admin/" style={{ color:'#6b7280', textDecoration:'none' }}>Django admin</a>
          </div>
        </div>
      </form>
    </div>
  )
}