import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { StatCard, PageFade, CHART_COLORS, ORANGE } from '../components/ui';

const API = process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000';

const STATUS_COLORS = {
  scheduled: { bg: '#fff2e8', fg: '#964905', border: '#ffd7b8' },
  in_progress: { bg: '#f5f3ff', fg: '#5b21b6', border: '#ddd6fe' },
  rescheduled: { bg: '#fffbeb', fg: '#92400e', border: '#fde68a' },
  completed: { bg: '#e8f5ee', fg: '#0f5132', border: '#c6e9d6' },
  cancelled: { bg: '#fef3f2', fg: '#b42318', border: '#fecdc9' },
  no_show: { bg: '#f2f3f5', fg: '#475467', border: '#e6e8ec' },
};

function shortTime(t) {
  if (!t) return '—';
  const [h, m] = t.split(':');
  const hi = parseInt(h, 10);
  const suffix = hi >= 12 ? 'PM' : 'AM';
  const h12 = hi % 12 === 0 ? 12 : hi % 12;
  return `${h12}:${m} ${suffix}`;
}

export default function Schedules() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('upcoming'); // upcoming | past | all

  useEffect(() => {
    const token = localStorage.getItem('student_token');
    fetch(`${API}/api/cms/portal/schedules/`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!r.ok || !d.ok) throw new Error(d.error || `Request failed (${r.status})`);
        return d;
      })
      .then((d) => setItems(d.items || []))
      .catch((e) => setError(e.message || 'Could not load schedules.'))
      .finally(() => setLoading(false));
  }, []);

  const upcoming = useMemo(() => items.filter((s) => s.is_upcoming), [items]);
  const completed = useMemo(() => items.filter((s) => s.status === 'completed').length, [items]);
  const hours = useMemo(() => Math.round(items.reduce((s, x) => s + (Number(x.duration_minutes) || 0), 0) / 60), [items]);
  const nextLesson = useMemo(
    () => upcoming.slice().sort((a, b) => (a.date + a.start_time).localeCompare(b.date + b.start_time))[0],
    [upcoming]
  );

  const statusData = useMemo(() => {
    const m = {};
    items.forEach((s) => { m[s.status_label || s.status] = (m[s.status_label || s.status] || 0) + 1; });
    return Object.entries(m).map(([name, value]) => ({ name, value }));
  }, [items]);

  const periodData = useMemo(() => {
    const m = {};
    items.forEach((s) => { m[s.period_label || s.period] = (m[s.period_label || s.period] || 0) + 1; });
    return Object.entries(m).map(([name, value]) => ({ name, value }));
  }, [items]);

  const groups = useMemo(() => {
    const list = items.filter((s) => {
      if (filter === 'upcoming') return s.is_upcoming;
      if (filter === 'past') return !s.is_upcoming;
      return true;
    });
    const m = {};
    list.forEach((s) => { (m[s.date] = m[s.date] || []).push(s); });
    return Object.entries(m).sort(([a], [b]) => (filter === 'past' ? b.localeCompare(a) : a.localeCompare(b)));
  }, [items, filter]);

  return (
    <div>
      {/* ── Hero ── */}
      <motion.div
        className="dash-hero dash-hero-slim"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
      >
        <span className="dash-orb dash-orb-a" aria-hidden="true" />
        <div className="dash-hero-text">
          <p className="dash-eyebrow">My schedules</p>
          <h1>Your driving lessons</h1>
          <p>{items.length} assigned • {upcoming.length} upcoming{nextLesson ? <> • next {nextLesson.date} at {(nextLesson.start_time || '').slice(0, 5)}</> : ''}</p>
        </div>
      </motion.div>

      {/* ── Stats ── */}
      <div className="stat-grid">
        <StatCard icon="event_upcoming" label="Upcoming" value={upcoming.length} hint="lessons booked" accent={ORANGE} delay={0.05} />
        <StatCard icon="check_circle" label="Completed" value={completed} hint="lessons done" accent="#0f5132" delay={0.1} />
        <StatCard icon="assignment" label="Assigned" value={items.length} hint="total lessons" accent="#7c3aed" delay={0.15} />
        <StatCard icon="schedule" label="Hours" value={hours} hint="training time booked" accent="#964905" delay={0.2} />
      </div>

      {/* ── Charts ── */}
      {!loading && !error && items.length > 0 && (
        <div className="grid2">
          <PageFade delay={0.22}>
            <div className="card chart-card">
              <h2>Lessons by status</h2>
              <div className="chart-wrap chart-wrap-sm">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={72} paddingAngle={3} stroke="#fff" strokeWidth={2}>
                      {statusData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 0, border: '1.5px solid #f99652', fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="legend">
                {statusData.map((s, i) => (
                  <span key={s.name}><i style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />{s.name} <b>{s.value}</b></span>
                ))}
              </div>
            </div>
          </PageFade>
          <PageFade delay={0.28}>
            <div className="card chart-card">
              <h2>Lessons by period</h2>
              <div className="chart-wrap chart-wrap-sm">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={periodData} margin={{ left: -18, right: 8, top: 8, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f2f3f5" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: 0, border: '1.5px solid #f99652', fontSize: 12 }} />
                    <Bar dataKey="value" fill="#0f5132" radius={[0, 0, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </PageFade>
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
        {['upcoming', 'past', 'all'].map((f, i) => (
          <motion.button
            key={f}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 + i * 0.05 }}
            onClick={() => setFilter(f)}
            className={filter === f ? 'btn primary' : 'btn'}
            style={{ borderRadius: 0, textTransform: 'capitalize' }}
          >
            {f}
          </motion.button>
        ))}
        <span style={{ marginLeft: 'auto', fontSize: 11, color: '#9aa1b1', alignSelf: 'center' }}>
          {items.length} total assigned
        </span>
      </div>

      {loading && <div className="card shimmer-card"><div className="shimmer-line" /><div className="shimmer-line short" /><p style={{ color: '#6b7280' }}>Loading your schedules…</p></div>}
      {!loading && error && (
        <PageFade>
          <div className="card" style={{ borderColor: '#fecdc9' }}>
            <p style={{ color: '#b42318', fontSize: 13 }}>{error}</p>
            <p style={{ fontSize: 12, color: '#6b7280' }}>
              Please <Link to="/login" style={{ color: '#f99652', fontWeight: 700 }}>login here</Link> again with your registration username and password.
            </p>
          </div>
        </PageFade>
      )}

      {!loading && !error && groups.length === 0 && (
        <PageFade>
          <div className="card">
            <h2>No schedules yet</h2>
            <p style={{ color: '#6b7280', fontSize: 13 }}>
              {filter === 'upcoming'
                ? 'You have no upcoming lessons. The admin will assign your driving lessons here once scheduled.'
                : 'Nothing in this view yet.'}
            </p>
          </div>
        </PageFade>
      )}

      {!loading && !error && groups.map(([date, lessons], gi) => (
        <motion.div
          key={date}
          className="card"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.32 + gi * 0.06 }}
        >
          <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {new Date(date + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
            <span style={{ fontSize: 11, background: '#f2f3f5', border: '1px solid #e6e8ec', padding: '2px 8px', color: '#6b7280' }}>
              {lessons.length} slot{lessons.length > 1 ? 's' : ''}
            </span>
          </h2>
          <div style={{ display: 'grid', gap: 10 }}>
            {lessons.slice().sort((a, b) => a.start_time.localeCompare(b.start_time)).map((s, i) => {
              const st = STATUS_COLORS[s.status] || STATUS_COLORS.scheduled;
              return (
                <motion.div
                  key={s.id}
                  className="slot-row"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.36 + gi * 0.06 + i * 0.04 }}
                  whileHover={{ x: 4 }}
                  style={{ borderLeftColor: s.color || '#f99652' }}
                >
                  <div className="slot-time">
                    {shortTime(s.start_time)} <span>→</span> {shortTime(s.end_time)}
                    <div>{s.duration_minutes} min • {s.period_label || s.period}</div>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: 13 }}>{s.title}</div>
                    <div style={{ fontSize: 11, color: '#6b7280' }}>
                      {[s.instructor && `Instructor: ${s.instructor}`, s.course, s.location].filter(Boolean).join(' • ') || '—'}
                      {s.vehicle ? ` • Vehicle: ${s.vehicle}` : ''}
                    </div>
                    {s.description ? <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>{s.description}</div> : null}
                  </div>
                  <span className="slot-status" style={{ background: st.bg, color: st.fg, border: `1px solid ${st.border}` }}>
                    {s.status_label || s.status}
                  </span>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      ))}
    </div>
  );
}
