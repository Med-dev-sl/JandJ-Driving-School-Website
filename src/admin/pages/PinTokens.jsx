import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import Topbar from '../components/Topbar'
import { Badge } from '../components/DataTable'
import { api } from '../api/client'
import { PageMotion } from '../components/Motion'
import { Donut } from '../components/Charts'
import AdminModal from '../components/AdminModal'
import FeedbackModal from '../components/FeedbackModal'

function copyText(text, onOk, onFail) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(onOk).catch(onFail)
  } else {
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
      onOk()
    } catch { onFail() }
  }
}

export default function PinTokens(){
  const { setOpen } = useOutletContext()
  const [pins, setPins] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [showForm, setShowForm] = useState(false)
  const [genForm, setGenForm] = useState({ quantity:'50', purpose:'', expires_in_days:'' })
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState({open:false, type:'success', title:'', message:''})
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [confirmStatus, setConfirmStatus] = useState(null)
  const [assigning, setAssigning] = useState(null)
  const [assignName, setAssignName] = useState('')
  const [selectedIds, setSelectedIds] = useState([])

  const load = async ()=>{
    setLoading(true)
    try{
      const params = new URLSearchParams()
      if(filterStatus !== 'all') params.append('status', filterStatus)
      if(q) params.append('q', q)
      const qs = params.toString()
      const data = await api.get(`/api/admin/cms/pins/${qs ? `?${qs}` : ''}`)
      if(data?.ok){
        setPins(data.items || [])
        setTotal(data.count ?? (data.items || []).length)
      }
    }catch(e){
      setFeedback({ open:true, type:'error', title:'Load failed', message: e.message || 'Could not load PINs. Login as staff.' })
    }finally{
      setLoading(false)
    }
  }
  useEffect(()=>{ load() }, [])
  useEffect(()=>{
    const t = setTimeout(()=> load(), 350)
    return ()=> clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, filterStatus])

  const counts = useMemo(()=>{
    const m = { unused:0, used:0, expired:0 }
    pins.forEach(p=>{
      if(p.is_expired && p.status !== 'used') m.expired += 1
      else m[p.status] = (m[p.status] || 0) + 1
    })
    return m
  }, [pins])
  const statusData = useMemo(()=>[
    { name:'Unused', value: counts.unused || 0 },
    { name:'Used', value: counts.used || 0 },
    { name:'Expired', value: counts.expired || 0 },
  ].filter(d=> d.value > 0), [counts])

  const onGenerate = async (e)=>{
    e.preventDefault()
    const qty = parseInt(genForm.quantity, 10)
    if(!qty || qty < 1 || qty > 1000){
      setFeedback({ open:true, type:'error', title:'Invalid quantity', message:'Enter a number between 1 and 1000.' })
      return
    }
    setSaving(true)
    try{
      const payload = { quantity: qty, purpose: genForm.purpose.trim() }
      if(genForm.expires_in_days !== '' && genForm.expires_in_days != null){
        payload.expires_in_days = parseInt(genForm.expires_in_days, 10) || 0
      }
      const data = await api.post('/api/admin/cms/pins/', payload)
      setFeedback({ open:true, type:'success', title:`${data.count} PINs generated`, message: data.items?.map(x=> x.code).slice(0,10).join(', ') + (data.count > 10 ? ` … +${data.count - 10} more` : '') })
      setShowForm(false)
      setGenForm({ quantity:'50', purpose:'', expires_in_days:'' })
      await load()
    }catch(err){
      setFeedback({ open:true, type:'error', title:'Generate failed', message: err.message || 'Could not generate PINs.' })
    }finally{ setSaving(false) }
  }

  const setStatus = async (id, status)=>{
    setSaving(true)
    try{
      await api.patch(`/api/admin/cms/pins/${id}/`, { status })
      setRows(id, { status })
      setFeedback({ open:true, type:'success', title: status === 'used' ? 'Marked used' : 'Reopened', message:`PIN ${status} — live` })
    }catch(err){
      setFeedback({ open:true, type:'error', title:'Update failed', message: err.message || 'Could not update PIN.' })
    }finally{ setSaving(false); setConfirmStatus(null) }
  }
  const setRows = (id, patch)=> setPins(rs=> rs.map(r=> r.id===id ? { ...r, ...patch } : r))

  const saveAssign = async (e)=>{
    e.preventDefault()
    if(!assigning) return
    setSaving(true)
    try{
      const data = await api.patch(`/api/admin/cms/pins/${assigning.id}/`, { assigned_to: assignName })
      const item = data?.item || { assigned_to: assignName }
      setPins(rs=> rs.map(r=> r.id===assigning.id ? { ...r, ...item } : r))
      setAssigning(null); setAssignName('')
      setFeedback({ open:true, type:'success', title:'Assigned', message:'PIN assignee saved.' })
    }catch(err){
      setFeedback({ open:true, type:'error', title:'Assign failed', message: err.message || 'Could not save assignee.' })
    }finally{ setSaving(false) }
  }

  const doDelete = async ()=>{
    if(!confirmDelete) return
    const ids = Array.isArray(confirmDelete) ? confirmDelete : [confirmDelete]
    setSaving(true)
    try{
      for(const id of ids){
        await api.del(`/api/admin/cms/pins/${id}/`)
      }
      setPins(rs=> rs.filter(r=> !ids.includes(r.id)))
      setSelectedIds(ss=> ss.filter(id=> !ids.includes(id)))
      setFeedback({ open:true, type:'success', title:'Deleted', message:`${ids.length} PIN${ids.length>1?'s':''} deleted.` })
    }catch(err){
      setFeedback({ open:true, type:'error', title:'Delete failed', message: err.message || 'Could not delete.' })
    }finally{ setSaving(false); setConfirmDelete(null) }
  }

  const copyCodes = (list, label)=>{
    if(!list.length){
      setFeedback({ open:true, type:'error', title:'Nothing to copy', message:'No PINs in this selection.' })
      return
    }
    copyText(list.map(p=> p.code).join('\n'),
      ()=> setFeedback({ open:true, type:'success', title:'Copied', message:`${list.length} ${label} copied to clipboard.` }),
      ()=> setFeedback({ open:true, type:'error', title:'Copy failed', message:'Clipboard blocked — select and copy manually.' }))
  }

  const downloadCSV = (list)=>{
    if(!list.length){
      setFeedback({ open:true, type:'error', title:'Nothing to export', message:'No PINs in this selection.' })
      return
    }
    const rows = [['code','purpose','status','assigned_to','used_by','expires_at','created_at'],
      ...list.map(p=> [p.code, p.purpose||'', p.status, p.assigned_to||'', p.used_by||'', p.expires_at||'', (p.created_at||'').slice(0,10)])]
    const csv = rows.map(r=> r.map(c=> `"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type:'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `jandj-pins-${new Date().toISOString().slice(0,10)}.csv`
    document.body.appendChild(a); a.click(); a.remove()
    setTimeout(()=> URL.revokeObjectURL(url), 2000)
    setFeedback({ open:true, type:'success', title:'CSV downloaded', message:`${list.length} PINs exported.` })
  }

  const toggleSelect = (id)=> setSelectedIds(ss=> ss.includes(id) ? ss.filter(x=> x!==id) : [...ss, id])
  const toggleAll = ()=> setSelectedIds(ss=> ss.length === pins.length ? [] : pins.map(p=> p.id))
  const selectedPins = pins.filter(p=> selectedIds.includes(p.id))
  const unusedPins = pins.filter(p=> p.status === 'unused' && !p.is_expired)

  return (
    <>
      <Topbar title="PIN Tokens" subtitle={`${total} codes • 12-char alphanumeric generation for portal access`} onMenu={()=> setOpen(v=>!v)} actions={
        <motion.button whileHover={{scale:1.03}} whileTap={{scale:0.97}} className="admin-primary-btn" onClick={()=> setShowForm(true)} style={{borderRadius:0, border:'1.5px solid #f99652'}}>
          <span className="material-icons" style={{fontSize:18}}>add</span> Generate PINs
        </motion.button>
      } />
      <PageMotion className="admin-content">
        <div className="admin-stats-grid" style={{gridTemplateColumns:'repeat(4,1fr)'}}>
          <motion.div className="admin-stat-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}}><div className="admin-stat-head"><span className="admin-stat-label">Total</span><span className="admin-stat-icon" style={{background:'#f99652'}}><span className="material-icons" style={{fontSize:18}}>pin</span></span></div><div className="admin-stat-value">{total}</div><div style={{fontSize:11,color:'#9aa1b1'}}>All codes</div></motion.div>
          <motion.div className="admin-stat-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.06}}><div className="admin-stat-head"><span className="admin-stat-label">Unused</span><span className="admin-stat-icon" style={{background:'#0f5132'}}><span className="material-icons" style={{fontSize:18}}>fiber_new</span></span></div><div className="admin-stat-value">{counts.unused}</div><div style={{fontSize:11,color:'#9aa1b1'}}>Ready to hand out</div></motion.div>
          <motion.div className="admin-stat-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.12}}><div className="admin-stat-head"><span className="admin-stat-label">Used</span><span className="admin-stat-icon" style={{background:'#7c3aed'}}><span className="material-icons" style={{fontSize:18}}>task_alt</span></span></div><div className="admin-stat-value">{counts.used}</div><div style={{fontSize:11,color:'#9aa1b1'}}>Redeemed</div></motion.div>
          <motion.div className="admin-stat-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.18}}><div className="admin-stat-head"><span className="admin-stat-label">Expired</span><span className="admin-stat-icon" style={{background:'#964905'}}><span className="material-icons" style={{fontSize:18}}>timer_off</span></span></div><div className="admin-stat-value">{counts.expired}</div><div style={{fontSize:11,color:'#9aa1b1'}}>Past expiry</div></motion.div>
        </div>

        <div className="admin-chart-grid cols-2" style={{marginBottom:14}}>
          <motion.div className="admin-card admin-card--glass" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.08}}>
            <div className="admin-card-header"><div><h2>By status</h2><p>unused / used / expired</p></div></div>
            <div className="admin-card-body"><div className="admin-chart-wrap sm"><Donut data={statusData.length ? statusData : [{name:'None',value:1}]} /></div></div>
          </motion.div>
          <motion.div className="admin-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.12}}>
            <div className="admin-card-header"><div><h2>Distribute</h2><p>Copy or export unused codes</p></div></div>
            <div className="admin-card-body" style={{display:'grid', gap:8}}>
              <div style={{display:'flex', gap:8, flexWrap:'wrap'}}>
                <button className="admin-btn" style={{borderRadius:0}} onClick={()=> copyCodes(unusedPins, 'unused PINs')}>Copy all unused</button>
                <button className="admin-btn" style={{borderRadius:0}} onClick={()=> downloadCSV(unusedPins)}>Export unused CSV</button>
              </div>
              {selectedIds.length > 0 && (
                <div style={{display:'flex', gap:8, flexWrap:'wrap', alignItems:'center'}}>
                  <span style={{fontSize:12, color:'#6b7280'}}>{selectedIds.length} selected</span>
                  <button className="admin-btn" style={{borderRadius:0}} onClick={()=> copyCodes(selectedPins, 'selected PINs')}>Copy selected</button>
                  <button className="admin-btn" style={{borderRadius:0}} onClick={()=> downloadCSV(selectedPins)}>Export selected CSV</button>
                  <button className="admin-btn danger" style={{borderRadius:0}} onClick={()=> setConfirmDelete(selectedIds)}>Delete selected</button>
                </div>
              )}
              <p style={{fontSize:11, color:'#9aa1b1', margin:0}}>12-char alphanumeric (A-Z, 0-9). Generated only — never edited. Used tokens tracked with assignee & timestamp.</p>
            </div>
          </motion.div>
        </div>

        <div className="admin-card" style={{marginBottom:14}}>
          <div className="admin-card-body" style={{display:'flex', gap:10, flexWrap:'wrap', alignItems:'center'}}>
            <label className="admin-search" style={{minWidth:240}}><span className="material-icons" style={{fontSize:18, color:'#9aa1b1'}}>search</span><input placeholder="Search code, purpose, assignee…" value={q} onChange={e=>setQ(e.target.value)} /></label>
            <select className="admin-filter" value={filterStatus} onChange={e=>setFilterStatus(e.target.value)}>
              <option value="all">All statuses</option><option value="unused">Unused</option><option value="used">Used</option>
            </select>
            <button className="admin-btn" style={{borderRadius:0}} onClick={load} disabled={loading}>{loading ? 'Loading…' : 'Refresh'}</button>
            <span style={{marginLeft:'auto', fontSize:12, color:'#6b7280'}}>Model: <code style={{fontSize:11}}>cms.PinToken</code> • API <code style={{fontSize:11}}>/api/admin/cms/pins/</code></span>
          </div>
        </div>

        <div className="admin-card">
          <div className="admin-card-header"><div><h2>PINs — tabular</h2><p>Tick rows for bulk copy / export / delete</p></div></div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th><input type="checkbox" checked={pins.length > 0 && selectedIds.length === pins.length} onChange={toggleAll} aria-label="Select all" /></th><th>Code</th><th>Purpose</th><th>Status</th><th>Assigned to</th><th>Used by</th><th>Expires</th><th>Created</th><th></th></tr></thead>
              <tbody>
                {loading && <tr><td colSpan={8} style={{textAlign:'center', padding:22, color:'#6b7280'}}>Loading PINs…</td></tr>}
                {!loading && pins.map((p,i)=>(
                  <motion.tr key={p.id} initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{delay:0.05+i*0.01}} style={{background: selectedIds.includes(p.id) ? '#fff7ed' : undefined}}>
                    <td><input type="checkbox" checked={selectedIds.includes(p.id)} onChange={()=>toggleSelect(p.id)} aria-label={`Select ${p.code}`} /></td>
                    <td style={{fontFamily:'monospace', fontWeight:800, fontSize:15, letterSpacing:2}}>{p.code}</td>
                    <td style={{fontSize:12}}>{p.purpose || '—'}</td>
                    <td>{p.is_expired && p.status !== 'used' ? <Badge tone="danger">Expired</Badge> : <Badge tone={p.status === 'used' ? 'success' : 'warning'}>{p.status}</Badge>}</td>
                    <td style={{fontSize:12}}>{p.assigned_to || '—'}</td>
                    <td style={{fontSize:12, color:'#6b7280'}}>{p.used_by || '—'}</td>
                    <td style={{fontSize:12, color:'#6b7280'}}>{(p.expires_at || '').slice(0,10) || '—'}</td>
                    <td style={{fontSize:12, color:'#6b7280'}}>{(p.created_at || '').slice(0,10)}</td>
                    <td>
                      <div className="admin-actions-row" style={{flexWrap:'wrap'}}>
                        <button className="admin-btn-sm" style={{borderRadius:0}} onClick={()=> copyCodes([p], `PIN ${p.code}`)}>Copy</button>
                        <button className="admin-btn-sm" style={{borderRadius:0}} onClick={()=>{ setAssigning(p); setAssignName(p.assigned_to || '') }}>Assign</button>
                        {p.status === 'unused'
                          ? <button className="admin-btn-sm primary" style={{borderRadius:0}} onClick={()=> setConfirmStatus({id:p.id, status:'used'})}>Mark used</button>
                          : <button className="admin-btn-sm" style={{borderRadius:0}} onClick={()=> setConfirmStatus({id:p.id, status:'unused'})}>Reopen</button>}
                        <button className="admin-btn-sm danger" style={{borderRadius:0}} onClick={()=> setConfirmDelete(p.id)}>Delete</button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
                {!loading && !pins.length && <tr><td colSpan={8} style={{textAlign:'center', padding:22, color:'#6b7280'}}>No PINs yet — generate your first batch.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        {/* Generate modal */}
        <AdminModal open={showForm} onClose={()=> setShowForm(false)} title="Generate PINs" subtitle="POST /api/admin/cms/pins/ — unique 4-digit codes, Cloudinary-free">
          <form onSubmit={onGenerate}>
            <div className="admin-form-grid">
              <div className="admin-field"><label>Quantity (1–1000) *</label><input type="number" min="1" max="1000" required value={genForm.quantity} onChange={e=> setGenForm({...genForm, quantity:e.target.value})} placeholder="50" /></div>
              <div className="admin-field"><label>Expires in (days, optional)</label><input type="number" min="0" value={genForm.expires_in_days} onChange={e=> setGenForm({...genForm, expires_in_days:e.target.value})} placeholder="No expiry" /></div>
              <div className="admin-field" style={{gridColumn:'1 / -1'}}><label>Purpose / batch label</label><input value={genForm.purpose} onChange={e=> setGenForm({...genForm, purpose:e.target.value})} placeholder="e.g. Sept intake" maxLength={120} /></div>
            </div>
            <div className="admin-form-actions">
              <button type="button" className="admin-btn" style={{borderRadius:0}} onClick={()=> setShowForm(false)}>Cancel</button>
              <button type="submit" className="admin-btn primary" style={{borderRadius:0}} disabled={saving}>{saving ? 'Generating…' : 'Generate'}</button>
            </div>
          </form>
        </AdminModal>

        {/* Assign modal */}
        <AdminModal open={!!assigning} onClose={()=> { setAssigning(null); setAssignName('') }} title={`Assign PIN ${assigning?.code || ''}`} subtitle={`PATCH /api/admin/cms/pins/${assigning?.id || ''}/`}>
          <form onSubmit={saveAssign}>
            <div className="admin-field"><label>Assigned to (name or application #)</label><input value={assignName} onChange={e=> setAssignName(e.target.value)} placeholder="e.g. Fatmata Sesay" maxLength={200} autoFocus /></div>
            <div className="admin-form-actions">
              <button type="button" className="admin-btn" style={{borderRadius:0}} onClick={()=> { setAssigning(null); setAssignName('') }}>Cancel</button>
              <button type="submit" className="admin-btn primary" style={{borderRadius:0}} disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
            </div>
          </form>
        </AdminModal>

        <AdminModal open={!!confirmDelete} onClose={()=> setConfirmDelete(null)} title="Confirm delete" subtitle="DELETE /api/admin/cms/pins/<id>/">
          <p style={{fontSize:13, color:'#475467'}}>Delete {Array.isArray(confirmDelete) ? `${confirmDelete.length} PINs` : 'this PIN'}? This cannot be undone.</p>
          <div style={{display:'flex', gap:8, justifyContent:'flex-end', marginTop:12}}>
            <button className="admin-btn" style={{borderRadius:0}} onClick={()=> setConfirmDelete(null)}>Cancel</button>
            <button className="admin-btn primary" style={{borderRadius:0, background:'#b42318', borderColor:'#b42318'}} onClick={doDelete} disabled={saving}>{saving ? 'Deleting…' : 'Yes, delete'}</button>
          </div>
        </AdminModal>

        <AdminModal open={!!confirmStatus} onClose={()=> setConfirmStatus(null)} title={confirmStatus?.status === 'used' ? 'Mark PIN used' : 'Reopen PIN'} subtitle={`PATCH /api/admin/cms/pins/${confirmStatus?.id || ''}/`}>
          <p style={{fontSize:13, color:'#475467'}}>Change status to <strong>{confirmStatus?.status}</strong>?</p>
          <div style={{display:'flex', gap:8, justifyContent:'flex-end', marginTop:12}}>
            <button className="admin-btn" style={{borderRadius:0}} onClick={()=> setConfirmStatus(null)}>Cancel</button>
            <button className="admin-btn primary" style={{borderRadius:0}} onClick={()=> setStatus(confirmStatus.id, confirmStatus.status)} disabled={saving}>{saving ? 'Saving…' : 'Confirm'}</button>
          </div>
        </AdminModal>

        <FeedbackModal open={feedback.open} type={feedback.type} title={feedback.title} message={feedback.message} onClose={()=> setFeedback({...feedback, open:false})} />
      </PageMotion>
    </>
  )
}
