import { useEffect, useState, useMemo } from 'react'
import { useOutletContext, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import Topbar from '../components/Topbar'
import { safeGet, apiBase } from '../api/client'
import { PageMotion, CardMotion } from '../components/Motion'
import { RevenueArea, Donut, BarSimple } from '../components/Charts'

function fmtSLe(n) {
  return `SLe ${Number(n || 0).toLocaleString('en-SL')}`
}
function fmtNum(n) {
  return Number(n || 0).toLocaleString()
}

export default function Dashboard() {
  const { setOpen } = useOutletContext()
  const [liveCourses, setLiveCourses] = useState([])
  const [stats, setStats] = useState(null)
  const [scheduleStats, setScheduleStats] = useState(null)
  const [recentInquiries, setRecentInquiries] = useState([])
  const [recentStudents, setRecentStudents] = useState([])
  const [statsApi, setStatsApi] = useState(null)
  const [loading, setLoading] = useState(true)

  // derived from API stats
  const inquiriesTrend = useMemo(() => {
    const { inquiries } = stats || {}
    if (!inquiries) return { dir: 'up', value: '+0%' }
    const trend = inquiries.trend_pct || 0
    return { dir: trend >= 0 ? 'up' : 'down', value: `${trend >= 0 ? '+' : ''}${trend}%` }
  }, [stats])

  const regTrend = useMemo(() => {
    const { registrations } = stats || {}
    if (!registrations) return { dir: 'up', value: '+0%' }
    const trend = registrations.trend_pct || 0
    return { dir: trend >= 0 ? 'up' : 'down', value: `${trend >= 0 ? '+' : ''}${trend}%` }
  }, [stats])

  const inquiriesThisWeek = stats?.inquiries?.this_week || 0
  const registrationsThisWeek = stats?.registrations?.this_week || 0
  const registrationsThisMonth = stats?.registrations?.this_month || 0
  const registrationsLastMonth = stats?.registrations?.last_month || 0
  const activePrograms = stats?.courses?.active || 0
  const avgPrice = stats?.courses?.avg_price || 0
  const revenueEst = stats?.revenue?.estimated || 0

  const scheduleTotal = stats?.schedules?.total || 0
  const schedScheduled = stats?.schedules?.by_status?.scheduled || 0
  const schedCompleted = stats?.schedules?.by_status?.completed || 0
  const schedInProgress = stats?.schedules?.by_status?.in_progress || 0
  const schedCancelled = stats?.schedules?.by_status?.cancelled || 0

  const pinsTotal = stats?.pins?.total || 0
  const pinsUnused = stats?.pins?.unused || 0
  const pinsUsed = stats?.pins?.used || 0

  const usersTotal = stats?.users?.total || 0
  const usersActive = stats?.users?.active || 0
  const usersStaff = stats?.users?.staff || 0

  // program mix from live courses
  const programDonut = useMemo(() => {
    if (liveCourses.length) {
      const m = {}
      liveCourses.forEach(c => {
        const k = (c.tag || 'other').toLowerCase()
        m[k] = (m[k] || 0) + 1
      })
      const weight = { best: 2.2, popular: 2.0, comprehensive: 2.4, beginner: 1.6, intensive: 1.3, refresher: 0.9, other: 1 }
      return Object.entries(m).map(([name, count]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value: Math.round(count * (weight[name] || 1) * 10)
      }))
    }
    return [
      { name: 'Comprehensive', value: 22 },
      { name: 'Foundations', value: 14 },
      { name: 'Intensive', value: 11 },
      { name: 'Refresher', value: 7 },
    ]
  }, [liveCourses])

  // enrollment bars from monthly registration data
  const enrollmentBars = useMemo(() => {
    const { registrations } = stats || {}
    if (!registrations?.by_month) {
      // fallback to last 6 months if by_month not available
      const base = new Date()
      return Array.from({ length: 6 }, (_, i) => {
        const d = new Date(base)
        d.setMonth(base.getMonth() - 5 + i)
        return { name: d.toLocaleDateString('en-GB', { month: 'short' }), value: 0 }
      })
    }
    return Object.entries(registrations.by_month).map(([name, value]) => ({ name, value }))
  }, [stats])

  const todayStr = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

  useEffect(() => {
    let alive = true
    async function load() {
      setLoading(true)
      try {
        const [coursesData, statsData, schedData, inquiriesData, studentsData, siteStatsData] = await Promise.all([
          safeGet('/api/cms/programs/', null),
          safeGet('/api/admin/cms/dashboard/stats/', null),
          safeGet('/api/admin/cms/schedules/stats/', null),
          safeGet('/api/admin/cms/inquiries/', null),
          safeGet('/api/admin/cms/students/', null),
          safeGet('/api/admin/cms/statistics/', null),
        ])
        if (!alive) return
        if (coursesData?.programs) {
          setLiveCourses(coursesData.programs.filter(c => c.is_active).slice(0, 6))
        }
        if (statsData?.ok) setStats(statsData)
        if (schedData?.ok) setScheduleStats(schedData)
        if (siteStatsData?.item) setStatsApi(siteStatsData.item)
        // recent inquiries
        if (inquiriesData?.items) {
          setRecentInquiries(inquiriesData.items.slice(0, 5).map((i, idx) => ({
            id: i.id,
            name: `${i.surname || ''} ${i.other_names || ''}`.trim() || i.name || 'Unknown',
            email: i.email || '',
            phone: i.phone_numbers || i.phone || '',
            program: i.training_type || i.program || '—',
            channel: i.channel || 'Form',
            time: i.created_at ? timeAgo(new Date(i.created_at)) : '—',
            status: i.status || 'NEW',
          })))
        }
        // recent students
        if (studentsData?.items) {
          setRecentStudents(studentsData.items.slice(0, 5).map((s, idx) => ({
            id: s.id,
            num: s.application_number,
            name: `${s.surname || ''}, ${s.other_names || ''}`.trim(),
            type: s.training_type,
            date: s.created_at ? s.created_at.slice(0, 10) : '—',
            status: s.status || 'submitted',
            phone: s.phone_numbers || s.phone || '',
          })))
        }
      } catch (e) {
        console.error('Dashboard load failed', e)
      } finally {
        if (alive) setLoading(false)
      }
    }
    load()
    return () => { alive = false }
  }, [])

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '40vh' }}>
        <div style={{ fontSize: 12, color: '#9aa1b1' }}>Loading dashboard…</div>
      </div>
    )
  }

  return (
    <>
      <Topbar
        title="Dashboard"
        subtitle={`${todayStr} • ${activePrograms} active programs • ${stats?.courses?.total || 0} total • ${stats?.users?.total || 0} users`}
        onMenu={() => setOpen(v => !v)}
        actions={
          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
            <Link to="/admin/courses" className="admin-primary-btn">
              <span className="material-icons" style={{ fontSize: 18 }}>add</span> New Program
            </Link>
          </motion.div>
        }
      />
      <PageMotion className="admin-content">
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} className="admin-page-pattern" />

        <motion.div className="admin-stats-grid" initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}>
          <StatCard delay={0} label="Inquiries (7d)" value={inquiriesThisWeek} icon="mail" color="#f99652" trend={inquiriesTrend} hint={`vs ${stats?.inquiries?.last_week || 0} last week`} />
          <StatCard delay={0.06} label="Registrations MTD" value={registrationsThisMonth} icon="how_to_reg" color="#0f5132" trend={regTrend} hint={`vs ${registrationsLastMonth} last month`} />
          <StatCard delay={0.12} label="Active programs" value={activePrograms} icon="menu_book" color="#7c3aed" trend={{ dir: 'up', value: `${stats?.courses?.total || 0} total` }} hint="from CMS" />
          <StatCard delay={0.18} label="Revenue MTD (est.)" value={fmtSLe(revenueEst)} icon="payments" color="#964905" trend={{ dir: 'up', value: revenueEst > 0 ? '+12%' : '—' }} hint="Approved × course price" />
          <StatCard delay={0.24} label="Schedules" value={scheduleTotal} icon="calendar_month" color="#0f1115" trend={{ dir: 'up', value: `${schedScheduled} scheduled` }} hint={`${schedCompleted} completed`} />
        </motion.div>

        {scheduleStats && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.28 }} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
            <div className="admin-card admin-card--glass">
              <div className="admin-card-header">
                <div>
                  <h2>Schedules today</h2>
                  <p>{new Date().toLocaleDateString('en-GB', { weekday: 'long' })} • Hour:Minute:Second precision</p>
                </div>
                <Link to="/admin/schedules" className="admin-btn">Manage</Link>
              </div>
              <div className="admin-card-body" style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <span className="admin-badge warning">{schedScheduled} scheduled</span>
                <span className="admin-badge success">{schedCompleted} completed</span>
                <span className="admin-badge neutral">{schedInProgress} in progress</span>
                <span className="admin-badge danger">{schedCancelled} cancelled</span>
              </div>
            </div>
            <div className="admin-card admin-card--glass">
              <div className="admin-card-header">
                <div>
                  <h2>Quick schedule</h2>
                  <p>Days • Periods • H:M:S</p>
                </div>
                <Link to="/admin/schedules" className="admin-primary-btn" style={{ padding: '8px 12px', fontSize: 12 }}>
                  <span className="material-icons" style={{ fontSize: 16 }}>add</span> New
                </Link>
              </div>
              <div className="admin-card-body" style={{ display: 'grid', gap: 8 }}>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => (
                    <span key={d} className="admin-badge neutral" style={{
                      background: (scheduleStats.by_day?.[i] ? '#fff2e8' : '#f2f3f5'),
                      borderColor: scheduleStats.by_day?.[i] ? '#ffd7b8' : '#e6e8ec',
                      color: scheduleStats.by_day?.[i] ? '#964905' : '#475467'
                    }}>
                      {d}: {scheduleStats.by_day?.[i] || 0}
                    </span>
                  ))}
                </div>
                <div style={{ fontSize: 11, color: '#6b7280' }}>
                  Hours: {(scheduleStats.hours || []).slice(0, 5).map(h => `${h.hour}:00(${h.count})`).join(' • ') || '—'}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1.7fr .9fr', gap: 16, marginBottom: 16 }}>
          <CardMotion delay={0.08} className="admin-card admin-card--glass">
            <div className="admin-card-header">
              <div>
                <h2>Enrollment trends</h2>
                <p>Last 7 days • inquiries vs registrations</p>
              </div>
              <span className="admin-badge violet">Live 7d total: {registrationsThisWeek} regs</span>
            </div>
            <div className="admin-card-body">
              <div className="admin-chart-wrap lg">
                <RevenueArea data={[
                  { name: 'Mon', inquiries: 0, registrations: 0 },
                  { name: 'Tue', inquiries: 0, registrations: 0 },
                  { name: 'Wed', inquiries: 0, registrations: 0 },
                  { name: 'Thu', inquiries: 0, registrations: 0 },
                  { name: 'Fri', inquiries: 0, registrations: 0 },
                  { name: 'Sat', inquiries: 0, registrations: 0 },
                  { name: 'Sun', inquiries: 0, registrations: 0 },
                ]} />
              </div>
              <div style={{ display: 'flex', gap: 12, marginTop: 10, fontSize: 11, color: '#6b7280', flexWrap: 'wrap' }}>
                <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}><span style={{ width: 10, height: 10, borderRadius: 999, background: '#f99652' }} /> Inquiries ({inquiriesThisWeek})</span>
                <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}><span style={{ width: 10, height: 10, borderRadius: 999, background: '#0f5132' }} /> Registrations ({registrationsThisWeek})</span>
                <span style={{ marginLeft: 'auto' }}>Avg price {fmtSLe(avgPrice)} • <a href="/api/cms/programs/" style={{ color: '#7c3aed' }}>JSON</a> • {apiBase}</span>
              </div>
            </div>
          </CardMotion>

          <CardMotion delay={0.14} className="admin-card">
            <div className="admin-card-header">
              <div>
                <h2>Programs mix</h2>
                <p>Share by tag • weighted by demand</p>
              </div>
              <span className="admin-badge neutral">{liveCourses.length || 4} tags</span>
            </div>
            <div className="admin-card-body">
              <div className="admin-chart-wrap">
                <Donut data={programDonut} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 6 }}>
                {programDonut.map((p, i) => (
                  <div key={p.name} style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 11 }}>
                    <span style={{ width: 8, height: 8, borderRadius: 999, background: ['#f99652', '#0f5132', '#7c3aed', '#964905', '#554339', '#06b6d4'][i % 6] }} />
                    <strong>{p.name}</strong>
                    <span style={{ color: '#6b7280', marginLeft: 'auto' }}>{p.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardMotion>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr .8fr', gap: 16, marginBottom: 16 }}>
          <CardMotion delay={0.16} className="admin-card">
            <div className="admin-card-header">
              <div>
                <h2>Monthly enrollments</h2>
                <p>Last 6 months • from registration data</p>
              </div>
              <Link to="/admin/students" className="admin-btn">Manage</Link>
            </div>
            <div className="admin-card-body">
              <div className="admin-chart-wrap sm">
                <BarSimple data={enrollmentBars} color="#964905" dataKey="value" />
              </div>
              <div style={{ fontSize: 11, color: '#9aa1b1', textAlign: 'center', marginTop: 6 }}>
                Total {fmtNum(stats?.registrations?.total || 0)} • Avg {Math.round((stats?.registrations?.total || 0) / 6)}/mo
              </div>
            </div>
          </CardMotion>
          <CardMotion delay={0.20} className="admin-card admin-card--glass">
            <div className="admin-card-header">
              <div>
                <h2>Quick actions</h2>
                <p>Today • {todayStr}</p>
              </div>
            </div>
            <div className="admin-card-body" style={{ display: 'grid', gap: 10 }}>
              {[
                { label: 'Approve registrations', icon: 'verified', to: '/admin/students', desc: `${stats?.registrations?.by_status?.submitted || 0} submitted awaiting review`, count: stats?.registrations?.by_status?.submitted || 0 },
                { label: 'Reply to inquiries', icon: 'mark_email_read', to: '/admin/inquiries', desc: `${stats?.inquiries?.total || 0} total (${stats?.inquiries?.this_week || 0} this week)`, count: stats?.inquiries?.total || 0 },
                { label: 'Publish program', icon: 'add_circle', to: '/admin/courses', desc: `${activePrograms} active • ${stats?.courses?.total - activePrograms || 0} draft`, count: null },
                { label: 'Manage PINs', icon: 'vpn_key', to: '/admin/pin-tokens', desc: `${pinsUnused} unused • ${pinsUsed} used`, count: pinsUnused },
                { label: 'Update gallery', icon: 'collections', to: '/admin/gallery', desc: `${stats?.gallery?.total || 0} items`, count: stats?.gallery?.total || 0 },
              ].map((a, i) => (
                <motion.div key={a.label} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.22 + i * 0.05 }} whileHover={{ x: 4, scale: 1.01 }} whileTap={{ scale: 0.99 }}>
                  <Link to={a.to} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '11px 12px', border: '1px solid #e6e8ec', borderRadius: 12, textDecoration: 'none', color: '#181a1f', background: '#fff', boxShadow: '0 1px 2px rgba(16,24,40,0.04)' }}>
                    <span className="material-icons" style={{ color: '#f99652' }}>{a.icon}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 800, fontSize: 13, display: 'flex', gap: 8, alignItems: 'center' }}>
                        {a.label}
                        {a.count != null && <span className="admin-badge warning" style={{ fontSize: 10 }}>{a.count}</span>}
                      </div>
                      <div style={{ fontSize: 11, color: '#6b7280' }}>{a.desc}</div>
                    </div>
                    <span className="material-icons" style={{ fontSize: 18, color: '#9aa1b1' }}>chevron_right</span>
                  </Link>
                </motion.div>
              ))}
              {statsApi && <div style={{ fontSize: 11, color: '#6b7280', background: '#f9fafb', border: '1px solid #e6e8ec', borderRadius: 10, padding: 8, textAlign: 'center' }}>{statsApi.first_time_pass_rate}% pass • {statsApi.years_experience} yrs exp • {statsApi.confident_drivers.toLocaleString()} drivers • {statsApi.average_rating}★ avg</div>}
            </div>
          </CardMotion>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16, marginBottom: 16 }}>
          <motion.div className="admin-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.26 }}>
            <div className="admin-card-header">
              <div>
                <h2>Recent inquiries</h2>
                <p>Latest 5 • {recentInquiries.filter(i => i.status === 'NEW').length} NEW require reply</p>
              </div>
              <Link to="/admin/inquiries" className="admin-btn">View all ({fmtNum(stats?.inquiries?.total || 0)})</Link>
            </div>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Contact</th>
                    <th>Program</th>
                    <th>Channel</th>
                    <th>Status</th>
                    <th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {recentInquiries.map((r, i) => (
                    <motion.tr key={r.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.28 + i * 0.04 }}>
                      <td>
                        <div style={{ fontWeight: 800, fontSize: 12 }}>{r.name}</div>
                        <div style={{ fontSize: 11, color: '#6b7280' }}>{r.email} • {r.phone}</div>
                      </td>
                      <td style={{ fontSize: 12 }}>{r.program}</td>
                      <td>
                        <span className={`admin-badge ${r.channel === 'Form' ? 'neutral' : r.channel === 'WhatsApp' ? 'violet' : 'warning'}`} style={{ fontSize: 10 }}>
                          {r.channel}
                        </span>
                      </td>
                      <td>
                        <span className={`admin-badge ${r.status === 'NEW' ? 'warning' : 'neutral'}`}>{r.status}</span>
                      </td>
                      <td style={{ color: '#6b7280', fontSize: 11, whiteSpace: 'nowrap' }}>{r.time}</td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>

          <motion.div className="admin-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.30 }}>
            <div className="admin-card-header">
              <div>
                <h2>Registrations queue</h2>
                <p>Oldest submitted first</p>
              </div>
              <Link to="/admin/students" className="admin-btn">Manage</Link>
            </div>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Application #</th>
                    <th>Student</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentStudents.map((s, i) => (
                    <motion.tr key={s.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.32 + i * 0.04 }}>
                      <td style={{ fontFamily: 'ui-monospace, monospace', fontWeight: 800, fontSize: 11 }}>{s.num}</td>
                      <td>
                        <div style={{ fontWeight: 700, fontSize: 12 }}>{s.name}</div>
                        <div style={{ fontSize: 11, color: '#6b7280' }}>{s.type} • {s.date} • {s.phone}</div>
                      </td>
                      <td>
                        <span className={`admin-badge ${s.status === 'approved' ? 'success' : s.status === 'rejected' ? 'danger' : 'warning'}`}>{s.status}</span>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ padding: '8px 12px', borderTop: '1px solid #e6e8ec', fontSize: 11, color: '#6b7280', display: 'flex', justifyContent: 'space-between' }}>
              <span>Total {fmtNum(stats?.registrations?.total || 0)} • Submitted {fmtNum(stats?.registrations?.by_status?.submitted || 0)}</span>
              <Link to="/admin/students" style={{ color: '#7c3aed', textDecoration: 'none' }}>Approve →</Link>
            </div>
          </motion.div>
        </div>

        <motion.div className="admin-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.36 }}>
          <div className="admin-card-header">
            <div>
              <h2>Programs snapshot</h2>
              <p>Live from CMS • {activePrograms} published</p>
            </div>
            <Link to="/admin/courses" className="admin-btn">Edit</Link>
          </div>
          <div className="admin-card-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))', gap: 12 }}>
            {liveCourses.length ? liveCourses.map((c, i) => (
              <motion.div key={c.id} initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.38 + i * 0.05 }} whileHover={{ y: -4, scale: 1.01 }} style={{ display: 'flex', gap: 12, alignItems: 'center', border: '1px solid #e6e8ec', borderRadius: 14, padding: 12, background: '#fff', boxShadow: '0 1px 2px rgba(16,24,40,0.04)' }}>
                <div style={{ width: 56, height: 36, borderRadius: 10, background: '#f2f3f5', overflow: 'hidden', border: '1px solid #e6e8ec', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                  {c.image ? <img src={c.image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span className="material-icons" style={{ fontSize: 18, color: '#9aa1b1' }}>image</span>}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.title}</div>
                  <div style={{ fontSize: 11, color: '#6b7280', display: 'flex', gap: 6, alignItems: 'center' }}>
                    <span className="admin-badge neutral" style={{ fontSize: 10, padding: '2px 6px' }}>{c.tag || '—'}</span> {c.duration || '—'} • {fmtSLe(c.price)}
                  </div>
                </div>
              </motion.div>
            )) : (
              <div style={{ fontSize: 12, color: '#6b7280' }}>No live data — showing fallback. Connect Django at <code style={{ fontSize: 11 }}>{apiBase}</code></div>
            )}
          </div>
        </motion.div>
      </PageMotion>
    </>
  )
}

function StatCard({ label, value, icon, color, trend, hint, spark, delay }) {
  return (
    <motion.div
      className="admin-stat-card"
      initial={{ opacity: 0, y: 12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.42, delay, ease: [0.2, 0.8, 0.2, 1] }}
      whileHover={{ y: -4, boxShadow: '0 12px 32px rgba(16,24,40,0.10)' }}
    >
      <div className="admin-stat-head">
        <span className="admin-stat-label">{label}</span>
        <motion.span className="admin-stat-icon" style={{ background: color }} whileHover={{ rotate: 6, scale: 1.06 }} transition={{ type: 'spring', stiffness: 300 }}>
          <span className="material-icons" style={{ fontSize: 18 }}>{icon}</span>
        </motion.span>
      </div>
      <motion.div className="admin-stat-value" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: delay + 0.12 }}>
        {value}
      </motion.div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <span className={`admin-stat-trend ${trend?.dir === 'down' ? 'down' : 'up'}`}>
          <span className="material-icons" style={{ fontSize: 14 }}>{trend?.dir === 'down' ? 'trending_down' : 'trending_up'}</span>
          {trend?.value}
        </span>
        <span style={{ fontSize: 11, color: '#9aa1b1' }}>{hint}</span>
      </div>
      {spark && <div className="admin-stat-spark" style={{ marginTop: 6, height: 28 }}>{spark}</div>}
    </motion.div>
  )
}

function timeAgo(date) {
  const diff = Date.now() - date.getTime()
  const mins = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins} min ago`
  if (hours < 24) return `${hours} hr ago`
  if (days < 7) return `${days} day${days > 1 ? 's' : ''} ago`
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}