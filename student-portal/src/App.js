import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, NavLink } from 'react-router-dom';
import Register from './pages/Register';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Courses from './pages/Courses';
import Schedules from './pages/Schedules';
import Profile from './pages/Profile';
import Certificate from './pages/Certificate';
import TokenEntry from './pages/TokenEntry';
import logo from './assets/logo.jpeg';
import './App.css';

const API = process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000';

function RequireAuth({ children }) {
  const token = localStorage.getItem('student_token');
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

function Layout({ children }) {
  const [open, setOpen] = useState(false);
  const [certState, setCertState] = useState(null); // null | {finished, can_print}
  const isLoggedIn = !!localStorage.getItem('student_token');
  const user = JSON.parse(localStorage.getItem('student_user') || 'null');

  // certificate visibility: only shown after the course is finished
  useEffect(() => {
    if (!isLoggedIn) { setCertState(null); return; }
    const token = localStorage.getItem('student_token');
    fetch(`${API}/api/cms/portal/certificate/`, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d?.ok) setCertState({ finished: !!d.finished, can_print: !!d.can_print }); })
      .catch(() => setCertState(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoggedIn]);

  return (
    <div className="portal">
      <div className="portal-mobile-header">
        <button className="menu-btn" onClick={()=> setOpen(v=>!v)} aria-label="Toggle menu"><span className="material-icons">{open ? 'close' : 'menu'}</span></button>
        <img src={logo} alt="J&J" style={{width:32, height:32, borderRadius:6, objectFit:'cover', border:'1px solid #2a2e35'}} />
        <strong style={{fontFamily:'Fraunces,serif'}}>J&J Student</strong>
      </div>
      <div className={`portal-backdrop ${open ? 'is-open' : ''}`} onClick={()=> setOpen(false)} aria-hidden="true" />
      <aside className={`portal-sidebar ${open ? 'is-open' : ''}`}>
        <div className="portal-brand">
          <img src={logo} alt="J&J" className="portal-logo" style={{ width:42, height:42, borderRadius:8, objectFit:'cover', border:'1px solid #2a2e35' }} />
          <div><strong>J&J Student</strong><span>Portal</span></div>
        </div>
        <nav>
          {!isLoggedIn && (<>
            <NavLink to="/" end onClick={()=> setOpen(false)}>Register</NavLink>
            <NavLink to="/login" onClick={()=> setOpen(false)}>Login here</NavLink>
          </>)}
          {isLoggedIn && (<>
            <NavLink to="/dashboard" onClick={()=> setOpen(false)}>Dashboard</NavLink>
            <NavLink to="/schedules" onClick={()=> setOpen(false)}>My Schedules</NavLink>
            <NavLink to="/courses" onClick={()=> setOpen(false)}>My Courses</NavLink>
            {/* Certificate: only visible after the course is finished — faded until published */}
            {certState?.finished && (
              <NavLink
                to="/certificate"
                onClick={()=> setOpen(false)}
                className={({isActive}) => `${isActive ? 'active' : ''}${certState && !certState.can_print ? ' cert-locked' : ''}`}
              >
                <span style={{display:'flex', alignItems:'center', gap:8}}>
                  Certificate
                  {!certState.can_print && (
                    <span className="material-icons" style={{fontSize:14, opacity:.75}}>lock</span>
                  )}
                </span>
              </NavLink>
            )}
            <NavLink to="/profile" onClick={()=> setOpen(false)}>Profile</NavLink>
          </>)}
        </nav>
        {isLoggedIn && (
        <div className="portal-user">
          <div className="avatar" style={{overflow:'hidden', padding:0}}>
            {user?.photo
              ? <img src={user.photo} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}} />
              : (user?.name||'S')[0].toUpperCase()}
          </div>
          <div style={{flex:1, minWidth:0}}>
            <small style={{fontSize:10, color:'#9aa1b1', letterSpacing:'.06em', textTransform:'uppercase'}}>Name</small>
            <strong style={{display:'block', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis'}}>{user?.name || 'Student'}</strong>
            <small>{user?.email || 'student@jandj.com'}</small>
          </div>
          <button onClick={()=>{localStorage.removeItem('student_token'); localStorage.removeItem('student_user'); window.location='/login';}} title="Logout"><span className="material-icons">logout</span></button>
        </div>
        )}
      </aside>
      <main className="portal-main">{children}</main>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout><TokenEntry /></Layout>} />
      <Route path="/register" element={<Layout><Register /></Layout>} />
      <Route path="/login" element={<Login />} />
      <Route path="/dashboard" element={<Layout><RequireAuth><Dashboard /></RequireAuth></Layout>} />
      <Route path="/schedules" element={<Layout><RequireAuth><Schedules /></RequireAuth></Layout>} />
      <Route path="/courses" element={<Layout><RequireAuth><Courses /></RequireAuth></Layout>} />
      <Route path="/certificate" element={<Layout><RequireAuth><Certificate /></RequireAuth></Layout>} />
      <Route path="/profile" element={<Layout><RequireAuth><Profile /></RequireAuth></Layout>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
