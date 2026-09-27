import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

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

  const upcomingCount = items.filter((s) => s.is_upcoming).length;

  return (
    <div>
      <h1 style={{ fontFamily: 'Fraunces,serif', margin: '0 0 6px' }}>My Schedules</h1>
      <p style={{ color: '#6b7280', margin: '0 0 16px', fontSize: 13 }}>
        Lessons assigned to you by the admin — {upcomingCount} upcoming.
      </p>

      <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
        {['upcoming', 'past', 'all'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={filter === f ? 'btn primary' : 'btn'}
            style={{ borderRadius: 0, textTransform: 'capitalize' }}
          >
            {f}
          </button>
        ))}
        <span style={{ marginLeft: 'auto', fontSize: 11, color: '#9aa1b1', alignSelf: 'center' }}>
          {items.length} total assigned
        </span>
      </div>

      {loading && <div className="card"><p style={{ color: '#6b7280' }}>Loading your schedules…</p></div>}
      {!loading && error && (
        <div className="card" style={{ borderColor: '#fecdc9' }}>
          <p style={{ color: '#b42318', fontSize: 13 }}>{error}</p>
          <p style={{ fontSize: 12, color: '#6b7280' }}>
            Please <Link to="/login" style={{ color: '#f99652', fontWeight: 700 }}>login here</Link> again with your registration username and password.
          </p>
        </div>
      )}

      {!loading && !error && groups.length === 0 && (
        <div className="card">
          <h2>No schedules yet</h2>
          <p style={{ color: '#6b7280', fontSize: 13 }}>
            {filter === 'upcoming'
              ? 'You have no upcoming lessons. The admin will assign your driving lessons here once scheduled.'
              : 'Nothing in this view yet.'}
          </p>
        </div>
      )}

      {!loading && !error && groups.map(([date, lessons]) => (
        <div key={date} className="card">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {new Date(date + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
            <span style={{ fontSize: 11, background: '#f2f3f5', border: '1px solid #e6e8ec', padding: '2px 8px', color: '#6b7280' }}>
              {lessons.length} slot{lessons.length > 1 ? 's' : ''}
            </span>
          </h2>
          <div style={{ display: 'grid', gap: 10 }}>
            {lessons.slice().sort((a, b) => a.start_time.localeCompare(b.start_time)).map((s) => {
              const st = STATUS_COLORS[s.status] || STATUS_COLORS.scheduled;
              return (
                <div
                  key={s.id}
                  style={{
                    display: 'flex', gap: 12, alignItems: 'center', padding: '10px 12px',
                    borderLeft: `4px solid ${s.color || '#f99652'}`,
                    background: '#fcfcfd', border: '1px solid #e6e8ec', borderLeftColor: s.color || '#f99652',
                  }}
                >
                  <div style={{ fontWeight: 800, fontSize: 13, minWidth: 120 }}>
                    {shortTime(s.start_time)} <span style={{ color: '#9aa1b1', fontWeight: 400 }}>→</span> {shortTime(s.end_time)}
                    <div style={{ fontSize: 11, color: '#6b7280', fontWeight: 400 }}>{s.duration_minutes} min • {s.period_label || s.period}</div>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: 13 }}>{s.title}</div>
                    <div style={{ fontSize: 11, color: '#6b7280' }}>
                      {[s.instructor && `Instructor: ${s.instructor}`, s.course, s.location].filter(Boolean).join(' • ') || '—'}
                      {s.vehicle ? ` • Vehicle: ${s.vehicle}` : ''}
                    </div>
                    {s.description ? <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>{s.description}</div> : null}
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 800, background: st.bg, color: st.fg, border: `1px solid ${st.border}`, padding: '3px 8px', whiteSpace: 'nowrap' }}>
                    {s.status_label || s.status}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
