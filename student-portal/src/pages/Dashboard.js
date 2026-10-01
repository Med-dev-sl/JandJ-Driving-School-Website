import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { StatCard, CHART_COLORS, ORANGE } from '../components/ui';

const API = process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000';
const APP_STATUS = {
  approved: { bg: '#e8f5ee', fg: '#0f5132', border: '#c6e9d6', label: 'Approved' },
  submitted: { bg: '#fff2e8', fg: '#964905', border: '#ffd7b8', label: 'Under review' },
  draft: { bg: '#f2f3f5', fg: '#475467', border: '#e6e8ec', label: 'Draft' },
  rejected: { bg: '#fef3f2', fg: '#b42318', border: '#fecdc9', label: 'Rejected' },
};

function dayKey(d) { return d.toISOString().slice(0, 10); }

export default function Dashboard(){
  const [courses, setCourses] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [lessonsLoading, setLessonsLoading] = useState(true);
  const [cert, setCert] = useState(null); // portal/certificate payload
  const user = JSON.parse(localStorage.getItem('student_user') || 'null');
  const application = user?.application || null;
  const appStyle = APP_STATUS[application?.status] || APP_STATUS.submitted;

  useEffect(() => {
    fetch(`${API}/api/cms/programs/`).then(r => r.json()).then(d => setCourses(d.programs || [])).catch(() => {});
    const token = localStorage.getItem('student_token');
    const auth = token ? { Authorization: `Bearer ${token}` } : {};
    fetch(`${API}/api/cms/portal/schedules/`, { headers: auth })
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!r.ok || !d.ok) throw new Error();
        return d;
      })
      .then((d) => setLessons(d.items || []))
      .catch(() => setLessons([]))
      .finally(() => setLessonsLoading(false));
    fetch(`${API}/api/cms/portal/certificate/`, { headers: auth })
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (d?.ok) setCert(d); })
      .catch(() => {});
  }, []);

  const total = lessons.length;
  const upcoming = useMemo(() => lessons.filter(s => s.is_upcoming), [lessons]);
  const completed = useMemo(() => lessons.filter(s => s.status === 'completed').length, [lessons]);
  const progress = total ? Math.round((completed / total) * 100) : 0;
  const nextLesson = upcoming.slice().sort((a, b) => (a.date + a.start_time).localeCompare(b.date + b.start_time))[0];

  const statusData = useMemo(() => {
    const m = {};
    lessons.forEach(s => { m[s.status_label || s.status] = (m[s.status_label || s.status] || 0) + 1; });
    return Object.entries(m).map(([name, value]) => ({ name, value }));
  }, [lessons]);

  const weekData = useMemo(() => {
    const days = [];
    const today = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      const key = dayKey(d);
      days.push({
        name: d.toLocaleDateString('en-GB', { weekday: 'short' }),
        date: key,
        value: lessons.filter(s => s.date === key).length,
      });
    }
    return days;
  }, [lessons]);

  return (
    <div className="dash">
      {/* ── Hero ── */}
      <motion.div
        className="dash-hero"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
      >
        <span className="dash-orb dash-orb-a" aria-hidden="true" />
        <span className="dash-orb dash-orb-b" aria-hidden="true" />
        <div className="dash-hero-avatar">
          {user?.photo
            ? <img src={user.photo} alt="" />
            : (user?.name || 'S')[0].toUpperCase()}
        </div>
        <div className="dash-hero-text">
          <p className="dash-eyebrow">Student dashboard</p>
          <h1>Welcome back, {user?.name?.split(',')[0] || user?.name || 'Student'}!</h1>
          <p>
            {application
              ? <>{application.training_type || 'Driving program'}{application.application_number ? <> • <code>{application.application_number}</code></> : null}</>
              : 'Your driving journey starts here.'}
          </p>
        </div>
        <div className="dash-hero-side">
          <span className="dash-status" style={{ background: appStyle.bg, color: appStyle.fg, border: `1px solid ${appStyle.border}` }}>
            {application ? appStyle.label : 'No application'}
          </span>
          {nextLesson && (
            <div className="dash-next">
              <span>Next lesson</span>
              <strong>{nextLesson.date} • {(nextLesson.start_time || '').slice(0, 5)}</strong>
            </div>
          )}
        </div>
      </motion.div>

      {/* ── Stats ── */}
      <div className="stat-grid">
        <StatCard icon="event_upcoming" label="Upcoming" value={upcoming.length} hint="lessons booked" accent={ORANGE} delay={0.05} />
        <StatCard icon="check_circle" label="Completed" value={completed} hint={`of ${total} assigned`} accent="#0f5132" delay={0.1} />
        <StatCard icon="assignment" label="Assigned" value={total} hint="total lessons" accent="#7c3aed" delay={0.15} />
        <StatCard icon="trending_up" label="Progress" value={progress} suffix="%" hint="lessons completed" accent="#964905" delay={0.2}>
          <div className="progress-track"><motion.div className="progress-bar" initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ duration: 0.9, delay: 0.3, ease: [0.2, 0.8, 0.2, 1] }} /></div>
        </StatCard>
      </div>

      {/* ── My Certificate ── */}
      <motion.div className="card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}
        style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ width: 52, height: 52, flexShrink: 0, display: 'grid', placeItems: 'center', border: '1.5px solid #f99652', background: cert?.can_print ? '#e8f5ee' : '#fff7ed', color: cert?.can_print ? '#0f5132' : '#964905' }}>
          <span className="material-icons" style={{ fontSize: 26 }}>workspace_premium</span>
        </div>
        <div style={{ flex: 1, minWidth: 200 }}>
          <h2 style={{ margin: '0 0 2px' }}>My Certificate</h2>
          {!cert && <p className="muted" style={{ margin: 0 }}>Checking your certificate status…</p>}
          {cert && !cert.finished && (
            <p className="muted" style={{ margin: 0 }}>
              In progress — your certificate unlocks when your {cert.course?.name || 'course'} finishes
              {cert.course?.weeks ? ` (${cert.course.weeks} weeks)` : ''}. Lessons: {cert.course?.done_lessons || 0}/{cert.course?.total_lessons || 0}.
            </p>
          )}
          {cert && cert.finished && !cert.can_print && (
            <p className="muted" style={{ margin: 0 }}>
              Generated (No. {cert.certificate?.certificate_number}) — awaiting release by the school. You can preview it, print comes after publish.
            </p>
          )}
          {cert && cert.can_print && (
            <p style={{ margin: 0, color: '#0f5132', fontWeight: 700, fontSize: 13 }}>
              Ready! Certificate {cert.certificate?.certificate_number} is published — print or download it now.
            </p>
          )}
        </div>
        <Link to="/certificate" className={`btn ${cert?.can_print ? 'primary' : ''}`}
          style={{ border: cert?.can_print ? undefined : '1.5px solid #f99652', opacity: cert ? 1 : 0.55 }}>
          {cert?.can_print ? 'View & print →' : 'Open certificate →'}
        </Link>
      </motion.div>

      {/* ── Charts ── */}
      <div className="grid2">
        <motion.div className="card chart-card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.22 }}>
          <h2>Lessons by status</h2>
          {statusData.length ? (
            <div className="chart-wrap">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={52} outerRadius={78} paddingAngle={3} stroke="#fff" strokeWidth={2}>
                    {statusData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 0, border: '1.5px solid #f99652', fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="muted">No lesson data yet — charts appear once the admin assigns lessons.</p>}
          {!!statusData.length && (
            <div className="legend">
              {statusData.map((s, i) => (
                <span key={s.name}><i style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />{s.name} <b>{s.value}</b></span>
              ))}
            </div>
          )}
        </motion.div>

        <motion.div className="card chart-card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.28 }}>
          <h2>Next 7 days</h2>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekData} margin={{ left: -18, right: 8, top: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f2f3f5" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 0, border: '1.5px solid #f99652', fontSize: 12 }} />
                <Bar dataKey="value" fill={ORANGE} radius={[0, 0, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      {/* ── Upcoming list ── */}
      <motion.div className="card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.32 }}>
        <h2>Upcoming Lessons <Link to="/schedules" style={{ fontSize: 12, color: ORANGE, fontWeight: 700, marginLeft: 8 }}>View all →</Link></h2>
        {lessonsLoading
          ? <p className="muted">Loading your lessons…</p>
          : upcoming.slice(0, 3).length ? upcoming.slice(0, 3).map((s, i) => (
            <motion.div
              key={s.id}
              className="lesson-row"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.34 + i * 0.06 }}
              whileHover={{ x: 4 }}
            >
              <div className="lesson-date">{s.date}<span>{(s.start_time || '').slice(0, 5)} → {(s.end_time || '').slice(0, 5)}</span></div>
              <div className="lesson-main"><strong>{s.title}</strong><span>{s.instructor ? `Instructor: ${s.instructor} • ` : ''}{s.location || s.period_label || s.period}</span></div>
              <span className="lesson-status">{s.status_label || s.status}</span>
            </motion.div>
          )) : <p className="muted">No upcoming lessons assigned yet — your admin-assigned lessons will appear here.</p>}
      </motion.div>

      {/* ── Programs ── */}
      <motion.div className="card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.36 }}>
        <h2>Available Programs</h2>
        {courses.slice(0, 4).map((c, i) => (
          <motion.div
            key={c.id}
            className="lesson-row"
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.38 + i * 0.05 }}
            whileHover={{ x: 4 }}
          >
            <div className="lesson-thumb">{c.image ? <img src={c.image} alt="" /> : <span className="material-icons">directions_car</span>}</div>
            <div className="lesson-main"><strong>{c.title}</strong><span>{c.duration} • SLe {c.price}</span></div>
          </motion.div>
        ))}
        {!courses.length && <p className="muted">Programs are loading…</p>}
      </motion.div>

      <div className="card">
        <h2>Quick Links</h2>
        <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.8, fontSize: 13 }}>
          <li><Link to="/schedules" style={{ color: ORANGE, fontWeight: 700 }}>My Schedules</Link> — see all assigned lessons</li>
          <li><a href="https://www.jandjdrivingschool.org/contact">Contact support</a></li>
          <li><a href="https://www.jandjdrivingschool.org/gallery">Gallery</a></li>
        </ul>
      </div>
    </div>
  );
}
