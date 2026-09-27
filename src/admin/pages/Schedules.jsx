import { useEffect, useState, useMemo } from 'react'
import { useOutletContext } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import Topbar from '../components/Topbar'
import { Badge } from '../components/DataTable'
import { api, safeGet } from '../api/client'
import { PageMotion } from '../components/Motion'
import { BarSimple, Donut, RevenueArea } from '../components/Charts'
import AdminModal from '../components/AdminModal'
import FeedbackModal from '../components/FeedbackModal'

const PERIODS = ['morning','afternoon','evening','full_day','custom']
const STATUSES = ['scheduled','in_progress','completed','cancelled','no_show','rescheduled']
const DAYS = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']

export default function Schedules(){
  const { setOpen } = useOutletContext()
  const [schedules, setSchedules] = useState([])
  const [courses, setCourses] = useState([])
  const [instructors, setInstructors] = useState([])
  const [approvedStudents, setApprovedStudents] = useState([])
  const [stats, setStats] = useState(null)
  const [q, setQ] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterPeriod, setFilterPeriod] = useState('all')
  const [filterDay, setFilterDay] = useState('all')
  const [view, setView] = useState('table') // table | calendar
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const [progress, setProgress] = useState(0)
  const [feedback, setFeedback] = useState({open:false, type:'success', title:'', message:''})
  const [confirmDelete, setConfirmDelete] = useState(null)

  const [form, setForm] = useState({
    title:'', description:'', instructor:'', course:'', student_name:'', student_phone:'', student_email:'',
    date: new Date().toISOString().slice(0,10), start_time:'09:00:00', end_time:'10:00:00',
    days:'', period:'morning', status:'scheduled', location:'', vehicle:'', color:'#f99652', is_recurring:false
  })

  const load = async ()=>{
    try{
      const data = await api.get('/api/admin/cms/schedules/')
      if(data?.ok) setSchedules(data.items||[])
    }catch{
      const d = await safeGet('/api/cms/programs/', null)
      // fallback demo
      setSchedules([
        {id:1, title:'Driving Lesson - Fatmata Sesay', student_name:'Fatmata Sesay', course_title:'Comprehensive Mastery', instructor_name:'Aminata Conteh', date:'2026-09-18', start_time:'09:00:00', end_time:'10:00:00', period:'morning', status:'scheduled', color:'#f99652', day_of_week:3},
        {id:2, title:'Road Test Prep - Mohamed', student_name:'Mohamed Jalloh', course_title:'Intensive Bootcamp', instructor_name:'John Kamara', date:'2026-09-18', start_time:'14:00:00', end_time:'15:30:00', period:'afternoon', status:'scheduled', color:'#7c3aed', day_of_week:3},
        {id:3, title:'Refresher - Aisha', student_name:'Aisha Bangura', course_title:'Refresher Course', instructor_name:'Sarah Lin', date:'2026-09-19', start_time:'08:30:00', end_time:'09:30:00', period:'morning', status:'completed', color:'#0f5132', day_of_week:4},
      ])
    }
    try{
      const s = await api.get('/api/admin/cms/schedules/stats/')
      if(s?.ok) setStats(s)
      else {
        const d = await safeGet('/api/cms/programs/', null)
        setStats({total: 3, by_status:{scheduled:2, completed:1}, by_period:{morning:2, afternoon:1}, by_day:{3:2,4:1}, week:[{label:'Mon',count:2},{label:'Tue',count:1},{label:'Wed',count:3},{label:'Thu',count:2},{label:'Fri',count:1}], hours:[{hour:9,count:2},{hour:14,count:1}]})
      }
    }catch{
      setStats({total: 3, by_status:{scheduled:2, completed:1}, by_period:{morning:2, afternoon:1}})
    }
    // load courses for selects
    try{
      const c = await safeGet('/api/cms/programs/', null)
      if(c?.programs) setCourses(c.programs)
    }catch{}
    // approved students (for student select) and all users (for instructor select)
    try{
      const s = await api.get('/api/admin/cms/students/approved/')
      if(s?.ok && s.items) {
        // map to {id, name, phone}
        setApprovedStudents(s.items)
      }
    }catch{
      // fallback: try public approved? keep empty
      setApprovedStudents([])
    }
    try{
      const u = await api.get('/api/admin/cms/users/')
      if(u?.ok && u.items) setInstructors(u.items)
      else {
        const ins = await safeGet('/api/cms/about/', null)
        if(ins?.mentors?.items) setInstructors(ins.mentors.items)
      }
    }catch{
      try{
        const ins = await safeGet('/api/cms/about/', null)
        if(ins?.mentors?.items) setInstructors(ins.mentors.items)
      }catch{}
    }
  }
  useEffect(()=>{ load() }, [])

  const filtered = schedules.filter(s=>{
    const hay = `${s.title} ${s.student_name} ${s.course_title} ${s.instructor_name}`.toLowerCase()
    if(q && !hay.includes(q.toLowerCase())) return false
    if(filterStatus!=='all' && s.status!==filterStatus) return false
    if(filterPeriod!=='all' && s.period!==filterPeriod) return false
    if(filterDay!=='all' && String(s.day_of_week)!==filterDay) return false
    return true
  })

  const statusData = useMemo(()=> stats ? Object.entries(stats.by_status||{}).map(([name,value])=>({name,value})) : [], [stats])
  const periodData = useMemo(()=> stats ? Object.entries(stats.by_period||{}).map(([name,value])=>({name,value})) : [], [stats])
  const dayData = useMemo(()=> stats ? Object.entries(stats.by_day||{}).map(([k,v])=>({name: DAYS[Number(k)]||k, value:v})) : [], [stats])
  const weekData = useMemo(()=> (stats?.week||[]).map(w=>({name:w.label, inquiries:w.count, registrations:w.count})), [stats])
  const hourData = useMemo(()=> (stats?.hours||[]).map(h=>({name:`${h.hour}:00`, value:h.count})), [stats])

  const openAdd = ()=>{
    setEditing(null)
    setForm({ title:'', description:'', instructor:'', course:'', student_name:'', student_phone:'', student_email:'', date: new Date().toISOString().slice(0,10), start_time:'09:00:00', end_time:'10:00:00', days:'', period:'morning', status:'scheduled', location:'', vehicle:'', color:'#f99652', is_recurring:false })
    setShowForm(true)
  }
  const openEdit = (s)=>{
    setEditing(s)
    setForm({
      title:s.title, description:s.description||'', instructor: s.instructor||'', course: s.course||'', student_name:s.student_name||'', student_phone:s.student_phone||'', student_email:s.student_email||'',
      date:s.date, start_time:s.start_time, end_time:s.end_time, days:s.days||'', period:s.period||'morning', status:s.status||'scheduled', location:s.location||'', vehicle:s.vehicle||'', color:s.color||'#f99652', is_recurring: s.is_recurring||false
    })
    setShowForm(true)
  }
  const onSave = async (e)=>{
    e.preventDefault()
    setSaving(true)
    try{
      const payload = {...form}
      // ensure hour/minute/second are derived from start_time if not explicitly set, but backend will auto-fill
      if(editing){
        await api.put(`/api/admin/cms/schedules/${editing.id}/`, payload)
        setFeedback({open:true, type:'success', title:'Schedule updated', message:`${form.title} — ${form.date} ${form.start_time} → live`})
      }else{
        await api.post('/api/admin/cms/schedules/', payload)
        setFeedback({open:true, type:'success', title:'Schedule created', message:`${form.title} scheduled for ${form.date}`})
      }
      await load()
      setShowForm(false); setEditing(null)
    }catch(err){
      setFeedback({open:true, type:'error', title:'Save failed', message: err.message || 'Could not save schedule. Check required fields.'})
    }finally{ setSaving(false) }
  }
  const onDelete = async ()=>{
    if(!confirmDelete) return
    setSaving(true)
    try{
      await api.del(`/api/admin/cms/schedules/${confirmDelete}/`)
      setFeedback({open:true, type:'success', title:'Deleted', message:'Schedule removed'})
      await load()
    }catch(err){
      setFeedback({open:true, type:'error', title:'Delete failed', message: err.message})
    }finally{ setSaving(false); setConfirmDelete(null) }
  }

  // Calendar view: group by date
  const byDate = useMemo(()=>{
    const m={}
    filtered.forEach(s=>{ (m[s.date]=m[s.date]||[]).push(s) })
    return Object.entries(m).sort(([a],[b])=> a.localeCompare(b))
  }, [filtered])

  return (
    <>
      <Topbar title="Schedule Management" subtitle={`${filtered.length} of ${schedules.length} schedules • Days, periods, hour/minute/second • ${new Date().toLocaleDateString('en-GB',{weekday:'long', day:'numeric', month:'long'})}`} onMenu={()=>setOpen(v=>!v)} actions={<motion.button whileHover={{scale:1.03}} whileTap={{scale:0.97}} className="admin-primary-btn" onClick={openAdd}><span className="material-icons" style={{fontSize:18}}>add</span> Add Schedule</motion.button>} />
      <PageMotion className="admin-content">
        {/* Stats */}
        <div className="admin-stats-grid" style={{gridTemplateColumns:'repeat(4,1fr)'}}>
          <motion.div className="admin-stat-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}}><div className="admin-stat-head"><span className="admin-stat-label">Total</span><span className="admin-stat-icon" style={{background:'#f99652'}}><span className="material-icons" style={{fontSize:18}}>calendar_month</span></span></div><div className="admin-stat-value">{stats?.total||0}</div><div style={{fontSize:11,color:'#9aa1b1'}}>All schedules</div></motion.div>
          <motion.div className="admin-stat-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.06}}><div className="admin-stat-head"><span className="admin-stat-label">Scheduled</span><span className="admin-stat-icon" style={{background:'#7c3aed'}}><span className="material-icons" style={{fontSize:18}}>schedule</span></span></div><div className="admin-stat-value">{stats?.by_status?.scheduled||0}</div><div style={{fontSize:11,color:'#9aa1b1'}}>Pending</div></motion.div>
          <motion.div className="admin-stat-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.12}}><div className="admin-stat-head"><span className="admin-stat-label">Completed</span><span className="admin-stat-icon" style={{background:'#0f5132'}}><span className="material-icons" style={{fontSize:18}}>check_circle</span></span></div><div className="admin-stat-value">{stats?.by_status?.completed||0}</div><div style={{fontSize:11,color:'#9aa1b1'}}>Done</div></motion.div>
          <motion.div className="admin-stat-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.18}}><div className="admin-stat-head"><span className="admin-stat-label">Today</span><span className="admin-stat-icon" style={{background:'#964905'}}><span className="material-icons" style={{fontSize:18}}>today</span></span></div><div className="admin-stat-value">{schedules.filter(s=> s.date===new Date().toISOString().slice(0,10)).length}</div><div style={{fontSize:11,color:'#9aa1b1'}}>Schedules today</div></motion.div>
        </div>

        <div className="admin-chart-grid cols-2" style={{marginBottom:14}}>
          <motion.div className="admin-card admin-card--glass" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.06}}><div className="admin-card-header"><h2>By status</h2></div><div className="admin-card-body"><div className="admin-chart-wrap sm"><Donut data={statusData.length?statusData:[{name:'None',value:1}]} /></div></div></motion.div>
          <motion.div className="admin-card admin-card--glass" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.10}}><div className="admin-card-header"><h2>By period</h2><p>morning/afternoon/evening</p></div><div className="admin-card-body"><div className="admin-chart-wrap sm"><BarSimple data={periodData} color="#0f5132" /></div></div></motion.div>
        </div>
        <div className="admin-chart-grid cols-2" style={{marginBottom:14}}>
          <motion.div className="admin-card admin-card--glass" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.12}}><div className="admin-card-header"><h2>By day of week</h2></div><div className="admin-card-body"><div className="admin-chart-wrap sm"><BarSimple data={dayData} color="#7c3aed" /></div></div></motion.div>
          <motion.div className="admin-card admin-card--glass" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.14}}><div className="admin-card-header"><h2>Week trend</h2><p>Last 7 days</p></div><div className="admin-card-body"><div className="admin-chart-wrap sm"><RevenueArea data={weekData} /></div></div></motion.div>
        </div>
        <motion.div className="admin-card admin-card--glass" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.16}} style={{marginBottom:14}}><div className="admin-card-header"><h2>Hour distribution</h2><p>Hour:Minute:Second breakdown</p></div><div className="admin-card-body"><div className="admin-chart-wrap sm"><BarSimple data={hourData} color="#f99652" /></div></div></motion.div>

        {/* Filters */}
        <div className="admin-card" style={{marginBottom:14}}>
          <div className="admin-card-body" style={{display:'flex', gap:10, flexWrap:'wrap', alignItems:'center'}}>
            <label className="admin-search" style={{minWidth:200}}><span className="material-icons" style={{fontSize:18, color:'#9aa1b1'}}>search</span><input placeholder="Search title, student, course…" value={q} onChange={e=>setQ(e.target.value)} /></label>
            <select className="admin-filter" value={filterStatus} onChange={e=>setFilterStatus(e.target.value)}><option value="all">All status</option>{STATUSES.map(s=> <option key={s} value={s}>{s}</option>)}</select>
            <select className="admin-filter" value={filterPeriod} onChange={e=>setFilterPeriod(e.target.value)}><option value="all">All periods</option>{PERIODS.map(p=> <option key={p} value={p}>{p}</option>)}</select>
            <select className="admin-filter" value={filterDay} onChange={e=>setFilterDay(e.target.value)}><option value="all">All days</option>{DAYS.map((d,i)=> <option key={i} value={i}>{d}</option>)}</select>
            <div style={{marginLeft:'auto', display:'flex', gap:6}}>
              <button className={view==='table' ? 'admin-btn primary' : 'admin-btn'} onClick={()=>setView('table')}>Table</button>
              <button className={view==='calendar' ? 'admin-btn primary' : 'admin-btn'} onClick={()=>setView('calendar')}>Calendar</button>
            </div>
          </div>
        </div>

        {view==='table' ? (
          <motion.div className="admin-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.18}}>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Schedule</th><th>Student</th><th>Instructor</th><th>Date & Time (H:M:S)</th><th>Period</th><th>Status</th><th></th></tr></thead>
                <tbody>
                  {filtered.map((s,i)=>(
                    <motion.tr key={s.id} initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{delay:0.2+i*0.02}}>
                      <td>
                        <div style={{display:'flex', gap:8, alignItems:'center'}}>
                          <span style={{width:10, height:10, borderRadius:999, background:s.color, border:'1px solid #e6e8ec', display:'inline-block'}} />
                          <div>
                            <div style={{fontWeight:800, fontSize:13}}>{s.title}</div>
                            <div style={{fontSize:11, color:'#6b7280'}}>{s.course_title||'—'} • {s.location||'—'}</div>
                          </div>
                        </div>
                      </td>
                      <td><div style={{fontWeight:600, fontSize:13}}>{s.student_name||'—'}</div><div style={{fontSize:11, color:'#6b7280'}}>{s.student_phone||''} {s.student_email ? `• ${s.student_email}` : ''}</div></td>
                      <td style={{fontSize:12}}>{s.instructor_name||'—'}</td>
                      <td>
                        <div style={{fontFamily:'ui-monospace, monospace', fontSize:12, fontWeight:700}}>{s.date} {s.start_time} → {s.end_time}</div>
                        <div style={{fontSize:11, color:'#6b7280'}}>{String(s.hour).padStart(2,'0')}:{String(s.minute).padStart(2,'0')}:{String(s.second).padStart(2,'0')} • {s.duration_minutes}m • {s.day_label||DAYS[s.day_of_week]||''}</div>
                      </td>
                      <td><Badge tone={s.period==='morning'?'warning': s.period==='afternoon'?'success':'neutral'}>{s.period}</Badge></td>
                      <td><Badge tone={s.status==='completed'?'success': s.status==='scheduled'?'warning': s.status==='cancelled'?'danger':'neutral'}>{s.status}</Badge></td>
                      <td>
                        <div className="admin-actions-row">
                          <motion.button whileTap={{scale:0.94}} className="admin-btn-sm" onClick={()=>openEdit(s)}>Edit</motion.button>
                          <motion.button whileTap={{scale:0.94}} className="admin-btn-sm danger" onClick={()=>setConfirmDelete(s.id)}>Delete</motion.button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                  {!filtered.length && <tr><td colSpan={7} style={{textAlign:'center', padding:24, color:'#6b7280'}}>No schedules</td></tr>}
                </tbody>
              </table>
            </div>
          </motion.div>
        ) : (
          <div style={{display:'grid', gap:12}}>
            {byDate.map(([date, items])=>(
              <motion.div key={date} className="admin-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}}>
                <div className="admin-card-header"><h2>{date} — {new Date(date).toLocaleDateString('en-GB',{weekday:'long'})}</h2><span className="admin-badge neutral">{items.length} slots</span></div>
                <div className="admin-card-body" style={{display:'grid', gap:8}}>
                  {items.sort((a,b)=> a.start_time.localeCompare(b.start_time)).map(s=>(
                    <motion.div key={s.id} whileHover={{x:4}} style={{display:'flex', gap:12, alignItems:'center', padding:'10px 12px', borderLeft:`4px solid ${s.color}`, background:'#fcfcfd', borderRadius:8, border:'1px solid #e6e8ec', borderLeftColor:s.color}}>
                      <div style={{fontFamily:'ui-monospace', fontSize:12, fontWeight:800, minWidth:110}}>{s.start_time} <span style={{color:'#9aa1b1'}}>→</span> {s.end_time}</div>
                      <div style={{flex:1}}>
                        <div style={{fontWeight:800, fontSize:13}}>{s.title} <span className="admin-badge" style={{marginLeft:6, background:s.color, color:'#fff', borderColor:s.color}}>{s.period}</span></div>
                        <div style={{fontSize:11, color:'#6b7280'}}>{s.student_name} • {s.instructor_name} • {s.vehicle||'—'}</div>
                      </div>
                      <Badge tone={s.status==='completed'?'success':'warning'}>{s.status}</Badge>
                      <button className="admin-btn-sm" onClick={()=>openEdit(s)}>Edit</button>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            ))}
            {!byDate.length && <div className="admin-card"><div className="admin-empty">No schedules for filters</div></div>}
          </div>
        )}

        <AdminModal open={showForm} onClose={()=>setShowForm(false)} title={editing ? 'Edit Schedule' : 'New Schedule'} subtitle="Days, periods, hour/minute/second • Color & status">
          <form onSubmit={onSave}>
            <div className="admin-form-grid">
              <div className="admin-field"><label>Title*</label><input required value={form.title} onChange={e=>setForm({...form, title:e.target.value})} placeholder="Driving Lesson - John Doe" /></div>
              <div className="admin-field"><label>Status</label><select value={form.status} onChange={e=>setForm({...form, status:e.target.value})}>{STATUSES.map(s=> <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="admin-field"><label>Student (approved only)</label>
                {approvedStudents.length ? (
                  <select value={form.student_name} onChange={e=>{
                    const sel = approvedStudents.find(s=> s.name===e.target.value)
                    setForm({...form, student_name: e.target.value, student_phone: sel?.phone || form.student_phone, student_email: sel?.email || form.student_email})
                  }}>
                    <option value="">Select approved student</option>
                    {approvedStudents.map(s=> <option key={s.id} value={s.name}>{s.name} — {s.phone} • {s.email||'no email'} • {s.training_type||''}</option>)}
                  </select>
                ) : (
                  <input value={form.student_name} onChange={e=>setForm({...form, student_name:e.target.value})} placeholder="No approved students yet — type name" />
                )}
                <small style={{fontSize:11, color:'#6b7280'}}>{approvedStudents.length} approved • from StudentApplication (status=approved)</small>
              </div>
              <div className="admin-field"><label>Student phone</label><input value={form.student_phone} onChange={e=>setForm({...form, student_phone:e.target.value})} placeholder="+232 76 ..." /></div>
              <div className="admin-field"><label>Student email</label><input type="email" value={form.student_email} onChange={e=>setForm({...form, student_email:e.target.value})} placeholder="student@example.com" /></div>
              <div className="admin-field"><label>Course</label><select value={form.course} onChange={e=>setForm({...form, course:e.target.value})}><option value="">Select</option>{courses.map(c=> <option key={c.id} value={c.id}>{c.title}</option>)}</select></div>
              <div className="admin-field"><label>Instructor (all users)</label>
                <select value={form.instructor} onChange={e=>setForm({...form, instructor:e.target.value})}>
                  <option value="">Select instructor (user)</option>
                  {instructors.map(u=> <option key={u.id} value={u.id}>{u.full_name||u.username} — {u.email||'no email'} {u.is_staff?'• Staff':''}</option>)}
                </select>
                <small style={{fontSize:11, color:'#6b7280'}}>{instructors.length} users • admin can choose any user as instructor</small>
              </div>
              <div className="admin-field"><label>Date*</label><input type="date" required value={form.date} onChange={e=>setForm({...form, date:e.target.value})} /></div>
              <div className="admin-field"><label>Period</label><select value={form.period} onChange={e=>setForm({...form, period:e.target.value})}>{PERIODS.map(p=> <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="admin-field"><label>Start time (H:M:S)*</label><input type="time" step="1" required value={form.start_time} onChange={e=>setForm({...form, start_time:e.target.value})} /></div>
              <div className="admin-field"><label>End time (H:M:S)*</label><input type="time" step="1" required value={form.end_time} onChange={e=>setForm({...form, end_time:e.target.value})} /></div>
              <div className="admin-field"><label>Days (recurring)</label><input value={form.days} onChange={e=>setForm({...form, days:e.target.value})} placeholder="Mon,Wed,Fri or 0,2,4" /></div>
              <div className="admin-field"><label>Color</label><input type="color" value={form.color} onChange={e=>setForm({...form, color:e.target.value})} style={{height:42, padding:4}} /></div>
              <div className="admin-field"><label>Location</label><input value={form.location} onChange={e=>setForm({...form, location:e.target.value})} placeholder="Campus or pickup address" /></div>
              <div className="admin-field"><label>Vehicle</label><input value={form.vehicle} onChange={e=>setForm({...form, vehicle:e.target.value})} placeholder="Plate / model" /></div>
              <div className="admin-field" style={{gridColumn:'1 / -1'}}><label>Description</label><textarea value={form.description} onChange={e=>setForm({...form, description:e.target.value})} placeholder="Notes" /></div>
              <label style={{display:'flex', gap:8, alignItems:'center', padding:'10px 12px', border:'1.5px solid #f99652', borderRadius:0}}><input type="checkbox" checked={form.is_recurring} onChange={e=>setForm({...form, is_recurring:e.target.checked})} /> <span style={{fontSize:13, fontWeight:700}}>Recurring</span></label>
            </div>
            {saving && <div style={{marginTop:8, height:6, background:'#f2f3f5', borderRadius:0, overflow:'hidden', border:'1px solid #ffd7b8'}}><motion.div initial={{width:0}} animate={{width:`${progress||30}%`}} style={{height:'100%', background:'#f99652'}} /></div>}
            <div className="admin-form-actions" style={{marginTop:12}}>
              <button type="button" className="admin-btn" onClick={()=>setShowForm(false)} style={{borderRadius:0}}>Cancel</button>
              <button type="submit" className="admin-btn primary" disabled={saving} style={{borderRadius:0}}>{saving ? `Saving ${progress||30}%…` : (editing ? 'Update' : 'Create')} Schedule</button>
            </div>
          </form>
        </AdminModal>

        <AdminModal open={!!confirmDelete} onClose={()=>setConfirmDelete(null)} title="Confirm delete" subtitle="This will remove the schedule">
          <p style={{fontSize:13, color:'#475467'}}>Are you sure you want to delete this schedule? This cannot be undone.</p>
          <div style={{display:'flex', gap:8, justifyContent:'flex-end', marginTop:12}}>
            <button className="admin-btn" style={{borderRadius:0}} onClick={()=>setConfirmDelete(null)}>Cancel</button>
            <button className="admin-btn primary" style={{borderRadius:0, background:'#b42318', borderColor:'#b42318'}} onClick={onDelete}>Yes, delete</button>
          </div>
        </AdminModal>

        <FeedbackModal open={feedback.open} type={feedback.type} title={feedback.title} message={feedback.message} onClose={()=>setFeedback({...feedback, open:false})} />
      </PageMotion>
    </>
  )
}
