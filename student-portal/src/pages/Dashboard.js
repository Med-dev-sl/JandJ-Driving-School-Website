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
  const [pay, setPay] = useState(null);   // portal/payment payload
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
    fetch(`${API}/api/cms/portal/payment/`, { headers: auth })
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (d?.ok) setPay(d); })
      .catch(() => {});
  }, []);

  const total = lessons.length;

  const printReceipt = async (id) => {
    const token = localStorage.getItem('student_token');
    try {
      const r = await fetch(`${API}/api/cms/portal/receipt/${id}/`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!r.ok) throw new Error('Receipt not available yet.');
      const html = await r.text();
      const blob = new Blob([html], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const w = window.open(url, '_blank');
      if (!w) throw new Error('Please allow pop-ups for this site to print receipts.');
      setTimeout(() => { try { w.print(); } catch { /* user closes */ } }, 500);
      setTimeout(() => URL.revokeObjectURL(url), 120000);
    } catch (e) {
      alert(e.message || 'Could not open the receipt. Please try again.');
    }
  };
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

      {/* ── My Payments ── */}
      {pay && pay.application && (
        <motion.div className="card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          style={{ display: 'flex', gap: 14, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <div style={{ width: 52, height: 52, flexShrink: 0, display: 'grid', placeItems: 'center', border: '1.5px solid #f99652', background: pay.status === 'paid_full' ? '#e8f5ee' : '#fff7ed', color: pay.status === 'paid_full' ? '#0f5132' : '#964905' }}>
            <span className="material-icons" style={{ fontSize: 26 }}>payments</span>
          </div>
          <div style={{ flex: 1, minWidth: 260 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <h2 style={{ margin: '0 0 2px' }}>My Payments</h2>
              {pay.status === 'paid_full' && <span style={{ fontSize: 11, fontWeight: 800, padding: '3px 8px', background: '#e8f5ee', color: '#0f5132', border: '1px solid #c6e9d6' }}>PAID IN FULL</span>}
              {pay.status === 'partial' && <span style={{ fontSize: 11, fontWeight: 800, padding: '3px 8px', background: '#fff2e8', color: '#964905', border: '1px solid #ffd7b8' }}>BALANCE DUE</span>}
              {pay.status === 'none' && <span style={{ fontSize: 11, fontWeight: 800, padding: '3px 8px', background: '#f2f3f5', color: '#475467', border: '1px solid #e6e8ec' }}>NO PAYMENT YET</span>}
            </div>
            <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', margin: '8px 0 4px' }}>
              <div><div style={{ fontSize: 11, color: '#6b7280' }}>Course cost</div><strong style={{ fontSize: 17 }}>SLe {Math.round(parseFloat(pay.cost) || 0).toLocaleString()}</strong></div>
              <div><div style={{ fontSize: 11, color: '#6b7280' }}>Paid</div><strong style={{ fontSize: 17, color: '#0f5132' }}>SLe {Math.round(parseFloat(pay.paid) || 0).toLocaleString()}</strong></div>
              <div><div style={{ fontSize: 11, color: '#6b7280' }}>Balance</div><strong style={{ fontSize: 17, color: (parseFloat(pay.balance) || 0) > 0 ? '#b42318' : '#0f5132' }}>SLe {Math.round(parseFloat(pay.balance) || 0).toLocaleString()}</strong></div>
            </div>
            {parseFloat(pay.pending_verification) > 0 && (
              <p className="muted" style={{ margin: '0 0 6px', fontSize: 12 }}>SLe {Math.round(parseFloat(pay.pending_verification)).toLocaleString()} awaiting verification by the school.</p>
            )}
            {pay.payments && pay.payments.length > 0 && (
              <div style={{ display: 'grid', gap: 6, marginTop: 4 }}>
                {pay.payments.slice(0, 3).map(p => (
                  <div key={p.id} style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', padding: '7px 10px', border: '1.5px solid #f2f3f5', background: '#fcfcfd', fontSize: 12 }}>
                    <span className="material-icons" style={{ fontSize: 18, color: '#964905' }}>{p.method_logo ? 'phone_iphone' : 'receipt_long'}</span>
                    <strong>{p.method || 'Payment'}</strong>
                    <span style={{ color: '#6b7280' }}>{p.created_display}</span>
                    <span style={{ marginLeft: 'auto', fontWeight: 800 }}>SLe {parseFloat(p.amount).toLocaleString()}</span>
                    <span style={{ fontSize: 10, fontWeight: 800, padding: '2px 7px', background: p.status === 'verified' ? '#e8f5ee' : p.status === 'rejected' ? '#fef3f2' : '#fff2e8', color: p.status === 'verified' ? '#0f5132' : p.status === 'rejected' ? '#b42318' : '#964905', border: `1px solid ${p.status === 'verified' ? '#c6e9d6' : p.status === 'rejected' ? '#fecdc9' : '#ffd7b8'}` }}>
                      {(p.status_label || p.status).toUpperCase()}
                    </span>
                  </div>
                ))}
              </div>
            )}
            {pay.reminder_notice && (
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', margin: '6px 0', padding: '8px 10px', border: '1.5px solid #ffd7b8', background: '#fff7ed', fontSize: 12, color: '#964905' }}>
                <span className="material-icons" style={{ fontSize: 16 }}>notifications_active</span>
                {pay.reminder_notice}
              </div>
            )}
            {pay.receipts && pay.receipts.length > 0 && (
              <div style={{ marginTop: 10 }}>
                <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '.08em', textTransform: 'uppercase', color: '#964905', marginBottom: 6 }}>Official receipts</div>
                <div style={{ display: 'grid', gap: 6 }}>
                  {pay.receipts.map(r => (
                    <div key={r.id} style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', padding: '7px 10px', border: '1.5px solid #f99652', background: '#fffdf9', fontSize: 12 }}>
                      <span className="material-icons" style={{ fontSize: 18, color: '#964905' }}>receipt_long</span>
                      <strong style={{ fontFamily: 'Georgia, serif' }}>{r.receipt_number}</strong>
                      <span style={{ color: '#6b7280' }}>{r.issued_display}{r.method ? ` • ${r.method}` : ''}</span>
                      <span style={{ marginLeft: 'auto', fontWeight: 800, color: r.status === 'full' ? '#0f5132' : '#964905' }}>
                        SLe {parseFloat(r.amount).toLocaleString()}
                        {r.status !== 'full' && <span style={{ fontWeight: 600, color: '#6b7280' }}> • bal SLe {parseFloat(r.balance_after).toLocaleString()}</span>}
                      </span>
                      <button onClick={() => printReceipt(r.id)}
                        style={{ fontSize: 11, fontWeight: 800, padding: '4px 10px', background: '#0f1115', color: '#fff', border: '1.5px solid #0f1115', cursor: 'pointer', display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                        <span className="material-icons" style={{ fontSize: 14 }}>print</span> Print
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {pay.status === 'none' && (
              <p className="muted" style={{ margin: '4px 0 0', fontSize: 12 }}>No payment recorded yet — pay at our office or by mobile money, then ask the admin to record it.</p>
            )}
          </div>
        </motion.div>
      )}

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
