import { Routes, Route, Navigate, NavLink } from 'react-router-dom';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Courses from './pages/Courses';
import Profile from './pages/Profile';
import './App.css';

function RequireAuth({ children }) {
  // login removed for now — all portal pages are public, but keep helper for later
  return children;
  // const token = localStorage.getItem('student_token');
  // return token ? children : <Navigate to="/login" replace />;
}

function Layout({ children }) {
  const user = JSON.parse(localStorage.getItem('student_user') || 'null');
  return (
    <div className="portal">
      <aside className="portal-sidebar">
        <div className="portal-brand">
          <div className="portal-logo">J&J</div>
          <div><strong>J&J Student</strong><span>Portal</span></div>
        </div>
        <nav>
          <NavLink to="/" end>Dashboard</NavLink>
          <NavLink to="/courses">My Courses</NavLink>
          <NavLink to="/profile">Profile</NavLink>
          <a href="https://www.jandjdrivingschool.org" target="_blank" rel="noreferrer">Main Site</a>
        </nav>
        <div className="portal-user">
          <div className="avatar">{(user?.name||'S')[0].toUpperCase()}</div>
          <div><strong>{user?.name || 'Student'}</strong><small>{user?.email || 'student@jandj.com'}</small></div>
          <button onClick={()=>{localStorage.removeItem('student_token'); window.location='/login'}} title="Logout"><span className="material-icons">logout</span></button>
        </div>
      </aside>
      <main className="portal-main">{children}</main>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout><Register /></Layout>} />
      <Route path="/dashboard" element={<Layout><Dashboard /></Layout>} />
      <Route path="/courses" element={<Layout><Courses /></Layout>} />
      <Route path="/profile" element={<Layout><Profile /></Layout>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
