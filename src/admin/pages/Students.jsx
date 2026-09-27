import { useEffect, useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useOutletContext } from 'react-router-dom'
import Topbar from '../components/Topbar'
import { Badge } from '../components/DataTable'
import { PageMotion } from '../components/Motion'
import { Donut, BarSimple } from '../components/Charts'
import RegistrationForm from '../components/RegistrationForm'
import AdminModal from '../components/AdminModal'
import FeedbackModal from '../components/FeedbackModal'
import { api, safeGet, uploadWithProgress, apiBase } from '../api/client'

const mockStudents = [
  { id:1, application_number:'JJ-A1B2C3D4', surname:'Kamara', other_names:'Alusine', phone_numbers:'+232 76 111 222', phone:'+232 76 111 222', email:'', training_type:'Comprehensive Mastery', training_duration:'8 weeks', cost:'2500.00', status:'submitted', created_at:'2026-09-10', gender:'male', date_of_birth:'2002-04-12', dob:'2002-04-12', passport_photo:null },
  { id:2, application_number:'JJ-F2E1A9B0', surname:'Sesay', other_names:'Fatmata', phone_numbers:'+232 77 333 444', phone:'+232 77 333 444', email:'', training_type:'Foundations Program', training_duration:'4 weeks', cost:'1200.00', status:'approved', created_at:'2026-09-09', gender:'female', date_of_birth:'2000-11-30', dob:'2000-11-30', passport_photo:null },
  { id:3, application_number:'JJ-9C8D7E6F', surname:'Jalloh', other_names:'Mohamed', phone_numbers:'+232 78 555 666', phone:'+232 78 555 666', email:'', training_type:'Refresher Course', training_duration:'2 weeks', cost:'800.00', status:'rejected', created_at:'2026-09-08', gender:'male', date_of_birth:'1998-02-18', dob:'1998-02-18', passport_photo:null },
]

const STATUS_TONE = { approved:'success', rejected:'danger', submitted:'warning', draft:'neutral' }

function Field({ label, children, span }) {
  return (
    <div className="admin-field" style={span ? { gridColumn:'1 / -1' } : undefined}>
      <label>{label}</label>
      {children}
    </div>
  )
}

export default function Students() {
  const { setOpen } = useOutletContext()
  const [rows, setRows] = useState(mockStudents)
  const [loading, setLoading] = useState(true)
  const [isLive, setIsLive] = useState(false)
  const [q, setQ] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const [selectedId, setSelectedId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)

  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [editForm, setEditForm] = useState(null)
  const [editPhotoFile, setEditPhotoFile] = useState(null)
  const [editPhotoPreview, setEditPhotoPreview] = useState(null)
  const [editProgress, setEditProgress] = useState(0)
  const [savingEdit, setSavingEdit] = useState(false)
  const [editErrors, setEditErrors] = useState({})

  const [docHtml, setDocHtml] = useState('')
  const [docLoading, setDocLoading] = useState(false)
  const [showDoc, setShowDoc] = useState(false)

  const [feedback, setFeedback] = useState({ open:false, type:'success', title:'', message:'' })
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [confirmStatus, setConfirmStatus] = useState(null)
  const [acting, setActing] = useState(false)

  const [countries, setCountries] = useState([])
  const [courses, setCourses] = useState([])

  const loadList = async (opts = {}) => {
    const { silent } = opts
    if (!silent) setLoading(true)
    try {
      const params = new URLSearchParams()
      if (statusFilter !== 'all') params.append('status', statusFilter)
      if (q) params.append('q', q)
      const qs = params.toString()
      const data = await api.get(`/api/admin/cms/students/${qs ? `?${qs}` : ''}`)
      if (data?.ok) {
        setRows(data.items || [])
        setIsLive(true)
        return
      }
      throw new Error('Bad response')
    } catch (e) {
      if (e?.status === 401 || e?.status === 403) setIsLive(false)
      // keep existing rows as demo fallback on first load only
      if (!silent && rows.length === 0) setRows(mockStudents)
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => { loadList(); }, [])
  useEffect(() => {
    const t = setTimeout(() => loadList({ silent:true }), 350)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, statusFilter])

  useEffect(() => {
    safeGet('/api/cms/countries/', null).then(d => { if (d?.countries) setCountries(d.countries) })
    safeGet('/api/cms/programs/', null).then(d => { if (d?.programs) setCourses(d.programs) })
  }, [])

  const filtered = useMemo(() => rows.filter(r => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false
    if (q) {
      const hay = `${r.application_number||''} ${r.surname||''} ${r.other_names||''} ${r.phone_numbers||r.phone||''} ${r.email||''}`.toLowerCase()
      if (!hay.includes(q.toLowerCase())) return false
    }
    return true
  }), [rows, q, statusFilter])

  // ——— detail (View) ———
  const openView = async (row) => {
    setSelectedId(row.id)
    setDetail(row)
    setDocHtml('')
    setShowDoc(false)
    setDetailLoading(true)
    try {
      const data = await api.get(`/api/admin/cms/students/${row.id}/`)
      if (data?.ok && data.item) {
        setDetail(data.item)
        setRows(rs => rs.map(r => r.id === row.id ? { ...r, ...data.item } : r))
      }
    } catch {} finally { setDetailLoading(false) }
  }

  const openDocument = async () => {
    const row = detail
    if (!row) return
    setDocLoading(true)
    setShowDoc(true)
    try {
      const data = await api.get(`/api/admin/cms/students/${row.id}/document/`)
      if (data?.ok && data.html) setDocHtml(data.html)
      else throw new Error('No document')
    } catch (e) {
      setDocHtml('')
      setFeedback({ open:true, type:'error', title:'Document failed', message: e.message || 'Could not load document. Login as staff.' })
    } finally { setDocLoading(false) }
  }

  const downloadDocument = () => {
    if (!docHtml || !detail) return
    const blob = new Blob([docHtml], { type:'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${detail.application_number || `application-${detail.id}`}.html`
    document.body.appendChild(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
  }

  // ——— approve / reject ———
  const updateStatus = async (id, status) => {
    setActing(true)
    try {
      const data = await api.post(`/api/admin/cms/students/${id}/status/`, { status })
      const item = data?.item || { status }
      setRows(rs => rs.map(r => r.id === id ? { ...r, ...item, status } : r))
      if (detail && detail.id === id) setDetail(d => ({ ...d, ...item, status }))
      setFeedback({ open:true, type:'success', title: status === 'approved' ? 'Approved' : status === 'rejected' ? 'Rejected' : 'Status updated', message:`Application ${status} — live. ${item.email || detail?.email ? 'Student notified by email.' : ''}` })
    } catch (e) {
      const isAuth = e?.status === 401 || e?.status === 403
      if (!isLive) {
        setRows(rs => rs.map(r => r.id === id ? { ...r, status } : r))
        if (detail && detail.id === id) setDetail(d => ({ ...d, status }))
      }
      setFeedback({ open:true, type: isAuth && !isLive ? 'error' : 'error', title:'Status update failed', message: e.message || `Could not set ${status}.` })
    } finally {
      setActing(false)
      setConfirmStatus(null)
    }
  }

  // ——— delete ———
  const doDelete = async () => {
    if (!confirmDelete) return
    const id = confirmDelete
    setActing(true)
    try {
      await api.del(`/api/admin/cms/students/${id}/`)
      setRows(rs => rs.filter(r => r.id !== id))
      setFeedback({ open:true, type:'success', title:'Deleted', message:'Application deleted — live' })
    } catch (e) {
      const notFound = e?.status === 404
      if (notFound || !isLive) {
        setRows(rs => rs.filter(r => r.id !== id))
        setFeedback({ open:true, type:'error', title:'Deleted locally', message:'Deleted locally (demo) — login as staff to persist' })
      } else {
        setFeedback({ open:true, type:'error', title:'Delete failed', message: e.message || 'Delete failed' })
      }
    } finally {
      setActing(false)
      setConfirmDelete(null)
      if (detail && detail.id === id) { setDetail(null); setSelectedId(null); setShowDoc(false) }
    }
  }

  // ——— edit ———
  const openEdit = (row) => {
    const full = detail && detail.id === row.id ? detail : row
    setEditing(full)
    setEditForm({
      surname: full.surname || '', other_names: full.other_names || '', gender: full.gender || '',
      date_of_birth: full.date_of_birth || full.dob || '', nationality: full.nationality || '',
      birth_region: full.birth_region || '', birth_city: full.birth_city || '',
      marital_status: full.marital_status || '', address: full.address || '',
      phone_numbers: full.phone_numbers || full.phone || '', email: full.email || '',
      occupation: full.occupation || '',
      eye_problem: !!full.eye_problem, mental_illness: !!full.mental_illness, severe_illness: !!full.severe_illness,
      temperament: full.temperament || '', health_explanation: full.health_explanation || '',
      invited_to_police: !!full.invited_to_police, arrested_by_police: !!full.arrested_by_police,
      detained: !!full.detained, charged_with_offence: !!full.charged_with_offence, jailed: !!full.jailed,
      driven_before: !!full.driven_before, vehicle_class: full.vehicle_class || '',
      ready_to_start: !!full.ready_to_start, accepts_other_class: !!full.accepts_other_class,
      training_type: full.training_type || '', training_duration: full.training_duration || '',
      cost: full.cost || '', applicant_choice: full.applicant_choice || '', status: full.status || 'submitted',
    })
    setEditPhotoFile(null)
    setEditPhotoPreview(full.passport_photo || full.photo || full.image || null)
    setEditErrors({})
    setEditProgress(0)
  }

  const setEF = (name, value) => {
    setEditForm(f => ({ ...f, [name]: value }))
    setEditErrors(e => { const n = { ...e }; delete n[name]; return n })
  }

  const saveEdit = async (e) => {
    e.preventDefault()
    if (!editing) return
    setSavingEdit(true); setEditProgress(0)
    try {
      const hasFile = !!editPhotoFile
      let data
      if (hasFile) {
        const fd = new FormData()
        Object.entries(editForm).forEach(([k, v]) => {
          if (v === null || v === undefined) return
          if (typeof v === 'boolean') fd.append(k, v ? 'on' : '')
          else fd.append(k, String(v))
        })
        fd.append('passport_photo', editPhotoFile)
        data = await uploadWithProgress(`/api/admin/cms/students/${editing.id}/`, fd, setEditProgress, 'PUT')
      } else {
        data = await api.put(`/api/admin/cms/students/${editing.id}/`, editForm)
      }
      const item = data?.item || { ...editForm }
      const photo = item.passport_photo || editPhotoPreview
      const merged = { ...editing, ...item, passport_photo: photo, photo, image: photo, phone: item.phone_numbers || item.phone, dob: item.date_of_birth || item.dob }
      setRows(rs => rs.map(r => r.id === editing.id ? { ...r, ...merged } : r))
      if (detail && detail.id === editing.id) setDetail(d => ({ ...d, ...merged }))
      setEditing(null); setEditForm(null); setEditPhotoFile(null)
      setFeedback({ open:true, type:'success', title:'Student updated', message:`${merged.application_number || ''} saved — live` })
    } catch (err) {
      const d = err?.data || {}
      if (d.errors) {
        const flat = {}
        Object.entries(d.errors).forEach(([k, v]) => { flat[k] = Array.isArray(v) ? v.join(' ') : String(v) })
        setEditErrors(flat)
        if (d.non_field?.length) setFeedback({ open:true, type:'error', title:'Validation failed', message: d.non_field.join(' ') })
      } else {
        setFeedback({ open:true, type:'error', title:'Update failed', message: err.message || 'Could not save. Login as staff.' })
      }
    } finally { setSavingEdit(false); setEditProgress(0) }
  }

  const handleCreated = (newRow, meta) => {
    setRows(r => [newRow, ...r])
    setShowForm(false)
    if (meta?.demo) {
      setFeedback({ open:true, type:'error', title:'Saved locally (demo)', message:`${newRow.application_number} — Not staff — login to persist.` })
    } else {
      setFeedback({ open:true, type:'success', title:'Application submitted', message:`${newRow.application_number} — live` })
    }
  }

  const statusData = useMemo(() => { const m = {}; rows.forEach(r => { m[r.status] = (m[r.status] || 0) + 1 }); return Object.entries(m).map(([name, value]) => ({ name, value })) }, [rows])
  const typeData = useMemo(() => { const m = {}; rows.forEach(r => { m[r.training_type || 'Unknown'] = (m[r.training_type || 'Unknown'] || 0) + 1 }); return Object.entries(m).map(([name, value]) => ({ name: value })) }, [rows])

  const d = detail
  const dPhoto = d ? (d.passport_photo || d.photo || d.image) : null

  return (
    <>
      <Topbar title="Student Registrations" subtitle={`${filtered.length} applications • Review, edit, approve, reject • Full document ${isLive ? '• Live' : '• Demo'}`} onMenu={() => setOpen(v => !v)} actions={<motion.button whileHover={{ scale:1.03 }} whileTap={{ scale:0.97 }} className="admin-primary-btn" onClick={() => setShowForm(true)} style={{ borderRadius:0, border:'1.5px solid #f99652' }}><span className="material-icons" style={{ fontSize:18 }}>person_add</span> New Application</motion.button>} />
      <PageMotion className="admin-content">
        {!isLive && !loading && <div className="admin-alert error" style={{ borderRadius:0 }}>Demo data — login as <strong>JandJ0001</strong> to load live applications, edit, approve/reject and view documents.</div>}

        <div className="admin-chart-grid cols-2" style={{ marginBottom:14 }}>
          <motion.div className="admin-card admin-card--glass" initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.06 }}>
            <div className="admin-card-header"><h2>Status breakdown</h2><p>submitted / approved / rejected</p></div>
            <div className="admin-card-body"><div className="admin-chart-wrap sm"><Donut data={statusData.length ? statusData : [{ name:'None', value:1 }]} /></div></div>
          </motion.div>
          <motion.div className="admin-card admin-card--glass" initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.10 }}>
            <div className="admin-card-header"><h2>By training type</h2></div>
            <div className="admin-card-body"><div className="admin-chart-wrap sm"><BarSimple data={typeData.length ? typeData : [{ name:'None', value:1 }]} color="#0f5132" /></div></div>
          </motion.div>
        </div>

        <div className="admin-card" style={{ marginBottom:14 }}>
          <div className="admin-card-body" style={{ display:'flex', gap:10, flexWrap:'wrap', alignItems:'center' }}>
            <label className="admin-search" style={{ minWidth:260 }}><span className="material-icons" style={{ fontSize:18, color:'#9aa1b1' }}>search</span><input placeholder="Search application #, name, phone, email…" value={q} onChange={e => setQ(e.target.value)} /></label>
            <select className="admin-filter" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option value="all">All statuses</option><option value="draft">Draft</option><option value="submitted">Submitted</option><option value="approved">Approved</option><option value="rejected">Rejected</option>
            </select>
            <button className="admin-btn" style={{ borderRadius:0 }} onClick={() => loadList()} disabled={loading}>{loading ? 'Loading…' : 'Refresh'}</button>
            <span style={{ marginLeft:'auto', fontSize:12, color:'#6b7280' }}>Model: <code style={{ fontSize:11 }}>config.StudentApplication</code> • API <code style={{ fontSize:11 }}>/api/admin/cms/students/</code></span>
          </div>
        </div>

        <div className="admin-card">
          <div className="admin-card-header"><h2>Registrations — tabular</h2><p>View full document • Edit • Approve / Reject • Delete</p></div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Preview</th><th>Application #</th><th>Student</th><th>Training</th><th>Cost</th><th>Status</th><th>Submitted</th><th></th></tr></thead>
              <tbody>
                {loading && <tr><td colSpan={8} style={{ textAlign:'center', padding:22, color:'#6b7280' }}>Loading live applications…</td></tr>}
                {!loading && filtered.map((r, i) => {
                  const photo = r.passport_photo || r.photo || r.image
                  return (
                    <motion.tr key={r.id} initial={{ opacity:0, y:6 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.05 + i * 0.01 }} whileHover={{ backgroundColor:'#fdfdfd' }}>
                      <td>
                        <div style={{ width:48, height:48, borderRadius:0, overflow:'hidden', border:'1.5px solid #f99652', background:'#fff', display:'grid', placeItems:'center' }}>
                          {photo ? <img src={photo} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : <span className="material-icons" style={{ fontSize:20, color:'#cbd0d8' }}>account_circle</span>}
                        </div>
                      </td>
                      <td style={{ fontFamily:'monospace', fontWeight:700, fontSize:12 }}>{r.application_number}</td>
                      <td>
                        <div style={{ fontWeight:700 }}>{r.surname}, {r.other_names}</div>
                        <div style={{ fontSize:11, color:'#6b7280' }}>{r.phone_numbers || r.phone} • {r.gender} • {r.date_of_birth || r.dob}</div>
                        {r.email && <div style={{ fontSize:11, color:'#6b7280' }}>{r.email}</div>}
                      </td>
                      <td><div style={{ fontWeight:600 }}>{r.training_type}</div><div style={{ fontSize:11, color:'#6b7280' }}>{r.training_duration}</div></td>
                      <td>SLe {r.cost}</td>
                      <td><Badge tone={STATUS_TONE[r.status] || 'neutral'}>{r.status}</Badge></td>
                      <td style={{ fontSize:12, color:'#6b7280' }}>{(r.submitted_at || r.created_at || '').slice(0, 10)}</td>
                      <td>
                        <div className="admin-actions-row" style={{ flexWrap:'wrap' }}>
                          <button className="admin-btn-sm" onClick={() => openView(r)} style={{ borderRadius:0 }}>View</button>
                          <button className="admin-btn-sm" onClick={() => { openView(r); openEdit(r) }} style={{ borderRadius:0 }}>Edit</button>
                          {r.status === 'submitted' && <>
                            <button className="admin-btn-sm primary" onClick={() => setConfirmStatus({ id:r.id, status:'approved' })} style={{ borderRadius:0 }}>Approve</button>
                            <button className="admin-btn-sm danger" onClick={() => setConfirmStatus({ id:r.id, status:'rejected' })} style={{ borderRadius:0 }}>Reject</button>
                          </>}
                          {(r.status === 'approved' || r.status === 'rejected') && <button className="admin-btn-sm" onClick={() => setConfirmStatus({ id:r.id, status:'submitted' })} style={{ borderRadius:0 }}>Reopen</button>}
                        </div>
                      </td>
                    </motion.tr>
                  )
                })}
                {!loading && !filtered.length && <tr><td colSpan={8} style={{ textAlign:'center', padding:22, color:'#6b7280' }}>No applications</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        {/* ——— View / full detail + document ——— */}
        <AnimatePresence>{detail && (
          <motion.div className="admin-card" initial={{ opacity:0, y:10, scale:0.98 }} animate={{ opacity:1, y:0, scale:1 }} exit={{ opacity:0 }} style={{ marginTop:16, borderRadius:0, border:'1.5px solid #f99652' }}>
            <div className="admin-card-header">
              <div>
                <h2>{detail.application_number} — {detail.surname}, {detail.other_names}</h2>
                <p>{detail.training_type} • {detail.training_duration} • SLe {detail.cost} • <Badge tone={STATUS_TONE[detail.status] || 'neutral'}>{detail.status}</Badge> {detailLoading && <span style={{ fontSize:11, color:'#9aa1b1' }}>Refreshing…</span>}</p>
              </div>
              <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
                <button className="admin-btn primary" onClick={openDocument} style={{ borderRadius:0 }}>Full document</button>
                <button className="admin-btn" onClick={() => openEdit(detail)} style={{ borderRadius:0 }}>Edit</button>
                <button className="admin-btn" onClick={() => { setDetail(null); setSelectedId(null); setShowDoc(false); setDocHtml('') }} style={{ borderRadius:0 }}>Close</button>
              </div>
            </div>
            <div className="admin-card-body" style={{ display:'grid', gridTemplateColumns:'220px 1fr', gap:16 }}>
              <div style={{ display:'grid', gap:8, fontSize:13, alignContent:'start' }}>
                <div style={{ width:'100%', aspectRatio:'3/4', maxHeight:260, borderRadius:0, overflow:'hidden', border:'1.5px solid #f99652', background:'#fff', display:'grid', placeItems:'center' }}>
                  {dPhoto ? <img src={dPhoto} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : <span className="material-icons" style={{ fontSize:40, color:'#9aa1b1' }}>account_circle</span>}
                </div>
                <div><strong>Phone:</strong> {detail.phone_numbers || detail.phone || '—'}</div>
                <div><strong>Email:</strong> {detail.email || '—'}</div>
                <div><strong>DOB:</strong> {detail.date_of_birth || detail.dob || '—'} • <strong>Gender:</strong> {detail.gender || '—'}</div>
                <div><strong>Nationality:</strong> {detail.nationality || '—'}</div>
                <div><strong>Address:</strong> {detail.address || '—'}</div>
              </div>
              <div style={{ display:'grid', gap:10, fontSize:13, alignContent:'start' }}>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
                  <div><strong>Birth:</strong> {detail.birth_region || '—'} {detail.birth_city || ''}</div>
                  <div><strong>Marital:</strong> {detail.marital_status || '—'}</div>
                  <div><strong>Occupation:</strong> {detail.occupation || '—'}</div>
                  <div><strong>Temperament:</strong> {detail.temperament || '—'}</div>
                  <div><strong>Vehicle class:</strong> {detail.vehicle_class || '—'}</div>
                  <div><strong>Applicant choice:</strong> {detail.applicant_choice || '—'}</div>
                </div>
                {detail.health_explanation && <div><strong>Health note:</strong> {detail.health_explanation}</div>}
                <div style={{ display:'flex', gap:6, flexWrap:'wrap', fontSize:11 }}>
                  {[['Eyes', detail.eye_problem], ['Mental', detail.mental_illness], ['Severe', detail.severe_illness], ['Police invite', detail.invited_to_police], ['Arrested', detail.arrested_by_police], ['Detained', detail.detained], ['Charged', detail.charged_with_offence], ['Jailed', detail.jailed], ['Driven', detail.driven_before], ['Ready', detail.ready_to_start], ['Other class', detail.accepts_other_class]].map(([k, v]) => (
                    <span key={k} className={`admin-badge ${v ? 'warning' : 'neutral'}`}>{k}: {v ? 'Yes' : 'No'}</span>
                  ))}
                </div>
                <div style={{ display:'flex', gap:8, flexWrap:'wrap', marginTop:4 }}>
                  <button className="admin-btn primary" onClick={() => openDocument} style={{ borderRadius:0 }}>View full document</button>
                  {detail.status === 'submitted' && <>
                    <button className="admin-btn primary" onClick={() => setConfirmStatus({ id:detail.id, status:'approved' })} style={{ borderRadius:0 }}>Approve</button>
                    <button className="admin-btn danger" onClick={() => setConfirmStatus({ id:detail.id, status:'rejected' })} style={{ borderRadius:0 }}>Reject</button>
                  </>}
                  {(detail.status === 'approved' || detail.status === 'rejected') && <button className="admin-btn" onClick={() => setConfirmStatus({ id:detail.id, status:'submitted' })} style={{ borderRadius:0 }}>Reopen to submitted</button>}
                  <button className="admin-btn danger" onClick={() => setConfirmDelete(detail.id)} style={{ borderRadius:0 }}>Delete</button>
                </div>
                <div style={{ fontSize:11, color:'#9aa1b1' }}>Filed: {(detail.submitted_at || detail.created_at || '').slice(0, 10)} • Updated: {(detail.updated_at || '').slice(0, 10)} • API: <code style={{ fontSize:10 }}>{apiBase}/api/admin/cms/students/{detail.id}/</code></div>
              </div>
            </div>

            {/* inline document preview */}
            {showDoc && (
              <div style={{ borderTop:'1px solid #e6e8ec' }}>
                <div className="admin-card-header">
                  <div><h2>Official application document</h2><p>{detail.application_number} • Letterhead + photo + all sections</p></div>
                  <div style={{ display:'flex', gap:8 }}>
                    <button className="admin-btn" onClick={downloadDocument} disabled={!docHtml} style={{ borderRadius:0 }}>Download</button>
                    <a className="admin-btn" style={{ textDecoration:'none', borderRadius:0 }} href={`${apiBase}/django-admin/config/studentapplication/${detail.id}/change/`} target="_blank" rel="noreferrer">Django record</a>
                  </div>
                </div>
                <div className="admin-card-body">
                  {docLoading && <div style={{ padding:20, textAlign:'center', color:'#6b7280' }}>Loading official document…</div>}
                  {!docLoading && docHtml && <div style={{ border:'1px solid #d9dce1', background:'#fff', maxHeight:560, overflow:'auto' }} dangerouslySetInnerHTML={{ __html: docHtml }} />}
                  {!docLoading && !docHtml && <div style={{ padding:20, textAlign:'center', color:'#6b7280' }}>Document unavailable.</div>}
                </div>
              </div>
            )}
          </motion.div>
        )}</AnimatePresence>

        {/* New Registration */}
        <AdminModal open={showForm} onClose={() => setShowForm(false)} title="New Registration" subtitle="POST /api/cms/register/ — photo + progress" width="min(760px, 96vw)">
          <RegistrationForm onCancel={() => setShowForm(false)} onCreated={handleCreated} />
        </AdminModal>

        {/* Edit student — full form */}
        <AdminModal open={!!editing} onClose={() => { setEditing(null); setEditForm(null); setEditPhotoFile(null) }} title={`Edit — ${editing?.application_number || ''} ${editing ? `• ${editing.surname}, ${editing.other_names}` : ''}`} subtitle="PUT /api/admin/cms/students/<id>/ — all fields + passport photo" width="min(860px, 96vw)">
          {editForm && (
            <form onSubmit={saveEdit}>
              <div style={{ display:'grid', gridTemplateColumns:'140px 1fr', gap:16, padding:14, border:'1.5px dashed #f99652', borderRadius:0, background:'#fcfcfd', marginBottom:14 }}>
                <div style={{ width:130, height:150, borderRadius:0, overflow:'hidden', border:'1.5px solid #f99652', background:'#fff', display:'grid', placeItems:'center' }}>
                  {editPhotoPreview ? <img src={typeof editPhotoPreview === 'string' ? editPhotoPreview : URL.createObjectURL(editPhotoPreview)} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : <span className="material-icons" style={{ fontSize:36, color:'#9aa1b1' }}>account_circle</span>}
                </div>
                <div>
                  <h4 style={{ margin:'0 0 6px', fontSize:13 }}>Passport photo</h4>
                  <p style={{ margin:'0 0 8px', fontSize:11, color:'#6b7280' }}>JPG/PNG/WEBP ≤ 5 MB. Keep existing or upload a new one.</p>
                  <label className="admin-btn primary" style={{ cursor:'pointer', borderRadius:0 }}>Replace photo<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" style={{ display:'none' }} onChange={e => { const f = e.target.files?.[0]; if (f) { setEditPhotoFile(f); setEditPhotoPreview(URL.createObjectURL(f)) } }} /></label>
                  {editPhotoFile && <div style={{ fontSize:11, color:'#6b7280', marginTop:6 }}>Selected: {editPhotoFile.name}</div>}
                  {savingEdit && editProgress > 0 && <div style={{ marginTop:8 }}><div style={{ height:6, background:'#f2f3f5', overflow:'hidden', border:'1px solid #ffd7b8' }}><div style={{ width:`${editProgress}%`, height:'100%', background:'#f99652' }} /></div><small style={{ fontSize:11, color:'#6b7280' }}>{editProgress}% uploading…</small></div>}
                  {editErrors.passport_photo && <div style={{ color:'#b42318', fontSize:11, marginTop:6 }}>{editErrors.passport_photo}</div>}
                </div>
              </div>

              <h4 style={{ margin:'0 0 8px', fontSize:13 }}>Status</h4>
              <div className="admin-form-grid" style={{ marginBottom:12 }}>
                <Field label="Status">
                  <select value={editForm.status} onChange={e => setEF('status', e.target.value)}>
                    <option value="draft">Draft</option><option value="submitted">Submitted</option><option value="approved">Approved</option><option value="rejected">Rejected</option>
                  </select>
                </Field>
              </div>

              <h4 style={{ margin:'0 0 8px', fontSize:13 }}>Personal</h4>
              <div className="admin-form-grid">
                <Field label="Surname *">{<input value={editForm.surname} onChange={e => setEF('surname', e.target.value)} />}{editErrors.surname && <small style={{ color:'#b42318', fontSize:11 }}>{editErrors.surname}</small>}</Field>
                <Field label="Other names *">{<input value={editForm.other_names} onChange={e => setEF('other_names', e.target.value)} />}{editErrors.other_names && <small style={{ color:'#b42318', fontSize:11 }}>{editErrors.other_names}</small>}</Field>
                <Field label="Gender *">
                  <select value={editForm.gender} onChange={e => setEF('gender', e.target.value)}><option value="">Select</option><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option></select>
                  {editErrors.gender && <small style={{ color:'#b42318', fontSize:11 }}>{editErrors.gender}</small>}
                </Field>
                <Field label="Date of birth *">{<input type="date" value={editForm.date_of_birth} onChange={e => setEF('date_of_birth', e.target.value)} />}{editErrors.date_of_birth && <small style={{ color:'#b42318', fontSize:11 }}>{editErrors.date_of_birth}</small>}</Field>
                <Field label="Nationality *">
                  <select value={editForm.nationality} onChange={e => setEF('nationality', e.target.value)}><option value="">Select</option>{countries.map(c => <option key={c.name} value={c.name}>{c.flag} {c.name}</option>)}</select>
                  {editErrors.nationality && <small style={{ color:'#b42318', fontSize:11 }}>{editErrors.nationality}</small>}
                </Field>
                <Field label="Marital status">
                  <select value={editForm.marital_status} onChange={e => setEF('marital_status', e.target.value)}><option value="">—</option><option>Single</option><option>Married</option><option>Separated</option><option>Divorced</option><option>Widowed</option></select>
                </Field>
                <Field label="Region"><input value={editForm.birth_region} onChange={e => setEF('birth_region', e.target.value)} /></Field>
                <Field label="City"><input value={editForm.birth_city} onChange={e => setEF('birth_city', e.target.value)} /></Field>
                <Field label="Address *" span><textarea value={editForm.address} onChange={e => setEF('address', e.target.value)} rows={2} />{editErrors.address && <small style={{ color:'#b42318', fontSize:11 }}>{editErrors.address}</small>}</Field>
                <Field label="Phone *">{<input value={editForm.phone_numbers} onChange={e => setEF('phone_numbers', e.target.value)} />}{editErrors.phone_numbers && <small style={{ color:'#b42318', fontSize:11 }}>{editErrors.phone_numbers}</small>}</Field>
                <Field label="Email"><input type="email" value={editForm.email} onChange={e => setEF('email', e.target.value)} />{editErrors.email && <small style={{ color:'#b42318', fontSize:11 }}>{editErrors.email}</small>}</Field>
                <Field label="Occupation"><input value={editForm.occupation} onChange={e => setEF('occupation', e.target.value)} /></Field>
              </div>

              <h4 style={{ margin:'14px 0 8px', fontSize:13 }}>Health & character</h4>
              <div className="admin-form-grid">
                {[['eye_problem', 'Eye problem'], ['mental_illness', 'Mental illness'], ['severe_illness', 'Severe illness'], ['invited_to_police', 'Invited to police'], ['arrested_by_police', 'Arrested'], ['detained', 'Detained'], ['charged_with_offence', 'Charged'], ['jailed', 'Jailed'], ['driven_before', 'Driven before'], ['ready_to_start', 'Ready to start'], ['accepts_other_class', 'Accepts other class']].map(([k, label]) => (
                  <label key={k} style={{ display:'flex', gap:8, alignItems:'center', fontSize:12, border:'1px solid #e6e8ec', borderRadius:0, padding:'8px 10px', background: editForm[k] ? '#fff7ed' : '#fff' }}>
                    <input type="checkbox" checked={!!editForm[k]} onChange={e => setEF(k, e.target.checked)} /> {label}
                  </label>
                ))}
                <Field label="Temperament"><input value={editForm.temperament} onChange={e => setEF('temperament', e.target.value)} /></Field>
                <Field label="Vehicle class">
                  <select value={editForm.vehicle_class} onChange={e => setEF('vehicle_class', e.target.value)}><option value="">—</option><option>A</option><option>B</option><option>C</option><option>D</option><option>E</option><option>F</option></select>
                </Field>
                <Field label="Health explanation" span><textarea value={editForm.health_explanation} onChange={e => setEF('health_explanation', e.target.value)} rows={2} /></Field>
              </div>

              <h4 style={{ margin:'14px 0 8px', fontSize:13 }}>Training</h4>
              <div className="admin-form-grid">
                <Field label="Training type *">
                  <select value={editForm.training_type} onChange={e => setEF('training_type', e.target.value)}><option value="">Select</option>{courses.map(c => <option key={c.title} value={c.title}>{c.title}</option>)}</select>
                  {editErrors.training_type && <small style={{ color:'#b42318', fontSize:11 }}>{editErrors.training_type}</small>}
                </Field>
                <Field label="Duration *"><input value={editForm.training_duration} onChange={e => setEF('training_duration', e.target.value)} />{editErrors.training_duration && <small style={{ color:'#b42318', fontSize:11 }}>{editErrors.training_duration}</small>}</Field>
                <Field label="Cost (SLe)"><input value={editForm.cost} onChange={e => setEF('cost', e.target.value)} />{editErrors.cost && <small style={{ color:'#b42318', fontSize:11 }}>{editErrors.cost}</small>}</Field>
                <Field label="Applicant choice"><input value={editForm.applicant_choice} onChange={e => setEF('applicant_choice', e.target.value)} /></Field>
              </div>
              {editErrors.non_field || editErrors.__all__ ? <div className="admin-alert error" style={{ marginTop:10 }}>{editErrors.non_field || editErrors.__all__}</div> : null}

              <div className="admin-form-actions">
                <button type="button" className="admin-btn" onClick={() => { setEditing(null); setEditForm(null) }} style={{ borderRadius:0 }}>Cancel</button>
                <button type="submit" className="admin-btn primary" disabled={savingEdit} style={{ borderRadius:0 }}>{savingEdit ? `Saving ${editProgress || ''}…` : 'Save changes'}</button>
              </div>
            </form>
          )}
        </AdminModal>

        <AdminModal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Confirm delete" subtitle={`DELETE /api/admin/cms/students/${confirmDelete || ''}/`}>
          <p style={{ fontSize:13, color:'#475467' }}>Are you sure you want to delete this application? This cannot be undone.</p>
          <div style={{ display:'flex', gap:8, justifyContent:'flex-end', marginTop:12 }}>
            <button className="admin-btn" style={{ borderRadius:0 }} onClick={() => setConfirmDelete(null)}>Cancel</button>
            <button className="admin-btn primary" style={{ borderRadius:0, background:'#b42318', borderColor:'#b42318' }} onClick={doDelete} disabled={acting}>{acting ? 'Deleting…' : 'Yes, delete'}</button>
          </div>
        </AdminModal>

        <AdminModal open={!!confirmStatus} onClose={() => setConfirmStatus(null)} title={confirmStatus?.status === 'approved' ? 'Approve application' : confirmStatus?.status === 'rejected' ? 'Reject application' : 'Change status'} subtitle={`POST /api/admin/cms/students/${confirmStatus?.id || ''}/status/`}>
          <p style={{ fontSize:13, color:'#475467' }}>Change status to <strong>{confirmStatus?.status}</strong>? {confirmStatus?.status === 'approved' || confirmStatus?.status === 'rejected' ? 'The student will be notified by email if an address is on file.' : ''}</p>
          <div style={{ display:'flex', gap:8, justifyContent:'flex-end', marginTop:12 }}>
            <button className="admin-btn" style={{ borderRadius:0 }} onClick={() => setConfirmStatus(null)}>Cancel</button>
            <button className="admin-btn primary" style={{ borderRadius:0, background: confirmStatus?.status === 'rejected' ? '#b42318' : undefined, borderColor: confirmStatus?.status === 'rejected' ? '#b42318' : undefined }} onClick={() => updateStatus(confirmStatus.id, confirmStatus.status)} disabled={acting}>{acting ? 'Saving…' : (confirmStatus?.status === 'approved' ? 'Approve' : confirmStatus?.status === 'rejected' ? 'Reject' : 'Save')}</button>
          </div>
        </AdminModal>

        <FeedbackModal open={feedback.open} type={feedback.type} title={feedback.title} message={feedback.message} onClose={() => setFeedback({ ...feedback, open:false })} />
      </PageMotion>
    </>
  )
}
