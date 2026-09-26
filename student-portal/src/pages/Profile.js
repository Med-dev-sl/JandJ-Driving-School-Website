export default function Profile(){
  const user=JSON.parse(localStorage.getItem('student_user')||'null');
  return (
    <div>
      <h1 style={{fontFamily:'Fraunces,serif'}}>Profile</h1>
      <div className="card" style={{display:'flex', gap:16, alignItems:'center'}}>
        <div style={{width:64,height:64, borderRadius:0, background:'#f99652', color:'#fff', display:'grid', placeItems:'center', fontWeight:800, fontSize:20}}>{(user?.name||'S')[0].toUpperCase()}</div>
        <div><strong>{user?.name||'Student'}</strong><div style={{fontSize:12,color:'#6b7280'}}>{user?.email||'student@jandj.com'}</div><div style={{fontSize:11, color:'#6b7280'}}>Student Portal • J & J Driving School</div></div>
      </div>
      <div className="card"><h2>Account</h2><p style={{fontSize:13, color:'#6b7280'}}>This portal uses the same Django auth as the main site (`JandJ0001 / JandJ@2026` or `student / student` demo). Your applications sync via `GET /api/cms/programs/` and admin `GET /api/admin/cms/courses/`.</p></div>
    </div>
  );
}
