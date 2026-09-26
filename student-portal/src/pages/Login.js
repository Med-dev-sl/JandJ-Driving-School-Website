import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const API = process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000';

export default function Login(){
  const nav = useNavigate();
  const [form,setForm]=useState({username:'',password:''});
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  const onSubmit=async e=>{
    e.preventDefault(); setError(''); setLoading(true);
    try{
      const res=await fetch(`${API}/api/admin/login/`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(form),credentials:'include'});
      const data=await res.json();
      if(!res.ok||!data.ok) throw new Error(data.error||'Invalid credentials');
      localStorage.setItem('student_token', data.token);
      localStorage.setItem('student_user', JSON.stringify({name:data.username,email:data.email}));
      nav('/',{replace:true});
    }catch(err){
      // demo fallback for local dev without backend
      if(form.username==='student' && form.password==='student'){
        localStorage.setItem('student_token','demo');
        localStorage.setItem('student_user',JSON.stringify({name:'Demo Student',email:'student@demo.com'}));
        nav('/',{replace:true});
      }else{
        setError(err.message);
      }
    }finally{setLoading(false)}
  };
  return (
    <div style={{minHeight:'100vh', display:'grid', placeItems:'center', background:'radial-gradient(800px 400px at 20% 10%, rgba(249,150,82,0.18), transparent 60%), #f8f9fb', padding:24}}>
      <form onSubmit={onSubmit} style={{width:'min(420px,100%)', background:'#fff', border:'2px solid #f99652', borderRadius:0, padding:22}}>
        <h1 style={{fontFamily:'Fraunces,serif', margin:'0 0 6px'}}>Student Portal</h1>
        <p style={{margin:'0 0 12px', color:'#6b7280', fontSize:13}}>Sign in with your student account (or use student / student for demo)</p>
        {error && <div style={{background:'#fef3f2', border:'1px solid #fecdc9', color:'#b42318', padding:8, marginBottom:12, fontSize:12}}>{error}</div>}
        <div style={{display:'grid', gap:10}}>
          <label style={{display:'grid', gap:4, textAlign:'left', fontSize:12, fontWeight:700}}>Username<input value={form.username} onChange={e=>setForm({...form,username:e.target.value})} placeholder="JandJ0001 or student" style={{padding:'10px 12px', border:'1.5px solid #f99652', borderRadius:0}} required /></label>
          <label style={{display:'grid', gap:4, textAlign:'left', fontSize:12, fontWeight:700}}>Password<input type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="••••••••" style={{padding:'10px 12px', border:'1.5px solid #f99652', borderRadius:0}} required /></label>
          <button className="btn primary" disabled={loading} style={{borderRadius:0, border:'1.5px solid #f99652', width:'100%', justifyContent:'center'}}>{loading?'Signing in…':'Sign in'}</button>
        </div>
      </form>
    </div>
  );
}
