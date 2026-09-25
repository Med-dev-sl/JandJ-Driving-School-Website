import { useState, useMemo, useEffect } from 'react'
import { useOutletContext } from 'react-router-dom'
import Topbar from '../components/Topbar'
import { motion, AnimatePresence } from 'framer-motion'
import { Badge } from '../components/DataTable'
import { PageMotion } from '../components/Motion'
import { Donut, BarSimple } from '../components/Charts'
import { api } from '../api/client'
import AdminModal from '../components/AdminModal'
import FeedbackModal from '../components/FeedbackModal'

const mock = [
  { id:1, name:'Mariama Conteh', email:'mariama@example.com', phone:'+232 76 123 456', program:'Comprehensive Mastery', method:'email', contact_method:'email', permit:true, has_learner_permit:true, message:'I would like to enroll next week. Do you have morning slots?', is_read:false, created_at:'2026-09-16 10:32', created_at_display:'2026-09-16 10:32' },
  { id:2, name:'Ibrahim Koroma', email:'ibrahim@example.com', phone:'+232 77 987 654', program:'Foundations Program', method:'call', contact_method:'call', permit:false, has_learner_permit:false, message:'Interested in door-to-door pickup in Brookfields.', is_read:true, created_at:'2026-09-15 14:10', created_at_display:'2026-09-15 14:10' },
  { id:3, name:'Aisha Bangura', email:'aisha@example.com', phone:'+232 78 112 334', program:'Intensive Bootcamp', method:'sms', contact_method:'sms', permit:true, has_learner_permit:true, message:'Need a refresher before road test on Friday.', is_read:false, created_at:'2026-09-14 09:05', created_at_display:'2026-09-14 09:05' },
]

function normalizeRow(r){
  return {
    ...r,
    method: r.method || r.contact_method || 'email',
    contact_method: r.contact_method || r.method || 'email',
    permit: r.permit ?? r.has_learner_permit ?? false,
    has_learner_permit: r.has_learner_permit ?? r.permit ?? false,
    created_at_display: r.created_at_display || (r.created_at ? String(r.created_at).slice(0,16).replace('T',' ') : ''),
  }
}

export default function Inquiries() {
  const { setOpen } = useOutletContext()
  const [rows, setRows] = useState(mock)
  const [filter, setFilter] = useState('all')
  const [q, setQ] = useState('')
  const [selected, setSelected] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState({ open:false, type:'success', title:'', message:'' })
  const [confirmDelete, setConfirmDelete] = useState(null)

  const loadInquiries = async ()=>{
    try{
      const data = await api.get('/api/admin/cms/inquiries/')
      if(data?.ok && Array.isArray(data.items) && data.items.length){
        setRows(data.items.map(normalizeRow))
        return true
      }
      if(Array.isArray(data?.items)){
        setRows(data.items.map(normalizeRow))
        return true
      }
    }catch(e){
      if(e.status && ![401,403,404].includes(e.status)) console.warn('[Inquiries] admin inquiries load', e.message)
    }
    return false
  }

  useEffect(()=>{
    let cancelled=false
    setLoading(true)
    loadInquiries().finally(()=>{ if(!cancelled) setLoading(false) })
    return()=>{ cancelled=true }
  },[])

  const filtered = rows.filter(r => {
    if (filter==='unread' && r.is_read) return false
    if (filter==='read' && !r.is_read) return false
    if (q && !(r.name + r.email + r.program).toLowerCase().includes(q.toLowerCase())) return false
    return true
  })

  const doMark = async (id, read)=>{
    const prev = rows
    setRows(rs => rs.map(r => r.id===id ? { ...r, is_read: read } : r))
    if(selected && selected.id===id) setSelected(s=> s ? ({ ...s, is_read: read }) : s)
    setSaving(true)
    try{
      await api.patch(`/api/admin/cms/inquiries/${id}/`, { is_read: read })
      setFeedback({ open:true, type:'success', title: read ? 'Marked read' : 'Marked unread', message: read ? 'Inquiry marked as read — live' : 'Inquiry marked as unread — live' })
      await loadInquiries()
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth || err?.status===404){
        setFeedback({ open:true, type:'success', title: read ? 'Marked read' : 'Marked unread', message: isAuth ? 'Marked locally (demo) — login as staff to persist' : 'Marked locally — backend pending (demo).'})
      } else {
        setRows(prev)
        if(selected && selected.id===id) setSelected(s=> s ? ({ ...s, is_read: !read }) : s)
        setFeedback({ open:true, type:'error', title:'Update failed', message: err.message || 'Could not update' })
      }
    }finally{ setSaving(false) }
  }

  const requestDelete = (id)=> setConfirmDelete(id)

  const doDelete = async ()=>{
    if(!confirmDelete) return
    const id = confirmDelete
    const backup = rows
    setRows(rs=> rs.filter(r=> r.id!==id))
    if(selected?.id===id) setSelected(null)
    setSaving(true)
    try{
      await api.del(`/api/admin/cms/inquiries/${id}/`)
      setFeedback({ open:true, type:'success', title:'Deleted', message:'Inquiry deleted — live' })
      await loadInquiries()
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){
        setFeedback({ open:true, type:'success', title:'Deleted locally', message:'Deleted locally (demo) — login as staff to persist on backend.' })
      } else if(err?.status===404){
        setFeedback({ open:true, type:'success', title:'Deleted', message:'Inquiry removed (mock) — backend has no record yet.' })
      } else {
        setRows(backup)
        setFeedback({ open:true, type:'error', title:'Delete failed', message: err.message || 'Delete failed' })
      }
    }finally{ setSaving(false); setConfirmDelete(null) }
  }

  const chartProgram = useMemo(()=>{ const m={}; rows.forEach(r=>{m[r.program||'Other']=(m[r.program||'Other']||0)+1}); return Object.entries(m).map(([name,value])=>({name,value}))},[rows])
  const chartChannel = useMemo(()=>{ const m={}; rows.forEach(r=>{const k=r.method||r.contact_method||'other'; m[k]=(m[k]||0)+1}); return Object.entries(m).map(([name,value])=>({name,value}))},[rows])
  const unread = rows.filter(r=>!r.is_read).length

  return (
    <>
      <Topbar title="Contact Inquiries" subtitle={`${unread} unread • Manage contact form submissions • GET /api/admin/cms/inquiries/`} onMenu={()=>setOpen(v=>!v)} />
      <PageMotion className="admin-content">
        {loading && <div style={{ fontSize:13, color:'#6b7280', marginBottom:10 }}>Loading live inquiries…</div>}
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
            <select className="admin-filter" value={filter} onChange={e=>setFilter(e.target.value)} style={{borderRadius:0, border:'1.5px solid #e6e8ec'}}>
              <option value="all">All</option><option value="unread">Unread (NEW)</option><option value="read">Read</option>
            </select>
            <span style={{ marginLeft:'auto', fontSize:12, color:'#6b7280' }}>Model: <code style={{fontSize:11}}>cms.ContactInquiry</code> • {rows.length} total • Tabular</span>
          </div>
        </div>

        <div style={{ display:'grid', gridTemplateColumns: selected ? '1.2fr 0.85fr' : '1fr', gap:16 }}>
          <motion.div className="admin-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.14}} style={{borderRadius:0, border:'1.5px solid #e6e8ec'}}>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Status</th><th>Contact</th><th>Program</th><th>Channel</th><th>Date</th><th></th></tr></thead>
                <tbody>
                  {filtered.map((r,i) => (
                    <motion.tr key={r.id} initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{delay:0.14+i*0.02}} whileHover={{ backgroundColor:'#fdfdfd' }} style={{ background: r.is_read ? undefined : '#fffbf6' }}>
                      <td>{r.is_read ? <Badge tone="neutral">Read</Badge> : <Badge tone="warning">NEW</Badge>}</td>
                      <td>
                        <div style={{ fontWeight:700 }}>{r.name}</div>
                        <div style={{ fontSize:11, color:'#6b7280' }}>{r.email} • {r.phone}</div>
                      </td>
                      <td>{r.program || '—'}</td>
                      <td style={{ textTransform:'capitalize' }}>{r.method || r.contact_method}</td>
                      <td style={{ fontSize:12, color:'#6b7280', whiteSpace:'nowrap' }}>{r.created_at_display || r.created_at}</td>
                      <td>
                        <div className="admin-actions-row">
                          <motion.button whileTap={{scale:0.94}} className="admin-btn-sm primary" onClick={()=>setSelected(r)} style={{borderRadius:0, border:'1.5px solid #f99652'}}>View</motion.button>
                          {!r.is_read ? <motion.button whileTap={{scale:0.94}} className="admin-btn-sm" onClick={()=>doMark(r.id,true)} disabled={saving} style={{borderRadius:0, border:'1.5px solid #e6e8ec'}}>Mark read</motion.button> : <motion.button whileTap={{scale:0.94}} className="admin-btn-sm" onClick={()=>doMark(r.id,false)} disabled={saving} style={{borderRadius:0, border:'1.5px solid #e6e8ec'}}>Unread</motion.button>}
                          <motion.button whileTap={{scale:0.94}} className="admin-btn-sm danger" onClick={()=>requestDelete(r.id)} disabled={saving} style={{borderRadius:0}}>Delete</motion.button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                  {!filtered.length && <tr><td colSpan={6} style={{ textAlign:'center', padding:20, color:'#6b7280' }}>No inquiries</td></tr>}
                </tbody>
              </table>
            </div>
          </motion.div>

          <AnimatePresence>{selected && (
            <motion.div className="admin-card" initial={{opacity:0,x:12,scale:0.98}} animate={{opacity:1,x:0,scale:1}} exit={{opacity:0,x:12}} transition={{duration:0.26, ease:[0.2,0.8,0.2,1]}} style={{ alignSelf:'start', position:'sticky', top:80, borderRadius:0, border:'1.5px solid #e6e8ec' }}>
              <div className="admin-card-header"><h2>{selected.name}</h2><button className="admin-btn" onClick={()=>setSelected(null)} style={{borderRadius:0, border:'1.5px solid #e6e8ec'}}><span className="material-icons" style={{fontSize:18}}>close</span></button></div>
              <div className="admin-card-body" style={{ fontSize:13, lineHeight:1.6 }}>
                <div style={{ display:'grid', gap:6, marginBottom:12 }}>
                  <div><strong>Email:</strong> {selected.email}</div>
                  <div><strong>Phone:</strong> {selected.phone}</div>
                  <div><strong>Program:</strong> {selected.program || '—'}</div>
                  <div><strong>Channel:</strong> {selected.method || selected.contact_method}</div>
                  <div><strong>Permit:</strong> {(selected.permit ?? selected.has_learner_permit) ? 'Yes' : 'No'}</div>
                  <div><strong>Date:</strong> {selected.created_at_display || selected.created_at}</div>
                  <div><strong>Status:</strong> {selected.is_read ? 'Read' : 'NEW (unread)'}</div>
                </div>
                <div style={{ background:'#f9fafb', border:'1px solid #e6e8ec', borderRadius:0, padding:12, whiteSpace:'pre-wrap' }}>{selected.message || '—'}</div>
                <div style={{ display:'flex', gap:8, marginTop:12, flexWrap:'wrap' }}>
                  <a href={`mailto:${selected.email}`} className="admin-btn primary" style={{ textDecoration:'none', borderRadius:0, border:'1.5px solid #f99652' }}>Reply by email</a>
                  <a href={`tel:${selected.phone}`} className="admin-btn" style={{ textDecoration:'none', borderRadius:0, border:'1.5px solid #e6e8ec' }}>Call</a>
                  <button className="admin-btn" onClick={()=> doMark(selected.id, !selected.is_read)} disabled={saving} style={{borderRadius:0, border:'1.5px solid #e6e8ec'}}>{selected.is_read ? 'Mark unread' : 'Mark read'}</button>
                  <button className="admin-btn danger" onClick={()=>requestDelete(selected.id)} disabled={saving} style={{borderRadius:0, background:'#b42318', borderColor:'#b42318', color:'#fff'}}>Delete</button>
                </div>
              </div>
            </motion.div>
          )}</AnimatePresence>
        </div>

        {/* Delete confirm modal */}
        <AdminModal open={!!confirmDelete} onClose={()=>setConfirmDelete(null)} title="Confirm delete" subtitle="DELETE /api/admin/cms/inquiries/<id>/ — removes from inbox">
          <p style={{fontSize:13, color:'#475467'}}>Are you sure you want to delete this inquiry? This cannot be undone.</p>
          <div style={{display:'flex', gap:8, justifyContent:'flex-end', marginTop:12}}>
            <button className="admin-btn" style={{borderRadius:0, border:'1.5px solid #e6e8ec'}} onClick={()=>setConfirmDelete(null)} disabled={saving}>Cancel</button>
            <button className="admin-btn primary" style={{borderRadius:0, background:'#b42318', borderColor:'#b42318'}} onClick={doDelete} disabled={saving}>{saving ? 'Deleting…' : 'Yes, delete'}</button>
          </div>
        </AdminModal>

        <FeedbackModal open={feedback.open} type={feedback.type} title={feedback.title} message={feedback.message} onClose={()=>setFeedback({...feedback, open:false})} />
      </PageMotion>
    </>
  )
}
