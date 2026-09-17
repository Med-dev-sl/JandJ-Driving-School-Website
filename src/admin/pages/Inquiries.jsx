import { useState, useMemo } from 'react'
import { useOutletContext } from 'react-router-dom'
import Topbar from '../components/Topbar'
import { motion, AnimatePresence } from 'framer-motion'
import { Badge } from '../components/DataTable'
import { PageMotion } from '../components/Motion'
import { Donut, BarSimple } from '../components/Charts'

const mock = [
  { id:1, name:'Mariama Conteh', email:'mariama@example.com', phone:'+232 76 123 456', program:'Comprehensive Mastery', method:'email', permit:true, message:'I would like to enroll next week. Do you have morning slots?', is_read:false, created_at:'2026-09-16 10:32' },
  { id:2, name:'Ibrahim Koroma', email:'ibrahim@example.com', phone:'+232 77 987 654', program:'Foundations Program', method:'call', permit:false, message:'Interested in door-to-door pickup in Brookfields.', is_read:true, created_at:'2026-09-15 14:10' },
  { id:3, name:'Aisha Bangura', email:'aisha@example.com', phone:'+232 78 112 334', program:'Intensive Bootcamp', method:'sms', permit:true, message:'Need a refresher before road test on Friday.', is_read:false, created_at:'2026-09-14 09:05' },
]

export default function Inquiries() {
  const { setOpen } = useOutletContext()
  const [rows, setRows] = useState(mock)
  const [filter, setFilter] = useState('all')
  const [q, setQ] = useState('')
  const [selected, setSelected] = useState(null)

  const filtered = rows.filter(r => {
    if (filter==='unread' && r.is_read) return false
    if (filter==='read' && !r.is_read) return false
    if (q && !(r.name + r.email + r.program).toLowerCase().includes(q.toLowerCase())) return false
    return true
  })

  const mark = (id, read) => setRows(rs => rs.map(r => r.id===id ? { ...r, is_read: read } : r))
  const chartProgram = useMemo(()=>{ const m={}; rows.forEach(r=>{m[r.program]=(m[r.program]||0)+1}); return Object.entries(m).map(([name,value])=>({name,value}))},[rows])
  const chartChannel = useMemo(()=>{ const m={}; rows.forEach(r=>{m[r.method]=(m[r.method]||0)+1}); return Object.entries(m).map(([name,value])=>({name,value}))},[rows])
  const unread = rows.filter(r=>!r.is_read).length

  return (
    <>
      <Topbar title="Contact Inquiries" subtitle={`${unread} unread • Manage contact form submissions`} onMenu={()=>setOpen(v=>!v)} />
      <PageMotion className="admin-content">
        <div className="admin-chart-grid cols-2" style={{marginBottom:14}}>
          <motion.div className="admin-card admin-card--glass" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.06}}>
            <div className="admin-card-header"><h2>By program</h2><p>Share of inquiries</p></div>
            <div className="admin-card-body"><div className="admin-chart-wrap sm"><Donut data={chartProgram.length?chartProgram:[{name:'None',value:1}]} /></div></div>
          </motion.div>
          <motion.div className="admin-card admin-card--glass" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.10}}>
            <div className="admin-card-header"><h2>By channel</h2><p>email / call / sms</p></div>
            <div className="admin-card-body"><div className="admin-chart-wrap sm"><BarSimple data={chartChannel} color="#0f5132" /></div></div>
          </motion.div>
        </div>
        <div className="admin-card" style={{ marginBottom:14 }}>
          <div className="admin-card-body" style={{ display:'flex', gap:10, flexWrap:'wrap', alignItems:'center' }}>
            <label className="admin-search" style={{minWidth:260}}><span className="material-icons" style={{fontSize:18, color:'#9aa1b1'}}>search</span><input placeholder="Search name, email, program…" value={q} onChange={e=>setQ(e.target.value)} /></label>
            <select className="admin-filter" value={filter} onChange={e=>setFilter(e.target.value)}>
              <option value="all">All</option><option value="unread">Unread (NEW)</option><option value="read">Read</option>
            </select>
            <span style={{ marginLeft:'auto', fontSize:12, color:'#6b7280' }}>Model: <code style={{fontSize:11}}>cms.ContactInquiry</code></span>
          </div>
        </div>

        <div style={{ display:'grid', gridTemplateColumns: selected ? '1.2fr 0.85fr' : '1fr', gap:16 }}>
          <div className="admin-card">
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Status</th><th>Contact</th><th>Program</th><th>Channel</th><th>Date</th><th></th></tr></thead>
                <tbody>
                  {filtered.map((r,i) => (
                    <motion.tr key={r.id} initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{delay:0.14+i*0.02}} style={{ background: r.is_read ? undefined : '#fffbf6' }}>
                      <td>{r.is_read ? <Badge tone="neutral">Read</Badge> : <Badge tone="warning">NEW</Badge>}</td>
                      <td>
                        <div style={{ fontWeight:700 }}>{r.name}</div>
                        <div style={{ fontSize:11, color:'#6b7280' }}>{r.email} • {r.phone}</div>
                      </td>
                      <td>{r.program}</td>
                      <td style={{ textTransform:'capitalize' }}>{r.method}</td>
                      <td style={{ fontSize:12, color:'#6b7280', whiteSpace:'nowrap' }}>{r.created_at}</td>
                      <td>
                        <div className="admin-actions-row">
                          <button className="admin-btn-sm primary" onClick={()=>setSelected(r)}>View</button>
                          {!r.is_read ? <button className="admin-btn-sm" onClick={()=>mark(r.id,true)}>Mark read</button> : <button className="admin-btn-sm" onClick={()=>mark(r.id,false)}>Unread</button>}
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                  {!filtered.length && <tr><td colSpan={6} style={{ textAlign:'center', padding:20, color:'#6b7280' }}>No inquiries</td></tr>}
                </tbody>
              </table>
            </div>
          </div>

          <AnimatePresence>{selected && (
            <motion.div className="admin-card" initial={{opacity:0,x:12,scale:0.98}} animate={{opacity:1,x:0,scale:1}} exit={{opacity:0,x:12}} transition={{duration:0.26, ease:[0.2,0.8,0.2,1]}} style={{ alignSelf:'start', position:'sticky', top:80 }}>
              <div className="admin-card-header"><h2>{selected.name}</h2><button className="admin-btn" onClick={()=>setSelected(null)}>Close</button></div>
              <div className="admin-card-body" style={{ fontSize:13, lineHeight:1.6 }}>
                <div style={{ display:'grid', gap:6, marginBottom:12 }}>
                  <div><strong>Email:</strong> {selected.email}</div>
                  <div><strong>Phone:</strong> {selected.phone}</div>
                  <div><strong>Program:</strong> {selected.program}</div>
                  <div><strong>Permit:</strong> {selected.permit ? 'Yes' : 'No'}</div>
                  <div><strong>Date:</strong> {selected.created_at}</div>
                </div>
                <div style={{ background:'#f9fafb', border:'1px solid #e6e8ec', borderRadius:10, padding:12, whiteSpace:'pre-wrap' }}>{selected.message}</div>
                <div style={{ display:'flex', gap:8, marginTop:12 }}>
                  <a href={`mailto:${selected.email}`} className="admin-btn primary" style={{ textDecoration:'none' }}>Reply by email</a>
                  <a href={`tel:${selected.phone}`} className="admin-btn" style={{ textDecoration:'none' }}>Call</a>
                  <button className="admin-btn" onClick={()=>{ mark(selected.id, !selected.is_read); setSelected({ ...selected, is_read: !selected.is_read })}}>{selected.is_read ? 'Mark unread' : 'Mark read'}</button>
                </div>
              </div>
            </motion.div>
          )}</AnimatePresence>
        </div>
      </PageMotion>
    </>
  )
}