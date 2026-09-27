import { useEffect, useState } from 'react';
const API = process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000';
export default function Dashboard(){
  const [courses,setCourses]=useState([]);
  const [apps,setApps]=useState([]);
  const [lessons,setLessons]=useState([]);
  useEffect(()=>{
    fetch(`${API}/api/cms/programs/`).then(r=>r.json()).then(d=> setCourses(d.programs||[])).catch(()=>{});
    // try admin apps if logged as staff, fallback to empty
    const token=localStorage.getItem('student_token');
    fetch(`${API}/api/admin/cms/courses/`,{headers: token?{Authorization:`Bearer ${token}`}:{}}).then(r=>r.json()).then(d=>{ if(d.ok) setApps(d.items||[]) }).catch(()=>{});
    // my assigned schedules (students see only their own)
    fetch(`${API}/api/cms/portal/schedules/`,{headers: token?{Authorization:`Bearer ${token}`}:{}}).then(r=>r.json()).then(d=>{ if(d.ok) setLessons((d.items||[]).filter(s=> s.is_upcoming).slice(0,3)) }).catch(()=>{});
  },[]);
  const user=JSON.parse(localStorage.getItem('student_user')||'null');
  return (
    <div>
      <h1 style={{fontFamily:'Fraunces,serif', margin:'0 0 6px'}}>Welcome, {user?.name || 'Student'}!</h1>
      <p style={{color:'#6b7280', margin:'0 0 16px'}}>Track your driving courses and application status.</p>
      <div className="grid2">
        <div className="card"><h2>Available Programs</h2>{courses.slice(0,4).map(c=> <div key={c.id} style={{display:'flex', gap:10, padding:'8px 0', borderBottom:'1px solid #f2f3f5'}}><div style={{width:48,height:32, background:'#f2f3f5', border:'1.5px solid #f99652', borderRadius:0, overflow:'hidden', display:'grid', placeItems:'center'}}>{c.image? <img src={c.image} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/>: 'No img'}</div><div><strong style={{fontSize:13}}>{c.title}</strong><div style={{fontSize:11,color:'#6b7280'}}>{c.duration} • SLe {c.price}</div></div></div>)}</div>
        <div className="card"><h2>Quick Links</h2><ul style={{margin:0, paddingLeft:18, lineHeight:1.8, fontSize:13}}><li><a href="https://www.jandjdrivingschool.org/register">Apply for new program</a></li><li><a href="https://www.jandjdrivingschool.org/contact">Contact support</a></li><li><a href="https://www.jandjdrivingschool.org/gallery">Gallery</a></li></ul></div>
      </div>
      <div className="card">
        <h2>Upcoming Lessons <a href="/schedules" style={{fontSize:12, color:'#f99652', fontWeight:700, marginLeft:8}}>View all →</a></h2>
        {lessons.length ? lessons.map(s=> (
          <div key={s.id} style={{display:'flex', gap:10, alignItems:'center', padding:'8px 0', borderBottom:'1px solid #f2f3f5'}}>
            <div style={{minWidth:86, fontWeight:800, fontSize:12}}>{s.date}<div style={{fontSize:11, color:'#6b7280', fontWeight:400}}>{(s.start_time||'').slice(0,5)} → {(s.end_time||'').slice(0,5)}</div></div>
            <div style={{flex:1}}><strong style={{fontSize:13}}>{s.title}</strong><div style={{fontSize:11, color:'#6b7280'}}>{s.instructor ? `Instructor: ${s.instructor} • ` : ''}{s.location || s.period_label || s.period}</div></div>
            <span style={{fontSize:11, fontWeight:700, background:'#fff2e8', border:'1px solid #ffd7b8', color:'#964905', padding:'3px 8px'}}>{s.status_label || s.status}</span>
          </div>
        )) : <p style={{color:'#6b7280', fontSize:13}}>No upcoming lessons assigned yet — your admin-assigned lessons will appear here.</p>}
      </div>
      <div className="card"><h2>My Applications</h2>{apps.length? <table style={{width:'100%', fontSize:13, borderCollapse:'collapse'}}><thead><tr style={{textAlign:'left', fontSize:11, color:'#6b7280'}}><th>Title</th><th>Price</th><th>Status</th></tr></thead><tbody>{apps.slice(0,5).map(a=> <tr key={a.id} style={{borderTop:'1px solid #f2f3f5'}}><td>{a.title}</td><td>SLe {a.price}</td><td>{a.is_active?'Active':'Inactive'}</td></tr>)}</tbody></table> : <p style={{color:'#6b7280', fontSize:13}}>No applications yet — demo data shown. Login as <code>JandJ0001 / JandJ@2026</code> to see live admin data.</p>}</div>
    </div>
  );
}
