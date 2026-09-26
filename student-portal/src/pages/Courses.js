import { useEffect, useState } from 'react';
const API = process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000';
export default function Courses(){
  const [courses,setCourses]=useState([]);
  const [q,setQ]=useState('');
  useEffect(()=>{ fetch(`${API}/api/cms/programs/`).then(r=>r.json()).then(d=> setCourses(d.programs||[])).catch(()=>{}); },[]);
  const filtered=courses.filter(c=> (c.title+c.slug).toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <h1 style={{fontFamily:'Fraunces,serif'}}>My Courses</h1>
      <input placeholder="Search courses…" value={q} onChange={e=>setQ(e.target.value)} style={{width:'100%', padding:'10px 12px', border:'1.5px solid #f99652', borderRadius:0, marginBottom:12}} />
      <div style={{display:'grid', gap:12}}>
        {filtered.map(c=> (
          <div key={c.id} className="card" style={{display:'flex', gap:12, alignItems:'center'}}>
            <div style={{width:80,height:56, border:'1.5px solid #f99652', borderRadius:0, overflow:'hidden', background:'#f2f3f5', display:'grid', placeItems:'center'}}>{c.image? <img src={c.image} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : 'No image'}</div>
            <div style={{flex:1}}><strong>{c.title}</strong><div style={{fontSize:12,color:'#6b7280'}}>{c.short_description||c.description?.slice(0,80)} • {c.duration} • SLe {c.price}</div></div>
            <span style={{background:'#fff2e8', border:'1px solid #ffd7b8', color:'#964905', padding:'4px 8px', fontSize:11, fontWeight:700, borderRadius:0}}>{c.tag||'—'}</span>
          </div>
        ))}
        {!filtered.length && <p style={{color:'#6b7280'}}>No courses found.</p>}
      </div>
    </div>
  );
}
