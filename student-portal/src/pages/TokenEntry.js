import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import logo from '../assets/logo.jpeg';

const API = process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000';

export default function TokenEntry(){
  const nav = useNavigate();
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setSuccess(false); setLoading(true);
    const code = token.trim().toUpperCase().replace(/\s/g, '');
    if (code.length !== 12) {
      setError('Token must be 12 characters.');
      setLoading(false);
      return;
    }
    try {
      const res = await fetch(`${API}/api/cms/portal/token/validate/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: code })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'Invalid token.');
      // Store validated token in localStorage for subsequent pages
      localStorage.setItem('portal_token', code);
      setSuccess(true);
      // Redirect to register after short delay
      // keep ?program=… from the main-site "Enroll Now" link so the course stays preselected
      setTimeout(() => nav('/register' + window.location.search, { replace: true }), 1200);
    } catch (err) {
      setError(err.message || 'Invalid token. Please contact admin.');
    } finally { setLoading(false); }
  };

  return (
    <div style={{minHeight:'100vh', display:'grid', placeItems:'center', background:'radial-gradient(800px 400px at 20% 10%, rgba(249,150,82,0.18), transparent 60%), #f8f9fb', padding:24}}>
      <motion.div
        style={{width:'min(420px,100%)', background:'#fff', border:'2px solid #f99652', borderRadius:0, padding:22}}
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
      >
        <div style={{display:'flex', gap:12, alignItems:'center', marginBottom:12}}>
          <img src={logo} alt="J&J" style={{width:42, height:42, borderRadius:8, objectFit:'cover', border:'1px solid #e6e8ec'}} />
          <div>
            <h1 style={{fontFamily:'Fraunces,serif', margin:0, fontSize:20}}>Portal Access</h1>
            <p style={{margin:0, color:'#6b7280', fontSize:12}}>Enter your 12-character access token to continue</p>
          </div>
        </div>
        {error && <div role="alert" style={{background:'#fef3f2', border:'1px solid #fecdc9', color:'#b42318', padding:10, marginBottom:12, fontSize:12}}>{error}</div>}
        {success && <div role="status" style={{background:'#e8f5ee', border:'1px solid #c6e9d6', color:'#0f5132', padding:10, marginBottom:12, fontSize:12, fontWeight:700}}>✓ Token validated. Redirecting…</div>}
        <form onSubmit={handleSubmit} style={{display:'grid', gap:10}}>
          <label style={{display:'grid', gap:4, textAlign:'left', fontSize:12, fontWeight:700}}>
            Access Token
            <input
              value={token}
              onChange={e => setToken(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
              placeholder="e.g. A3K9M2P7X4Y1"
              maxLength={12}
              autoComplete="off"
              style={{padding:'10px 12px', border:'1.5px solid #f99652', borderRadius:0, letterSpacing:2, fontWeight:600, fontFamily:'monospace'}}
              required
              disabled={loading || success}
            />
            <small style={{color:'#9aa1b1'}}>12 characters (letters A-Z and numbers 0-9)</small>
          </label>
          <button className="btn primary" disabled={loading || success} style={{borderRadius:0, border:'1.5px solid #f99652', width:'100%', justifyContent:'center'}}>
            {loading ? 'Validating…' : 'Continue'}
          </button>
          <p style={{fontSize:13, color:'#475467', margin:'2px 0 0', textAlign:'center'}}>
            Already registered?{' '}
            <Link to="/login" style={{color:'#964905', fontWeight:800, textDecoration:'none'}}>Login to your account →</Link>
          </p>
          <p style={{fontSize:11, color:'#9aa1b1', margin:0, textAlign:'center'}}>Don't have a token? Contact the school administration.</p>
        </form>
      </motion.div>
    </div>
  );
}