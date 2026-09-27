export default function Profile(){
  const user=JSON.parse(localStorage.getItem('student_user')||'null');
  const app=user?.application||null;
  return (
    <div>
      <h1 style={{fontFamily:'Fraunces,serif'}}>Profile</h1>
      <div className="card" style={{display:'flex', gap:16, alignItems:'center', flexWrap:'wrap'}}>
        <div style={{width:96,height:120, borderRadius:0, overflow:'hidden', border:'1.5px solid #f99652', background:'#fff', display:'grid', placeItems:'center', flexShrink:0}}>
          {user?.photo
            ? <img src={user.photo} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}} />
            : <div style={{width:'100%',height:'100%', background:'#f99652', color:'#fff', display:'grid', placeItems:'center', fontWeight:800, fontSize:28}}>{(user?.name||'S')[0].toUpperCase()}</div>}
        </div>
        <div style={{flex:1, minWidth:200}}>
          <div style={{fontSize:11, fontWeight:700, color:'#9aa1b1', letterSpacing:'.06em', textTransform:'uppercase'}}>Name</div>
          <strong style={{fontSize:18}}>{user?.name||'Student'}</strong>
          <div style={{fontSize:12,color:'#6b7280', marginTop:4}}>{user?.email||'student@jandj.com'}</div>
          <div style={{fontSize:11, color:'#6b7280'}}>Student Portal • J & J Driving School</div>
          {app && (
            <div style={{display:'flex', gap:6, flexWrap:'wrap', marginTop:8}}>
              <span style={{fontSize:11, background:'#f2f3f5', border:'1px solid #e6e8ec', padding:'3px 8px'}}>{app.application_number}</span>
              <span style={{fontSize:11, background:'#e8f5ee', border:'1px solid #c6e9d6', color:'#0f5132', padding:'3px 8px', fontWeight:700}}>{app.status}</span>
            </div>
          )}
        </div>
      </div>
      {app && (
        <div className="card">
          <h2>Enrollment</h2>
          <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:10, fontSize:13}}>
            <div><div style={{fontSize:11, color:'#9aa1b1', fontWeight:700}}>Training</div><strong>{app.training_type || '—'}</strong></div>
            <div><div style={{fontSize:11, color:'#9aa1b1', fontWeight:700}}>Duration</div><strong>{app.training_duration || '—'}</strong></div>
            <div><div style={{fontSize:11, color:'#9aa1b1', fontWeight:700}}>Phone</div><strong>{app.phone || '—'}</strong></div>
            <div><div style={{fontSize:11, color:'#9aa1b1', fontWeight:700}}>Application #</div><strong style={{fontFamily:'monospace'}}>{app.application_number}</strong></div>
          </div>
        </div>
      )}
      <div className="card"><h2>Account</h2><p style={{fontSize:13, color:'#6b7280'}}>You are logged in with the username and password created during registration. Only approved applications can login — pending or rejected applications will show an error at login.</p></div>
    </div>
  );
}
