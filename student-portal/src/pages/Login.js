import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import logo from '../assets/logo.jpeg';

const API = process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000';

export default function Login(){
  const nav = useNavigate();
  // Require validated portal token
  useEffect(()=>{
    if(!localStorage.getItem('portal_token')){
      nav('/', { replace: true });
    }
  }, [nav]);

  const [form,setForm]=useState({username:'',password:''});
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  const onSubmit=async e=>{
    e.preventDefault(); setError(''); setLoading(true);
    try{
      const res=await fetch(`${API}/api/cms/portal/login/`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(form),credentials:'include'});
      const data=await res.json().catch(()=> ({}));
      if(!res.ok||!data.ok) throw new Error(data.error||'Invalid username or password.');
      localStorage.setItem('student_token', data.token);
      localStorage.setItem('student_user', JSON.stringify({name:(data.application && data.application.applicant) || data.username,email:data.email,photo:data.photo || null,application:data.application||null}));
      nav('/dashboard',{replace:true});
    }catch(err){
      setError(err.message || 'Invalid username or password.');
    }finally{setLoading(false)}
  };
  return (
    <div style={{minHeight:'100vh', display:'grid', placeItems:'center', background:'radial-gradient(800px 400px at 20% 10%, rgba(249,150,82,0.18), transparent 60%), #f8f9fb', padding:24}}>
      <motion.form
        onSubmit={onSubmit}
        style={{width:'min(420px,100%)', background:'#fff', border:'2px solid #f99652', borderRadius:0, padding:22}}
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
      >
        <div style={{display:'flex', gap:12, alignItems:'center', marginBottom:12}}>
          <img src={logo} alt="J&J" style={{width:42, height:42, borderRadius:8, objectFit:'cover', border:'1px solid #e6e8ec'}} />
          <div>
            <h1 style={{fontFamily:'Fraunces,serif', margin:0, fontSize:20}}>Student Login</h1>
            <p style={{margin:0, color:'#6b7280', fontSize:12}}>Use the username & password from registration</p>
          </div>
        </div>
        {error && <div role="alert" style={{background:'#fef3f2', border:'1px solid #fecdc9', color:'#b42318', padding:10, marginBottom:12, fontSize:12}}>{error}</div>}
        <div style={{display:'grid', gap:10}}>
          <label style={{display:'grid', gap:4, textAlign:'left', fontSize:12, fontWeight:700}}>Username<input value={form.username} onChange={e=>setForm({...form,username:e.target.value})} placeholder="Username from registration" autoComplete="username" style={{padding:'10px 12px', border:'1.5px solid #f99652', borderRadius:0}} required /></label>
          <label style={{display:'grid', gap:4, textAlign:'left', fontSize:12, fontWeight:700}}>Password<input type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="••••••••" autoComplete="current-password" style={{padding:'10px 12px', border:'1.5px solid #f99652', borderRadius:0}} required /></label>
          <button className="btn primary" disabled={loading} style={{borderRadius:0, border:'1.5px solid #f99652', width:'100%', justifyContent:'center'}}>{loading?'Signing in…':'Login'}</button>
          <p style={{fontSize:12, color:'#6b7280', margin:'4px 0 0', textAlign:'center'}}>No account yet? <Link to="/" style={{color:'#f99652', fontWeight:700}}>Register here</Link></p>
          <p style={{fontSize:11, color:'#9aa1b1', margin:0, textAlign:'center'}}>Only approved applications can login. Pending or rejected applications will show an error.</p>
        </div>
      </motion.form>
    </div>
  );
}
