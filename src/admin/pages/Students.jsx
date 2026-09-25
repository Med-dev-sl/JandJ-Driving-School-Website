import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useOutletContext } from 'react-router-dom'
import Topbar from '../components/Topbar'
import { Badge } from '../components/DataTable'
import { PageMotion } from '../components/Motion'
import { Donut, BarSimple } from '../components/Charts'
import RegistrationForm from '../components/RegistrationForm'
import AdminModal from '../components/AdminModal'
import FeedbackModal from '../components/FeedbackModal'
import { api } from '../api/client'

const mockStudents = [
  { id:1, application_number:'JJ-A1B2C3D4', surname:'Kamara', other_names:'Alusine', phone:'+232 76 111 222', training_type:'Comprehensive Mastery', training_duration:'8 weeks', cost:'2500.00', status:'submitted', created_at:'2026-09-10', gender:'male', dob:'2002-04-12', passport_photo:null },
  { id:2, application_number:'JJ-F2E1A9B0', surname:'Sesay', other_names:'Fatmata', phone:'+232 77 333 444', training_type:'Foundations Program', training_duration:'4 weeks', cost:'1200.00', status:'approved', created_at:'2026-09-09', gender:'female', dob:'2000-11-30', passport_photo:null },
  { id:3, application_number:'JJ-9C8D7E6F', surname:'Jalloh', other_names:'Mohamed', phone:'+232 78 555 666', training_type:'Refresher Course', training_duration:'2 weeks', cost:'800.00', status:'rejected', created_at:'2026-09-08', gender:'male', dob:'1998-02-18', passport_photo:null },
]

export default function Students() {
  const { setOpen } = useOutletContext()
  const [rows, setRows] = useState(mockStudents)
  const [q, setQ] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [selected, setSelected] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [feedback, setFeedback] = useState({ open:false, type:'success', title:'', message:'' })
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [confirmStatus, setConfirmStatus] = useState(null)

  const filtered = rows.filter(r => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false
    if (q && !(r.application_number + r.surname + r.other_names).toLowerCase().includes(q.toLowerCase())) return false
    return true
  })

  const updateStatus = async (id, status) => {
    // try API first
    try{
      await api.post(`/api/admin/cms/students/${id}/status/`, { status })
      setRows(rs => rs.map(r => r.id===id ? { ...r, status } : r))
      if(selected && selected.id===id) setSelected(s=> ({ ...s, status }))
      setFeedback({ open:true, type:'success', title: status==='approved' ? 'Approved' : 'Rejected', message:`Application ${status} — live` })
    }catch(e){
      // also try patch
      try{
        await api.patch(`/api/admin/cms/students/${id}/`, { status })
        setRows(rs => rs.map(r => r.id===id ? { ...r, status } : r))
        if(selected && selected.id===id) setSelected(s=> ({ ...s, status }))
        setFeedback({ open:true, type:'success', title: status==='approved' ? 'Approved' : 'Rejected', message:`Application ${status} — live` })
      }catch{
        setRows(rs => rs.map(r => r.id===id ? { ...r, status } : r))
        if(selected && selected.id===id) setSelected(s=> ({ ...s, status }))
        const isAuth = e?.status===401 || e?.status===403
        setFeedback({ open:true, type: isAuth ? 'error' : 'success', title: isAuth ? 'Demo update' : (status==='approved' ? 'Approved' : 'Rejected'), message: isAuth ? `Demo — ${status} locally. Login as staff to persist.` : `Application ${status} (demo fallback)` })
      }
    }
    setConfirmStatus(null)
  }

  const doDelete = async ()=>{
    if(!confirmDelete) return
    const id = confirmDelete
    try{
      await api.del(`/api/admin/cms/students/${id}/`)
      setRows(rs=> rs.filter(r=> r.id!==id))
      setFeedback({ open:true, type:'success', title:'Deleted', message:'Application deleted — live' })
    }catch(e){
      const isAuth = e?.status===401 || e?.status===403
      if(isAuth || e?.status===404){
        setRows(rs=> rs.filter(r=> r.id!==id))
        setFeedback({ open:true, type:'error', title:'Deleted locally', message:'Deleted locally (demo) — login as staff to persist' })
      } else {
        setFeedback({ open:true, type:'error', title:'Delete failed', message: e.message || 'Delete failed' })
      }
    }finally{
      setConfirmDelete(null)
      if(selected && selected.id===id) setSelected(null)
    }
  }

  const statusData = useMemo(()=>{ const m={}; rows.forEach(r=>{m[r.status]=(m[r.status]||0)+1}); return Object.entries(m).map(([name,value])=>({name,value}))},[rows])
  const typeData = useMemo(()=>{ const m={}; rows.forEach(r=>{m[r.training_type]=(m[r.training_type]||0)+1}); return Object.entries(m).map(([name,value])=>({name:value}))},[rows])

  const handleCreated = (newRow, meta)=>{
    setRows(r=>[newRow, ...r])
    setShowForm(false)
    if(meta?.demo){
      setFeedback({ open:true, type:'error', title:'Saved locally (demo)', message:`${newRow.application_number} — Not staff — login at /login/ to persist. Saved locally with photo preview.` })
    } else {
      setFeedback({ open:true, type:'success', title:'Application submitted', message:`${newRow.application_number} — live via POST /api/cms/register/ (or /api/admin/cms/students/) • Photo preview in table` })
    }
  }

  return (
    <>
      <Topbar title="Student Registrations" subtitle={`${filtered.length} applications • Review and approve enrollments`} onMenu={()=>setOpen(v=>!v)} actions={<motion.button whileHover={{scale:1.03}} whileTap={{scale:0.97}} className="admin-primary-btn" onClick={()=>setShowForm(true)} style={{borderRadius:0, border:'1.5px solid #f99652'}}><span className="material-icons" style={{fontSize:18}}>person_add</span> New Application</motion.button>} />
      <PageMotion className="admin-content">
        <div className="admin-chart-grid cols-2" style={{marginBottom:14}}>
          <motion.div className="admin-card admin-card--glass" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.06}}>
            <div className="admin-card-header"><h2>Status breakdown</h2><p>submitted / approved / rejected</p></div>
            <div className="admin-card-body"><div className="admin-chart-wrap sm"><Donut data={statusData} /></div></div>
          </motion.div>
          <motion.div className="admin-card admin-card--glass" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.10}}>
            <div className="admin-card-header"><h2>By training type</h2></div>
            <div className="admin-card-body"><div className="admin-chart-wrap sm"><BarSimple data={typeData} color="#0f5132" /></div></div>
          </motion.div>
        </div>
        <div className="admin-card" style={{ marginBottom:14 }}>
          <div className="admin-card-body" style={{ display:'flex', gap:10, flexWrap:'wrap', alignItems:'center' }}>
            <label className="admin-search" style={{minWidth:260}}><span className="material-icons" style={{fontSize:18, color:'#9aa1b1'}}>search</span><input placeholder="Search application #, name…" value={q} onChange={e=>setQ(e.target.value)} /></label>
            <select className="admin-filter" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}>
              <option value="all">All statuses</option><option value="draft">Draft</option><option value="submitted">Submitted</option><option value="approved">Approved</option><option value="rejected">Rejected</option>
            </select>
            <span style={{ marginLeft:'auto', fontSize:12, color:'#6b7280' }}>Model: <code style={{fontSize:11}}>config.StudentApplication</code> • Photo preview in table • <code style={{fontSize:11}}>POST /api/cms/register/</code></span>
          </div>
        </div>

        <div className="admin-card">
          <div className="admin-card-header"><h2>Registrations — tabular</h2><p>Preview column with passport photo thumbnail • Straight corners & orange outline • Image renders</p></div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Preview</th><th>Application #</th><th>Student</th><th>Training</th><th>Cost</th><th>Status</th><th>Submitted</th><th></th></tr></thead>
              <tbody>
                {filtered.map((r,i) => {
                  const photo = r.passport_photo || r.photo || r.image
                  return (
                  <motion.tr key={r.id} initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{delay:0.14+i*0.015}} whileHover={{ backgroundColor:'#fdfdfd' }}>
                    <td>
                      <div style={{ width:48, height:48, borderRadius:0, overflow:'hidden', border:'1.5px solid #f99652', background:'#fff', display:'grid', placeItems:'center' }}>
                        {photo ? <img src={photo} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}} /> : <span className="material-icons" style={{fontSize:20, color:'#cbd0d8'}}>account_circle</span>}
                      </div>
                    </td>
                    <td style={{ fontFamily:'monospace', fontWeight:700 }}>{r.application_number}</td>
                    <td>
                      <div style={{ fontWeight:700 }}>{r.surname}, {r.other_names}</div>
                      <div style={{ fontSize:11, color:'#6b7280' }}>{r.phone} • {r.gender} • {r.dob}</div>
                    </td>
                    <td><div style={{ fontWeight:600 }}>{r.training_type}</div><div style={{ fontSize:11, color:'#6b7280' }}>{r.training_duration}</div></td>
                    <td>SLe {r.cost}</td>
                    <td>
                      <Badge tone={r.status==='approved'?'success': r.status==='rejected' ? 'danger' : r.status==='submitted' ? 'warning' : 'neutral'}>{r.status}</Badge>
                    </td>
                    <td style={{ fontSize:12, color:'#6b7280' }}>{r.created_at}</td>
                    <td>
                      <div className="admin-actions-row">
                        <button className="admin-btn-sm" onClick={()=>setSelected(r)} style={{borderRadius:0, border:'1.5px solid #e6e8ec'}}>View</button>
                        {r.status==='submitted' && <>
                          <button className="admin-btn-sm primary" onClick={()=>setConfirmStatus({id:r.id, status:'approved'})} style={{borderRadius:0, border:'1.5px solid #f99652'}}>Approve</button>
                          <button className="admin-btn-sm danger" onClick={()=>setConfirmStatus({id:r.id, status:'rejected'})} style={{borderRadius:0}}>Reject</button>
                        </>}
                        <button className="admin-btn-sm danger" onClick={()=>setConfirmDelete(r.id)} style={{borderRadius:0}}>Delete</button>
                      </div>
                    </td>
                  </motion.tr>
                )})}
                {!filtered.length && <tr><td colSpan={8} style={{ textAlign:'center', padding:22, color:'#6b7280' }}>No applications</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        <AnimatePresence>{selected && (
          <motion.div className="admin-card" initial={{opacity:0,y:10,scale:0.98}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0}}  style={{ marginTop:16, borderRadius:0, border:'1.5px solid #f99652' }}>
            <div className="admin-card-header"><h2>{selected.application_number} — {selected.surname}, {selected.other_names}</h2><button className="admin-btn" onClick={()=>setSelected(null)} style={{borderRadius:0, border:'1.5px solid #e6e8ec'}}>Close</button></div>
            <div className="admin-card-body" style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
              <div style={{ display:'grid', gap:8, fontSize:13 }}>
                <div style={{ width:96, height:96, borderRadius:0, overflow:'hidden', border:'1.5px solid #f99652', background:'#fff', display:'grid', placeItems:'center' }}>
                  {(selected.passport_photo || selected.photo || selected.image) ? <img src={selected.passport_photo || selected.photo || selected.image} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}} /> : <span className="material-icons" style={{fontSize:32, color:'#9aa1b1'}}>account_circle</span>}
                </div>
                <div><strong>Phone:</strong> {selected.phone}</div>
                <div><strong>DOB:</strong> {selected.dob} • <strong>Gender:</strong> {selected.gender}</div>
                <div><strong>Training:</strong> {selected.training_type} ({selected.training_duration})</div>
                <div><strong>Cost:</strong> SLe {selected.cost}</div>
                <div><strong>Status:</strong> <Badge tone={selected.status==='approved'?'success': selected.status==='rejected'?'danger':'warning'}>{selected.status}</Badge></div>
              </div>
              <div style={{ display:'flex', gap:8, alignItems:'start', flexWrap:'wrap' }}>
                <a href={`/django-admin/registrations/${selected.id}/preview/`} className="admin-btn" style={{ textDecoration:'none', borderRadius:0, border:'1.5px solid #e6e8ec' }}>Preview (Django)</a>
                <a href={`/django-admin/registrations/${selected.id}/download/`} className="admin-btn primary" style={{ textDecoration:'none', borderRadius:0, border:'1.5px solid #f99652' }}>Download PDF</a>
                <button className="admin-btn primary" onClick={()=>setConfirmStatus({id:selected.id, status:'approved'})} style={{borderRadius:0, border:'1.5px solid #f99652'}}>Approve</button>
                <button className="admin-btn danger" onClick={()=>setConfirmStatus({id:selected.id, status:'rejected'})} style={{borderRadius:0}}>Reject</button>
                <button className="admin-btn danger" onClick={()=>setConfirmDelete(selected.id)} style={{borderRadius:0}}>Delete</button>
              </div>
              </div>
            </motion.div>
        )}</AnimatePresence>

        {/* New Registration — AdminModal popup, straight corners orange outline, RegistrationForm with image preview + progress */}
        <AdminModal open={showForm} onClose={()=>setShowForm(false)} title="New Registration" subtitle="Straight corners • Orange outline • Image preview & upload % via uploadWithProgress to POST /api/cms/register/ or /api/admin/cms/students/" width="min(760px, 96vw)">
          <RegistrationForm
            onCancel={()=>setShowForm(false)}
            onCreated={handleCreated}
          />
        </AdminModal>

        <AdminModal open={!!confirmDelete} onClose={()=>setConfirmDelete(null)} title="Confirm delete" subtitle="DELETE /api/admin/cms/students/<id>/ — removes application">
          <p style={{fontSize:13, color:'#475467'}}>Are you sure you want to delete this application? This cannot be undone.</p>
          <div style={{display:'flex', gap:8, justifyContent:'flex-end', marginTop:12}}>
            <button className="admin-btn" style={{borderRadius:0, border:'1.5px solid #e6e8ec'}} onClick={()=>setConfirmDelete(null)}>Cancel</button>
            <button className="admin-btn primary" style={{borderRadius:0, background:'#b42318', borderColor:'#b42318'}} onClick={doDelete}>Yes, delete</button>
          </div>
        </AdminModal>

        <AdminModal open={!!confirmStatus} onClose={()=>setConfirmStatus(null)} title={confirmStatus?.status==='approved' ? 'Approve application' : 'Reject application'} subtitle={`POST /api/admin/cms/students/${confirmStatus?.id || ''}/status/ • FeedbackModal on result`}>
          <p style={{fontSize:13, color:'#475467'}}>Change status to <strong>{confirmStatus?.status}</strong>? This will update the table and show a FeedbackModal.</p>
          <div style={{display:'flex', gap:8, justifyContent:'flex-end', marginTop:12}}>
            <button className="admin-btn" style={{borderRadius:0, border:'1.5px solid #e6e8ec'}} onClick={()=>setConfirmStatus(null)}>Cancel</button>
            <button className="admin-btn primary" style={{borderRadius:0, border:'1.5px solid #f99652', background: confirmStatus?.status==='rejected' ? '#b42318' : undefined, borderColor: confirmStatus?.status==='rejected' ? '#b42318' : undefined}} onClick={()=>updateStatus(confirmStatus.id, confirmStatus.status)}>{confirmStatus?.status==='approved' ? 'Approve' : 'Reject'}</button>
          </div>
        </AdminModal>

        <FeedbackModal open={feedback.open} type={feedback.type} title={feedback.title} message={feedback.message} onClose={()=>setFeedback({...feedback, open:false})} />
      </PageMotion>
    </>
  )
}
