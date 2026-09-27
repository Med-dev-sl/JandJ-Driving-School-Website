import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const API = process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000';

const APP_STATUS = {
  approved: { bg: '#e8f5ee', fg: '#0f5132', border: '#c6e9d6', label: 'Approved' },
  submitted: { bg: '#fff2e8', fg: '#964905', border: '#ffd7b8', label: 'Under review' },
  draft: { bg: '#f2f3f5', fg: '#475467', border: '#e6e8ec', label: 'Draft' },
  rejected: { bg: '#fef3f2', fg: '#b42318', border: '#fecdc9', label: 'Rejected' },
};

export default function Dashboard(){
  const [courses,setCourses]=useState([]);
  const [lessons,setLessons]=useState([]);
  const [lessonsLoading,setLessonsLoading]=useState(true);
  const user=JSON.parse(localStorage.getItem('student_user')||'null');
  const application=user?.application||null;
  const appStyle=APP_STATUS[application?.status] || APP_STATUS.submitted;

  useEffect(()=>{
    // Public catalog — the only cross-origin read a student needs besides their own lessons
    fetch(`${API}/api/cms/programs/`).then(r=>r.json()).then(d=> setCourses(d.programs||[])).catch(()=>{});
    const token=localStorage.getItem('student_token');
    fetch(`${API}/api/cms/portal/schedules/`,{headers: token?{Authorization:`Bearer ${token}`}:{}})
      .then(async r=>{
        const d=await r.json().catch(()=> ({}));
        if(!r.ok||!d.ok) throw new Error();
        return d;
      })
      .then(d=> setLessons((d.items||[]).filter(s=> s.is_upcoming).slice(0,3)))
      .catch(()=> setLessons([]))
      .finally(()=> setLessonsLoading(false));
  },[]);

  return (
    <div>
      <h1 style={{fontFamily:'Fraunces,serif', margin:'0 0 6px'}}>Welcome, {user?.name || 'Student'}!</h1>
      <p style={{color:'#6b7280', margin:'0 0 16px'}}>Your application, lessons and programs — in one place.</p>

      {/* 1 — The student's own application status (from login, no extra request) */}
      <div className="card">
        <h2>My Application</h2>
        {application ? (
          <div style={{display:'flex', gap:12, alignItems:'center', flexWrap:'wrap'}}>
            <div style={{flex:1, minWidth:200}}>
              <div style={{fontWeight:800, fontSize:14}}>{application.training_type || 'Driving program'}</div>
              <div style={{fontSize:12, color:'#6b7280'}}>Reference: <code>{application.application_number}</code></div>
            </div>
            <span style={{fontSize:12, fontWeight:800, background:appStyle.bg, color:appStyle.fg, border:`1px solid ${appStyle.border}`, padding:'5px 10px'}}>{appStyle.label}</span>
          </div>
        ) : (
          <p style={{color:'#6b7280', fontSize:13, margin:0}}>No application linked to this account yet. <Link to="/" style={{color:'#f99652', fontWeight:700}}>Register here</Link> to start one.</p>
        )}
      </div>

      <div className="grid2">
        {/* 2 — The student's own upcoming lessons */}
        <div className="card">
          <h2>Upcoming Lessons <Link to="/schedules" style={{fontSize:12, color:'#f99652', fontWeight:700, marginLeft:8}}>View all →</Link></h2>
          {lessonsLoading
            ? <p style={{color:'#6b7280', fontSize:13}}>Loading your lessons…</p>
            : lessons.length ? lessons.map(s=> (
              <div key={s.id} style={{display:'flex', gap:10, alignItems:'center', padding:'8px 0', borderBottom:'1px solid #f2f3f5'}}>
                <div style={{minWidth:86, fontWeight:800, fontSize:12}}>{s.date}<div style={{fontSize:11, color:'#6b7280', fontWeight:400}}>{(s.start_time||'').slice(0,5)} → {(s.end_time||'').slice(0,5)}</div></div>
                <div style={{flex:1}}><strong style={{fontSize:13}}>{s.title}</strong><div style={{fontSize:11, color:'#6b7280'}}>{s.instructor ? `Instructor: ${s.instructor} • ` : ''}{s.location || s.period_label || s.period}</div></div>
                <span style={{fontSize:11, fontWeight:700, background:'#fff2e8', border:'1px solid #ffd7b8', color:'#964905', padding:'3px 8px'}}>{s.status_label || s.status}</span>
              </div>
            )) : <p style={{color:'#6b7280', fontSize:13}}>No upcoming lessons assigned yet — your admin-assigned lessons will appear here.</p>}
        </div>

        {/* 3 — Public program catalog */}
        <div className="card">
          <h2>Available Programs</h2>
          {courses.slice(0,4).map(c=> (
            <div key={c.id} style={{display:'flex', gap:10, padding:'8px 0', borderBottom:'1px solid #f2f3f5'}}>
              <div style={{width:48,height:32, background:'#f2f3f5', border:'1.5px solid #f99652', borderRadius:0, overflow:'hidden', display:'grid', placeItems:'center', flexShrink:0}}>
                {c.image
                  ? <img src={c.image} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}} />
                  : <span className="material-icons" style={{fontSize:18, color:'#9aa1b1'}}>directions_car</span>}
              </div>
              <div><strong style={{fontSize:13}}>{c.title}</strong><div style={{fontSize:11,color:'#6b7280'}}>{c.duration} • SLe {c.price}</div></div>
            </div>
          ))}
          {!courses.length && <p style={{color:'#6b7280', fontSize:13}}>Programs are loading…</p>}
        </div>
      </div>

      <div className="card">
        <h2>Quick Links</h2>
        <ul style={{margin:0, paddingLeft:18, lineHeight:1.8, fontSize:13}}>
          <li><Link to="/schedules" style={{color:'#f99652', fontWeight:700}}>My Schedules</Link> — see all assigned lessons</li>
          <li><a href="https://www.jandjdrivingschool.org/contact">Contact support</a></li>
          <li><a href="https://www.jandjdrivingschool.org/gallery">Gallery</a></li>
        </ul>
      </div>
    </div>
  );
}
