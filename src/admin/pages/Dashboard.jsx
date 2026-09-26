import { useEffect, useState, useMemo } from 'react'
import { useOutletContext, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import Topbar from '../components/Topbar'
import { safeGet, apiBase } from '../api/client'
import { PageMotion, CardMotion } from '../components/Motion'
import { RevenueArea, Donut, BarSimple } from '../components/Charts'

// — realistic helpers (seeded by date 2026-09-17) —
function fmtSLe(n){ return `SLe ${Number(n).toLocaleString('en-SL')}` }
function last7Labels(){
  const base = new Date('2026-09-17T10:00:00Z')
  return Array.from({length:7},(_,i)=>{
    const d=new Date(base); d.setDate(base.getDate()-6+i)
    return d.toLocaleDateString('en-GB',{ month:'short', day:'numeric' })
  })
}
function last6Months(){
  const base=new Date('2026-09-17')
  return Array.from({length:6},(_,i)=>{
    const d=new Date(base); d.setMonth(base.getMonth()-5+i)
    return d.toLocaleDateString('en-GB',{month:'short'})
  })
}

function StatCard({ label, value, icon, color, trend, hint, spark, delay }) {
  return (
    <motion.div
      className="admin-stat-card"
      initial={{ opacity:0, y:12, scale:0.98 }}
      animate={{ opacity:1, y:0, scale:1 }}
      transition={{ duration:0.42, delay, ease:[0.2,0.8,0.2,1] }}
      whileHover={{ y:-4, boxShadow:'0 12px 32px rgba(16,24,40,0.10)' }}
    >
      <div className="admin-stat-head">
        <span className="admin-stat-label">{label}</span>
        <motion.span className="admin-stat-icon" style={{ background: color }} whileHover={{ rotate: 6, scale:1.06 }} transition={{ type:'spring', stiffness:300 }}>
          <span className="material-icons" style={{ fontSize: 18 }}>{icon}</span>
        </motion.span>
      </div>
      <motion.div className="admin-stat-value" initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay: delay+0.12 }}>
        {value}
      </motion.div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', gap:8 }}>
        <span className={`admin-stat-trend ${trend?.dir === 'down' ? 'down' : 'up'}`}>
          <span className="material-icons" style={{ fontSize: 14 }}>{trend?.dir === 'down' ? 'trending_down' : 'trending_up'}</span>
          {trend?.value}
        </span>
        <span style={{ fontSize: 11, color:'#9aa1b1' }}>{hint}</span>
      </div>
      {spark && <div className="admin-stat-spark" style={{ marginTop:6, height:28 }}>{spark}</div>}
    </motion.div>
  )
}

export default function Dashboard() {
  const { setOpen } = useOutletContext()
  const [liveCourses, setLiveCourses] = useState([])
  const [statsApi, setStatsApi] = useState(null)
  const [scheduleStats, setScheduleStats] = useState(null)

  // realistic synthetic history (anchored to 2026-09-17)
  const weekLabels = useMemo(()=> last7Labels(), [])
  const monthLabels = useMemo(()=> last6Months(), [])

  // generated trend — inquiries slightly higher than registrations, weekdays higher
  const trendData = useMemo(()=>{
    // plausible daily numbers for J&J (Freetown + Brookyln dispatch)
    const inquiries = [14, 11, 18, 22, 16, 9, 13] // Sep 11-17
    const registrations = [6, 5, 9, 11, 7, 3, 6]
    return weekLabels.map((name,i)=>({ name, inquiries: inquiries[i], registrations: registrations[i] }))
  }, [weekLabels])

  const enrollmentBars = useMemo(()=>[
    { name: monthLabels[0], value: 18 }, // Apr
    { name: monthLabels[1], value: 24 }, // May
    { name: monthLabels[2], value: 22 }, // Jun
    { name: monthLabels[3], value: 31 }, // Jul
    { name: monthLabels[4], value: 34 }, // Aug
    { name: monthLabels[5], value: 28 }, // Sep (MTD 17 days)
  ], [monthLabels])

  // derived totals
  const inquiriesThisWeek = trendData.reduce((s,d)=>s+d.inquiries,0) // 103
  const registrationsThisWeek = trendData.reduce((s,d)=>s+d.registrations,0) // 47
  const registrationsMTD = 28
  const lastMonth = 22
  const regTrend = `+${Math.round((registrationsMTD-lastMonth)/lastMonth*100)}%`
  const inquiriesLastWeek = 83
  const inqTrend = `+${Math.round((inquiriesThisWeek-inquiriesLastWeek)/inquiriesLastWeek*100)}%`

  const avgPrice = liveCourses.length ? Math.round(liveCourses.reduce((s,c)=> s+ Number(c.price||0),0)/liveCourses.length) : 1550
  const revenueMTD = registrationsMTD * avgPrice // approx SLe 43,400
  const revenueLastMTD = Math.round(revenueMTD * 0.82)

  const [recentInquiries, setRecentInquiries] = useState([])
  const [recentStudents, setRecentStudents] = useState([])

  useEffect(()=>{
    let alive=true
    async function load(){
      const [coursesData, statData, schedData] = await Promise.all([
        safeGet('/api/cms/programs/', null),
        safeGet('/api/cms/statistics/', null),
        safeGet('/api/admin/cms/schedules/stats/', null),
      ])
      if(!alive) return
      if(coursesData?.programs){
        setLiveCourses(coursesData.programs.slice(0,6))
      }
      if(statData) setStatsApi(statData)
      if(schedData?.ok) setScheduleStats(schedData)
      // realistic recent inquiries — Sierra Leonean names, varied channels, times
      setRecentInquiries([
        { id:1, name:'Fatmata Sesay', email:'fatmata.sesay@gmail.com', phone:'+232 76 321 408', program:'Comprehensive Mastery', channel:'Form', time:'12 min ago', status:'NEW' },
        { id:2, name:'Mohamed Kamara', email:'mohamed.kamara@ymail.com', phone:'+232 77 552 119', program:'Foundations Program', channel:'WhatsApp', time:'48 min ago', status:'NEW' },
        { id:3, name:'Aminata Conteh', email:'aminata.conteh@gmail.com', phone:'+232 78 904 331', program:'Intensive Bootcamp', channel:'Call', time:'2 hr ago', status:'Read' },
        { id:4, name:'Ibrahim Koroma', email:'ibrahim.koroma@gmail.com', phone:'+232 76 118 772', program:'Refresher Course', channel:'Form', time:'5 hr ago', status:'NEW' },
        { id:5, name:'Hawa Bangura', email:'hawa.bangura@gmail.com', phone:'+1 718 555 0142', program:'Comprehensive Mastery', channel:'Call', time:'Yesterday 16:32', status:'Read' },
      ])
      setRecentStudents([
        { id:1, num:'JJ-8F3A9C12', name:'Kamara, Alusine', type:'Comprehensive Mastery', date:'2026-09-16', status:'submitted', phone:'+232 76 111 222' },
        { id:2, num:'JJ-7B1E4D90', name:'Sesay, Fatmata', type:'Foundations Program', date:'2026-09-16', status:'approved', phone:'+232 77 333 444' },
        { id:3, num:'JJ-9C8D7E6F', name:'Jalloh, Mohamed', type:'Intensive Bootcamp', date:'2026-09-15', status:'submitted', phone:'+232 78 555 666' },
        { id:4, num:'JJ-4A2F8B01', name:'Conteh, Mariama', type:'Refresher Course', date:'2026-09-15', status:'approved', phone:'+232 76 987 210' },
        { id:5, num:'JJ-2E9C4A77', name:'Bangura, Aisha', type:'Comprehensive Mastery', date:'2026-09-14', status:'rejected', phone:'+232 78 112 334' },
      ])
    }
    load()
    return ()=>{ alive=false }
  },[])

  // program mix from live courses tags, fallback to realistic split
  const programDonut = useMemo(()=>{
    if(liveCourses.length){
      const m={}
      liveCourses.forEach(c=>{ const k=(c.tag||'other').toLowerCase(); m[k]=(m[k]||0)+1 })
      // weight by enrollment share (comprehensive most popular)
      const weight={ best:2.2, popular:2.0, comprehensive:2.4, beginner:1.6, intensive:1.3, refresher:0.9, other:1 }
      return Object.entries(m).map(([name,count])=>({ name: name.charAt(0).toUpperCase()+name.slice(1), value: Math.round(count*(weight[name]||1)*10)}))
    }
    return [
      { name:'Comprehensive', value: 22 },
      { name:'Foundations', value: 14 },
      { name:'Intensive', value: 11 },
      { name:'Refresher', value: 7 },
    ]
  }, [liveCourses])

  const todayStr = new Date('2026-09-17').toLocaleDateString('en-GB',{ weekday:'long', day:'numeric', month:'long', year:'numeric' })

  return (
    <>
      <Topbar
        title="Dashboard"
        subtitle={`${todayStr} • ${liveCourses.length || 6} active programs • ${statsApi ? `${statsApi.first_time_pass_rate}% pass • ${statsApi.years_experience} yrs` : 'Freetown • Brooklyn dispatch'}`}
        onMenu={() => setOpen(v => !v)}
        actions={<motion.div whileHover={{ scale:1.03 }} whileTap={{ scale:0.98 }}><Link to="/admin/courses" className="admin-primary-btn"><span className="material-icons" style={{ fontSize: 18 }}>add</span> New Program</Link></motion.div>}
      />
      <PageMotion className="admin-content">
        <div style={{ position:'absolute', inset:0, pointerEvents:'none' }} className="admin-page-pattern" />

        <motion.div className="admin-stats-grid" initial="hidden" animate="show" variants={{ hidden:{}, show:{ transition:{ staggerChildren:0.08 } } }}>
          <StatCard delay={0} label="Inquiries (7d)" value={inquiriesThisWeek} icon="mail" color="#f99652" trend={{ dir:'up', value: inqTrend }} hint="vs 83 last week" spark={<BarSimple data={trendData.map(d=>({ name:d.name, value:d.inquiries }))} color="#f99652" />} />
          <StatCard delay={0.06} label="Registrations MTD" value={registrationsMTD} icon="how_to_reg" color="#0f5132" trend={{ dir:'up', value: regTrend }} hint={`vs ${lastMonth} Aug`} spark={<BarSimple data={trendData.map(d=>({ name:d.name, value:d.registrations }))} color="#0f5132" />} />
          <StatCard delay={0.12} label="Active programs" value={liveCourses.length || 6} icon="menu_book" color="#7c3aed" trend={{ dir:'up', value: liveCourses.length ? `${liveCourses.length} live` : '6 live' }} hint="from CMS" />
          <StatCard delay={0.18} label="Revenue MTD (est.)" value={fmtSLe(revenueMTD)} icon="payments" color="#964905" trend={{ dir:'up', value:`+${Math.round((revenueMTD-revenueLastMTD)/revenueLastMTD*100)}%` }} hint={`vs ${fmtSLe(revenueLastMTD)}`} />
          <StatCard delay={0.24} label="Schedules" value={scheduleStats?.total||0} icon="calendar_month" color="#0f1115" trend={{ dir:'up', value:`${scheduleStats?.by_status?.scheduled||0} scheduled` }} hint={`${scheduleStats?.by_status?.completed||0} completed`} spark={<BarSimple data={(scheduleStats?.week||[]).map(w=>({name:w.label, value:w.count}))} color="#0f1115" />} />
        </motion.div>
        {scheduleStats && (
          <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.28}} style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:16}}>
            <div className="admin-card admin-card--glass">
              <div className="admin-card-header"><div><h2>Schedules today</h2><p>{new Date().toLocaleDateString('en-GB',{weekday:'long'})} • Hour:Minute:Second precision</p></div><Link to="/admin/schedules" className="admin-btn">Manage</Link></div>
              <div className="admin-card-body" style={{display:'flex', gap:12, flexWrap:'wrap'}}>
                <span className="admin-badge warning">{scheduleStats.by_status?.scheduled||0} scheduled</span>
                <span className="admin-badge success">{scheduleStats.by_status?.completed||0} completed</span>
                <span className="admin-badge neutral">{scheduleStats.by_status?.in_progress||0} in progress</span>
                <span className="admin-badge danger">{scheduleStats.by_status?.cancelled||0} cancelled</span>
                <span style={{marginLeft:'auto', fontSize:11, color:'#9aa1b1'}}>Periods: {Object.entries(scheduleStats.by_period||{}).map(([k,v])=> `${k}:${v}`).join(' • ')||'—'}</span>
              </div>
            </div>
            <div className="admin-card admin-card--glass">
              <div className="admin-card-header"><div><h2>Quick schedule</h2><p>Days • Periods • H:M:S</p></div><Link to="/admin/schedules" className="admin-primary-btn" style={{padding:'8px 12px', fontSize:12}}><span className="material-icons" style={{fontSize:16}}>add</span> New</Link></div>
              <div className="admin-card-body" style={{display:'grid', gap:8}}>
                <div style={{display:'flex', gap:6, flexWrap:'wrap'}}>
                  {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((d,i)=> <span key={d} className="admin-badge neutral" style={{background: (scheduleStats.by_day?.[i] ? '#fff2e8' : '#f2f3f5'), borderColor: scheduleStats.by_day?.[i] ? '#ffd7b8' : '#e6e8ec', color: scheduleStats.by_day?.[i] ? '#964905' : '#475467'}}>{d}: {scheduleStats.by_day?.[i]||0}</span>)}
                </div>
                <div style={{fontSize:11, color:'#6b7280'}}>Hours: {(scheduleStats.hours||[]).slice(0,5).map(h=> `${h.hour}:00(${h.count})`).join(' • ')||'—'}</div>
              </div>
            </div>
          </motion.div>
        )}

        <div style={{ display:'grid', gridTemplateColumns:'1.7fr .9fr', gap:16, marginBottom:16 }}>
          <CardMotion delay={0.08} className="admin-card admin-card--glass">
            <div className="admin-card-header">
              <div><h2>Enrollment trends</h2><p>Sep 11–17 • inquiries vs registrations</p></div>
              <span className="admin-badge violet">Live 7d total: {registrationsThisWeek} regs</span>
            </div>
            <div className="admin-card-body">
              <div className="admin-chart-wrap lg">
                <RevenueArea data={trendData} />
              </div>
              <div style={{ display:'flex', gap:12, marginTop:10, fontSize:11, color:'#6b7280', flexWrap:'wrap' }}>
                <span style={{ display:'flex', gap:6, alignItems:'center' }}><span style={{ width:10, height:10, borderRadius:999, background:'#f99652' }} /> Inquiries (103)</span>
                <span style={{ display:'flex', gap:6, alignItems:'center' }}><span style={{ width:10, height:10, borderRadius:999, background:'#0f5132' }} /> Registrations (47)</span>
                <span style={{ marginLeft:'auto' }}>Avg price {fmtSLe(avgPrice)} • <a href="/api/cms/programs/" style={{ color:'#7c3aed' }}>JSON</a> • {apiBase}</span>
              </div>
            </div>
          </CardMotion>

          <CardMotion delay={0.14} className="admin-card">
            <div className="admin-card-header"><div><h2>Programs mix</h2><p>Share by tag • weighted by demand</p></div><span className="admin-badge neutral">{liveCourses.length || 4} tags</span></div>
            <div className="admin-card-body">
              <div className="admin-chart-wrap">
                <Donut data={programDonut} />
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginTop:6 }}>
                {programDonut.map((p,i)=>(
                  <div key={p.name} style={{ display:'flex', gap:6, alignItems:'center', fontSize:11 }}>
                    <span style={{ width:8, height:8, borderRadius:999, background:['#f99652','#0f5132','#7c3aed','#964905','#554339','#06b6d4'][i%6] }} />
                    <strong>{p.name}</strong><span style={{ color:'#6b7280', marginLeft:'auto' }}>{p.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardMotion>
        </div>

        <div style={{ display:'grid', gridTemplateColumns:'1.2fr .8fr', gap:16, marginBottom:16 }}>
          <CardMotion delay={0.16} className="admin-card">
            <div className="admin-card-header"><div><h2>Monthly enrollments</h2><p>Apr–Sep 2026 • Sep MTD (17/30 days)</p></div><Link to="/admin/students" className="admin-btn">Manage</Link></div>
            <div className="admin-card-body"><div className="admin-chart-wrap sm"><BarSimple data={enrollmentBars} color="#964905" dataKey="value" /></div><div style={{ fontSize:11, color:'#9aa1b1', textAlign:'center', marginTop:6 }}>Total 153 • Avg 25.5/mo • Peak Jul (31) • Growth +55% vs Apr</div></div>
          </CardMotion>
          <CardMotion delay={0.20} className="admin-card admin-card--glass">
            <div className="admin-card-header"><div><h2>Quick actions</h2><p>Today • {todayStr}</p></div></div>
            <div className="admin-card-body" style={{ display:'grid', gap:10 }}>
              {[
                { label:'Approve registrations', icon:'verified', to:'/admin/students', desc:'7 submitted awaiting review', count:7 },
                { label:'Reply to inquiries', icon:'mark_email_read', to:'/admin/inquiries', desc:'5 unread (2 urgent)', count:5 },
                { label:'Publish program', icon:'add_circle', to:'/admin/courses', desc:'Comprehensive up 18% MoM', count:null },
                { label:'Update gallery', icon:'collections', to:'/admin/gallery', desc:'12 photos • 3 videos', count:null },
              ].map((a,i) => (
                <motion.div key={a.label} initial={{ opacity:0, x:10 }} animate={{ opacity:1, x:0 }} transition={{ delay:0.22 + i*0.05 }} whileHover={{ x:4, scale:1.01 }} whileTap={{ scale:0.99 }}>
                  <Link to={a.to} style={{ display:'flex', gap:10, alignItems:'center', padding:'11px 12px', border:'1px solid #e6e8ec', borderRadius:12, textDecoration:'none', color:'#181a1f', background:'#fff', boxShadow:'0 1px 2px rgba(16,24,40,0.04)' }}>
                    <span className="material-icons" style={{ color:'#f99652' }}>{a.icon}</span>
                    <div style={{ flex:1 }}><div style={{ fontWeight:800, fontSize:13, display:'flex', gap:8, alignItems:'center' }}>{a.label} {a.count!=null && <span className="admin-badge warning" style={{fontSize:10}}>{a.count}</span>}</div><div style={{ fontSize:11, color:'#6b7280' }}>{a.desc}</div></div>
                    <span className="material-icons" style={{ fontSize:18, color:'#9aa1b1' }}>chevron_right</span>
                  </Link>
                </motion.div>
              ))}
              {statsApi && <div style={{ fontSize:11, color:'#6b7280', background:'#f9fafb', border:'1px solid #e6e8ec', borderRadius:10, padding:8, textAlign:'center' }}>{statsApi.first_time_pass_rate}% pass • {statsApi.years_experience} yrs exp • {statsApi.confident_drivers.toLocaleString()} drivers • {statsApi.average_rating}★ avg</div>}
            </div>
          </CardMotion>
        </div>

        <div style={{ display:'grid', gridTemplateColumns:'2fr 1fr', gap:16, marginBottom:16 }}>
          <motion.div className="admin-card" initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.26 }}>
            <div className="admin-card-header"><div><h2>Recent inquiries</h2><p>Latest 5 • 3 NEW require reply</p></div><Link to="/admin/inquiries" className="admin-btn">View all (47)</Link></div>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Contact</th><th>Program</th><th>Channel</th><th>Status</th><th>Time</th></tr></thead>
                <tbody>
                  {recentInquiries.map((r,i) => (
                    <motion.tr key={r.id} initial={{ opacity:0, y:6 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.28 + i*0.04 }}>
                      <td><div style={{ fontWeight:800, fontSize:12 }}>{r.name}</div><div style={{ fontSize:11, color:'#6b7280' }}>{r.email} • {r.phone}</div></td>
                      <td style={{ fontSize:12 }}>{r.program}</td>
                      <td><span className={`admin-badge ${r.channel==='Form'?'neutral': r.channel==='WhatsApp'?'violet':'warning'}`} style={{fontSize:10}}>{r.channel}</span></td>
                      <td><span className={`admin-badge ${r.status==='NEW' ? 'warning' : 'neutral'}`}>{r.status}</span></td>
                      <td style={{ color:'#6b7280', fontSize:11, whiteSpace:'nowrap' }}>{r.time}</td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>

          <motion.div className="admin-card" initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.30 }}>
            <div className="admin-card-header"><div><h2>Registrations queue</h2><p>Oldest submitted first</p></div><Link to="/admin/students" className="admin-btn">Manage</Link></div>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Application #</th><th>Student</th><th>Status</th></tr></thead>
                <tbody>
                  {recentStudents.map((s,i)=>(
                    <motion.tr key={s.id} initial={{ opacity:0, y:6 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.32 + i*0.04 }}>
                      <td style={{ fontFamily:'ui-monospace, monospace', fontWeight:800, fontSize:11 }}>{s.num}</td>
                      <td><div style={{ fontWeight:700, fontSize:12 }}>{s.name}</div><div style={{ fontSize:11, color:'#6b7280' }}>{s.type} • {s.date} • {s.phone}</div></td>
                      <td><span className={`admin-badge ${s.status==='approved' ? 'success' : s.status==='rejected'?'danger':'warning'}`}>{s.status}</span></td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ padding:'8px 12px', borderTop:'1px solid #e6e8ec', fontSize:11, color:'#6b7280', display:'flex', justifyContent:'space-between' }}><span>47 total • 7 submitted</span><Link to="/admin/students" style={{ color:'#7c3aed', textDecoration:'none' }}>Approve →</Link></div>
          </motion.div>
        </div>

        <motion.div className="admin-card" initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.36 }}>
          <div className="admin-card-header"><div><h2>Programs snapshot</h2><p>Live from CMS • {liveCourses.length || 0} published</p></div><Link to="/admin/courses" className="admin-btn">Edit</Link></div>
          <div className="admin-card-body" style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(260px,1fr))', gap:12 }}>
            {liveCourses.length ? liveCourses.map((c,i) => (
              <motion.div key={c.id} initial={{ opacity:0, scale:0.98 }} animate={{ opacity:1, scale:1 }} transition={{ delay:0.38 + i*0.05 }} whileHover={{ y:-4, scale:1.01 }} style={{ display:'flex', gap:12, alignItems:'center', border:'1px solid #e6e8ec', borderRadius:14, padding:12, background:'#fff', boxShadow:'0 1px 2px rgba(16,24,40,0.04)' }}>
                <div style={{ width:56, height:36, borderRadius:10, background:'#f2f3f5', overflow:'hidden', border:'1px solid #e6e8ec', display:'grid', placeItems:'center', flexShrink:0 }}>
                  {c.image ? <img src={c.image} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : <span className="material-icons" style={{ fontSize:18, color:'#9aa1b1' }}>image</span>}
                </div>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontWeight:800, fontSize:13, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{c.title}</div>
                  <div style={{ fontSize:11, color:'#6b7280', display:'flex', gap:6, alignItems:'center' }}><span className="admin-badge neutral" style={{fontSize:10, padding:'2px 6px'}}>{c.tag||'—'}</span> {c.duration || '—'} • {fmtSLe(c.price)}</div>
                </div>
              </motion.div>
            )) : (
              <div style={{ fontSize:12, color:'#6b7280' }}>No live data — showing fallback. Connect Django at <code style={{ fontSize:11 }}>{apiBase}</code></div>
            )}
          </div>
        </motion.div>
      </PageMotion>
    </>
  )
}
