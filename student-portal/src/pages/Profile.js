import { motion } from 'framer-motion';
import { PageFade } from '../components/ui';

const STEPS = [
  { key: 'registered', label: 'Registered', desc: 'Account created in the portal' },
  { key: 'submitted', label: 'Submitted', desc: 'Application sent for review' },
  { key: 'approved', label: 'Approved', desc: 'Cleared to book lessons' },
  { key: 'training', label: 'In training', desc: 'Attending scheduled lessons' },
];

function stepIndex(status) {
  if (status === 'approved') return 3;
  if (status === 'submitted') return 2;
  if (status === 'rejected') return 1;
  return 1;
}

export default function Profile(){
  const user=JSON.parse(localStorage.getItem('student_user')||'null');
  const app=user?.application||null;
  const activeStep = app ? stepIndex(app.status) : 0;

  return (
    <div>
      {/* ── Hero identity ── */}
      <motion.div
        className="dash-hero"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
      >
        <span className="dash-orb dash-orb-a" aria-hidden="true" />
        <span className="dash-orb dash-orb-b" aria-hidden="true" />
        <motion.div
          className="dash-hero-avatar dash-hero-avatar-lg"
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.15, type: 'spring', stiffness: 260 }}
        >
          {user?.photo
            ? <img src={user.photo} alt="" />
            : (user?.name||'S')[0].toUpperCase()}
        </motion.div>
        <div className="dash-hero-text">
          <p className="dash-eyebrow">Student profile</p>
          <h1>{user?.name || 'Student'}</h1>
          <p>{user?.email || 'student@jandj.com'}{app?.application_number ? <> • <code>{app.application_number}</code></> : null}</p>
        </div>
        <div className="dash-hero-side">
          <span className="dash-status" style={{
            background: app?.status === 'approved' ? '#e8f5ee' : '#fff2e8',
            color: app?.status === 'approved' ? '#0f5132' : '#964905',
            border: `1px solid ${app?.status === 'approved' ? '#c6e9d6' : '#ffd7b8'}`,
          }}>
            {app ? (app.status === 'approved' ? 'Approved' : app.status) : 'No application'}
          </span>
        </div>
      </motion.div>

      {/* ── Details + journey ── */}
      <div className="grid2">
        <PageFade delay={0.2}>
          <div className="card">
            <h2>Personal details</h2>
            <div className="info-grid">
              <div><span>Full name</span><strong>{user?.name || '—'}</strong></div>
              <div><span>Email</span><strong style={{wordBreak:'break-all'}}>{user?.email || '—'}</strong></div>
              <div><span>Phone</span><strong>{app?.phone || '—'}</strong></div>
              <div><span>Training</span><strong>{app?.training_type || '—'}</strong></div>
              <div><span>Duration</span><strong>{app?.training_duration || '—'}</strong></div>
              <div><span>Application #</span><strong style={{fontFamily:'monospace'}}>{app?.application_number || '—'}</strong></div>
            </div>
          </div>
        </PageFade>
        <PageFade delay={0.26}>
          <div className="card">
            <h2>Enrollment journey</h2>
            <div className="timeline">
              {STEPS.map((s, i) => {
                const done = i <= activeStep;
                const current = i === activeStep;
                return (
                  <motion.div
                    key={s.key}
                    className={`timeline-step${done ? ' done' : ''}${current ? ' current' : ''}`}
                    initial={{ opacity: 0, x: 14 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 + i * 0.08 }}
                  >
                    <span className="timeline-dot">{done ? '✓' : i + 1}</span>
                    <div><strong>{s.label}</strong><span>{s.desc}</span></div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </PageFade>
      </div>

      <PageFade delay={0.32}>
        <div className="card">
          <h2>Account</h2>
          <p style={{ fontSize: 13, color: '#6b7280', margin: 0 }}>
            You are logged in with the username and password created during registration.
            Only approved applications can login — pending or rejected applications will show an error at login.
          </p>
        </div>
      </PageFade>
    </div>
  );
}
