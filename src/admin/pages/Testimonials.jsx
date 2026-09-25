import { motion, AnimatePresence } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Topbar from '../components/Topbar'
import { Donut, BarSimple } from '../components/Charts'
import { PageMotion } from '../components/Motion'
import { Badge } from '../components/DataTable'
import { api, safeGet, uploadWithProgress } from '../api/client'
import AdminModal from '../components/AdminModal'
import FeedbackModal from '../components/FeedbackModal'

export default function Testimonials() {
  const { setOpen } = useOutletContext()
  const [section, setSection] = useState({ label:'STUDENT SUCCESS', title:'Stories from Our Graduates', description:'Hear from students who passed with confidence.', is_active:true })
  const [items, setItems] = useState([
    { id:1, name:'Fatmata Sesay', program:'Comprehensive Mastery Graduate', quote:'The instructors were patient and built my confidence from zero. I passed first time!', initials:'FS', rating:5, order:0, is_active:true, photo:null },
    { id:2, name:'Alusine Kamara', program:'Foundations Program', quote:'Door-to-door pickup made it so convenient. Best decision!', initials:'AK', rating:5, order:1, is_active:true, photo:null },
  ])
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ name:'', program:'', quote:'', order:0, is_active:true, photo:null })
  const [photoFile, setPhotoFile] = useState(null)
  const [previewPhoto, setPreviewPhoto] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [progress, setProgress] = useState(0)
  const [loading, setLoading] = useState(true)
  const [feedback, setFeedback] = useState({ open:false, type:'success', title:'', message:'' })
  const [confirmDelete, setConfirmDelete] = useState(null)

  // ── load helpers ──
  const loadSection = async () => {
    try{
      const data = await api.get('/api/admin/cms/testimonial-section/')
      const sec = data?.section
      if(sec){
        setSection(s=>({ ...s, label: sec.label ?? s.label, title: sec.title ?? s.title, description: sec.description ?? s.description, is_active: sec.is_active ?? s.is_active }))
        return true
      }
    }catch(e){
      if(e.status && ![401,403,404].includes(e.status)) console.warn('[Testimonials] admin testimonial-section load', e.message)
    }
    return false
  }

  const loadItems = async () => {
    try{
      const data = await api.get('/api/admin/cms/testimonials/')
      if(data?.ok){
        if(data.section){
          setSection(s=>({ ...s, label: data.section.label ?? s.label, title: data.section.title ?? s.title, description: data.section.description ?? s.description, is_active: data.section.is_active ?? s.is_active }))
        }
        if(Array.isArray(data.items)){
          setItems(data.items.map((t,i)=>({ id:t.id||i, name:t.name, program:t.program, quote:t.quote, photo:t.photo, initials: t.name ? t.name.split(' ').map(p=>p[0]).join('').slice(0,2).toUpperCase() : '??', rating:5, order: t.order ?? i, is_active: t.is_active !== false })))
        }
        return true
      }
    }catch(e){
      if(e.status && ![401,403,404].includes(e.status)) console.warn('[Testimonials] admin testimonials load', e.message)
    }
    // fallback to public testimonials
    const d = await safeGet('/api/cms/testimonials/', null)
    if(d){
      if(d.label || d.title || d.description) setSection(s=>({ ...s, label: d.label||s.label, title: d.title||s.title, description: d.description||s.description }))
      if(d.items?.length) setItems(d.items.map((t,i)=>({ id:t.id||i, name:t.name, program:t.program, quote:t.quote, photo:t.photo, initials:t.initials||t.name?.slice(0,2).toUpperCase(), rating:t.rating||5, order:t.order ?? i, is_active:t.is_active!==false })))
    }
    return false
  }

  useEffect(()=>{
    let cancelled=false
    setLoading(true)
    Promise.all([loadSection(), loadItems()]).finally(()=>{
      if(!cancelled) setLoading(false)
    })
    return()=>{ cancelled=true }
  },[])

  const onSaveSection = async (e)=>{
    e.preventDefault()
    setSaving(true)
    try{
      const payload = { label: section.label||'', title: section.title||'', description: section.description||'', is_active: section.is_active }
      await api.post('/api/admin/cms/testimonial-section/', payload)
      setFeedback({ open:true, type:'success', title:'Header saved', message:'Testimonials header saved — live on frontend' })
      await loadSection()
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      setFeedback({ open:true, type:'error', title: isAuth ? 'Not staff' : 'Save failed', message: isAuth ? 'Not staff — login at /login/ to persist (demo fallback)' : (err.message || 'Save failed') })
    }finally{ setSaving(false) }
  }

  const openAdd = ()=>{
    setEditing(null)
    setForm({ name:'', program:'', quote:'', order: items.length, is_active:true, photo:null })
    setPhotoFile(null)
    setPreviewPhoto(null)
    setShowForm(true)
  }
  const openEdit = (it)=>{
    setEditing(it)
    setForm({ name:it.name, program:it.program, quote:it.quote, order:it.order, is_active:it.is_active, photo:it.photo })
    setPhotoFile(null)
    setPreviewPhoto(it.photo || null)
    setShowForm(true)
  }

  const onSaveItem = async (e)=>{
    e.preventDefault()
    if(!form.name || !form.quote){
      setFeedback({ open:true, type:'error', title:'Validation', message:'Name and quote are required' })
      return
    }
    setSaving(true); setProgress(0)
    try{
      const fd = new FormData()
      fd.append('name', form.name||'')
      fd.append('program', form.program||'')
      fd.append('quote', form.quote||'')
      fd.append('order', String(form.order ?? 0))
      fd.append('is_active', String(!!form.is_active))
      if(photoFile) fd.append('photo', photoFile)

      const path = editing ? `/api/admin/cms/testimonials/${editing.id}/` : '/api/admin/cms/testimonials/'
      const method = editing ? 'PUT' : 'POST'
      await uploadWithProgress(path, fd, setProgress, method)

      await loadItems()
      setShowForm(false)
      setEditing(null)
      setPhotoFile(null)
      setPreviewPhoto(null)
      setFeedback({ open:true, type:'success', title: editing ? 'Story updated' : 'Story created', message: editing ? 'Testimonial updated — live' : 'Testimonial added — live' })
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){
        // demo fallback to keep UX working when not staff
        if(editing){
          setItems(list=> list.map(x=> x.id===editing.id ? { ...x, ...form, photo: previewPhoto || form.photo } : x))
        } else {
          setItems(list=> [{ id: Date.now(), ...form, photo: previewPhoto || form.photo, initials: form.name.split(' ').map(p=>p[0]).join('').slice(0,2).toUpperCase(), rating:5 }, ...list])
        }
        setShowForm(false)
        setEditing(null)
        setPhotoFile(null)
        setPreviewPhoto(null)
        setFeedback({ open:true, type:'error', title:'Not staff — demo save', message:'Not staff — login at /login/ to persist (demo fallback). Saved locally.' })
      } else {
        setFeedback({ open:true, type:'error', title:'Save failed', message: err.message || 'Save failed' })
      }
    }finally{ setSaving(false); setProgress(0) }
  }

  const toggleActive = async (id)=>{
    const target = items.find(x=> x.id===id)
    if(!target) return
    const next = !target.is_active
    // optimistic
    setItems(l=> l.map(x=> x.id===id ? { ...x, is_active: next } : x))
    try{
      await api.put(`/api/admin/cms/testimonials/${id}/`, { is_active: next })
      setFeedback({ open:true, type:'success', title: next ? 'Activated' : 'Hidden', message: next ? 'Testimonial activated — live' : 'Testimonial hidden — live' })
      await loadItems()
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){
        setFeedback({ open:true, type:'error', title:'Toggled locally', message:'Toggled locally (demo) — login as staff to persist' })
      } else {
        // revert
        setItems(l=> l.map(x=> x.id===id ? { ...x, is_active: !next } : x))
        setFeedback({ open:true, type:'error', title:'Toggle failed', message: err.message || 'Toggle failed' })
      }
    }
  }

  const doDelete = async ()=>{
    if(!confirmDelete) return
    const id = confirmDelete
    // backup for revert
    const backup = items
    setItems(l=> l.filter(x=>x.id!==id))
    setSaving(true)
    try{
      await api.del(`/api/admin/cms/testimonials/${id}/`)
      setFeedback({ open:true, type:'success', title:'Deleted', message:'Testimonial deleted — live' })
      await loadItems()
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){
        setFeedback({ open:true, type:'error', title:'Deleted locally', message:'Deleted locally (demo) — login as staff to persist' })
      } else {
        setItems(backup)
        setFeedback({ open:true, type:'error', title:'Delete failed', message: err.message || 'Delete failed' })
      }
    }finally{ setSaving(false); setConfirmDelete(null) }
  }

  return (
    <>
      <Topbar title="Testimonials" subtitle={`${items.length} stories • Manage Student Success section`} onMenu={()=>setOpen(v=>!v)} actions={<motion.button whileHover={{scale:1.03}} whileTap={{scale:0.97}} className="admin-primary-btn" onClick={openAdd}><span className="material-icons" style={{fontSize:18}}>add</span> Add Story</motion.button>} />
      <PageMotion className="admin-content">
        {loading && <div style={{ fontSize:13, color:'#6b7280', marginBottom:10 }}>Loading live content…</div>}
        <div className="admin-chart-grid cols-2" style={{marginBottom:14}}>
          <motion.div className="admin-card admin-card--glass" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.06}}>
            <div className="admin-card-header"><h2>Active vs Hidden</h2><p>{items.filter(i=>i.is_active).length} active • {items.filter(i=>!i.is_active).length} hidden</p></div>
            <div className="admin-card-body"><div className="admin-chart-wrap sm"><Donut data={[{name:'Active', value: items.filter(i=>i.is_active).length || 1},{name:'Hidden', value: items.filter(i=>!i.is_active).length || 0}]} /></div></div>
          </motion.div>
          <motion.div className="admin-card admin-card--glass" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.10}}>
            <div className="admin-card-header"><h2>Programs</h2><p>Badge spread</p></div>
            <div className="admin-card-body"><div className="admin-chart-wrap sm"><BarSimple data={Object.entries(items.reduce((a,c)=>{a[c.program||'Other']=(a[c.program||'Other']||0)+1;return a},{})).map(([name,value])=>({name: name.slice(0,14), value}))} color="#7c3aed" /></div></div>
          </motion.div>
        </div>

        <div className="admin-card" style={{ marginBottom:16 }}>
          <div className="admin-card-header"><h2>Section header</h2><p>cms.TestimonialSection • Controls the heading above the cards • POST /api/admin/cms/testimonial-section/</p></div>
          <form onSubmit={onSaveSection} className="admin-card-body">
            <div className="admin-form-grid">
              <div className="admin-field"><label>Eyebrow label</label><input value={section.label} onChange={e=>setSection({...section, label:e.target.value})} placeholder="STUDENT SUCCESS" style={{borderRadius:0, border:'1.5px solid #e6e8ec'}} /></div>
              <div className="admin-field"><label>Title</label><input value={section.title} onChange={e=>setSection({...section, title:e.target.value})} placeholder="Stories from Our Graduates" style={{borderRadius:0, border:'1.5px solid #e6e8ec'}} /></div>
              <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Description</label><textarea value={section.description} onChange={e=>setSection({...section, description:e.target.value})} placeholder="Intro text above cards" style={{borderRadius:0, border:'1.5px solid #e6e8ec'}} /></div>
              <div className="admin-field"><label>Visible</label><select value={String(section.is_active)} onChange={e=>setSection({...section, is_active:e.target.value==='true'})} style={{borderRadius:0}}><option value="true">Visible</option><option value="false">Hidden</option></select></div>
            </div>
            <div className="admin-form-actions"><button className="admin-btn primary" type="submit" disabled={saving} style={{borderRadius:0, border:'1.5px solid #f99652'}}>{saving?'Saving…':'Save header'}</button><a href="/api/cms/testimonials/" target="_blank" rel="noreferrer" className="admin-btn" style={{ textDecoration:'none', borderRadius:0, border:'1.5px solid #e6e8ec' }}>View JSON</a></div>
          </form>
        </div>

        {/* Tabular view with preview column — photo renders */}
        <motion.div className="admin-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.14}}>
          <div className="admin-card-header"><h2>Stories ({items.length})</h2><p>Tabular view • Preview column with photo • is_active controls visibility • /api/admin/cms/testimonials/</p></div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Preview</th><th>Student</th><th>Quote</th><th>Order</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {items.sort((a,b)=>a.order-b.order).map((it, idx)=>(
                  <motion.tr key={it.id} initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{delay:0.16+idx*0.02}} whileHover={{ backgroundColor:'#fdfdfd' }}>
                    <td>
                      <div style={{ width:42, height:42, borderRadius:'50%', background:'#fff2e8', border:'1.5px solid #f99652', display:'grid', placeItems:'center', fontWeight:800, fontSize:12, overflow:'hidden' }}>
                        {it.photo ? <img src={it.photo} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : it.initials}
                      </div>
                    </td>
                    <td>
                      <div style={{ display:'flex', gap:10, alignItems:'center' }}>
                        <div><div style={{ fontWeight:700, fontSize:13 }}>{it.name}</div><div style={{ fontSize:11, color:'#6b7280' }}>{it.program || '—'}</div></div>
                      </div>
                    </td>
                    <td style={{ maxWidth:360 }}><div style={{ fontSize:12, color:'#344054', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }} title={it.quote}>{it.quote}</div></td>
                    <td><input type="number" value={it.order} onChange={e=> setItems(l=> l.map(x=> x.id===it.id ? { ...x, order: Number(e.target.value)} : x))} style={{ width:60, padding:'6px 8px', border:'1px solid #e6e8ec', borderRadius:0 }} /></td>
                    <td><button onClick={()=>toggleActive(it.id)} style={{background:'none', border:'none', padding:0, cursor:'pointer'}}><Badge tone={it.is_active ? 'success' : 'neutral'}>{it.is_active ? 'Active' : 'Hidden'}</Badge></button></td>
                    <td><div className="admin-actions-row"><motion.button whileTap={{scale:0.94}} className="admin-btn-sm" onClick={()=>openEdit(it)} style={{borderRadius:0, border:'1.5px solid #e6e8ec'}}>Edit</motion.button><motion.button whileTap={{scale:0.94}} className="admin-btn-sm danger" onClick={()=>setConfirmDelete(it.id)} disabled={saving} style={{borderRadius:0}}>Delete</motion.button></div></td>
                  </motion.tr>
                ))}
                {!items.length && <tr><td colSpan={6} style={{ textAlign:'center', padding:24, color:'#6b7280' }}>No stories yet</td></tr>}
              </tbody>
            </table>
          </div>
        </motion.div>

        {/* Popup modal for Add/Edit — AdminModal with image preview & progress */}
        <AdminModal open={showForm} onClose={()=>{ setShowForm(false); setEditing(null); setProgress(0)}} title={editing ? 'Edit Story' : 'New Story'} subtitle="POST /api/admin/cms/testimonials/ • PUT /api/admin/cms/testimonials/<id>/ • photo via FormData & uploadWithProgress">
          <form onSubmit={onSaveItem}>
            <div className="admin-form-grid">
              <div className="admin-field"><label>Student name</label><input required value={form.name} onChange={e=>setForm({...form, name:e.target.value})} placeholder="Fatmata Sesay" style={{borderRadius:0, border:'1.5px solid #f99652'}} /></div>
              <div className="admin-field"><label>Program badge</label><input value={form.program} onChange={e=>setForm({...form, program:e.target.value})} placeholder="Comprehensive Mastery Graduate" style={{borderRadius:0}} /></div>
              <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Quote</label><textarea required value={form.quote} onChange={e=>setForm({...form, quote:e.target.value})} placeholder="Student testimonial…" style={{borderRadius:0, border:'1.5px solid #e6e8ec'}} /></div>
              <div className="admin-field"><label>Order</label><input type="number" value={form.order} onChange={e=>setForm({...form, order: Number(e.target.value)})} style={{borderRadius:0}} /></div>
              <div className="admin-field"><label>Active</label><select value={String(form.is_active)} onChange={e=>setForm({...form, is_active:e.target.value==='true'})} style={{borderRadius:0}}><option value="true">Active</option><option value="false">Hidden</option></select></div>
              <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Photo → <code>photo</code> (multipart)</label>
                {(previewPhoto || form.photo) && (
                  <div style={{ width:72, height:72, borderRadius:'50%', background:'#f2f3f5', border:'1.5px solid #f99652', display:'grid', placeItems:'center', overflow:'hidden', marginBottom:8 }}>
                    <img src={previewPhoto || form.photo} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} />
                  </div>
                )}
                {!previewPhoto && !form.photo && form.name && (
                  <div style={{ width:72, height:72, borderRadius:'50%', background:'#f2f3f5', border:'1.5px solid #e6e8ec', display:'grid', placeItems:'center', overflow:'hidden', marginBottom:8 }}>
                    <span style={{ fontWeight:800 }}>{form.name.slice(0,1).toUpperCase()}</span>
                  </div>
                )}
                <input type="file" accept="image/*" onChange={e=>{
                  const f=e.target.files?.[0]||null
                  setPhotoFile(f)
                  if(f){
                    const url=URL.createObjectURL(f)
                    setPreviewPhoto(url)
                    setForm(prev=>({ ...prev, photo:url }))
                  } else if(!editing) {
                    setPreviewPhoto(null)
                  }
                }} style={{borderRadius:0}} />
                {photoFile && <small style={{ fontSize:11, color:'#0f62fe', display:'block', marginTop:4 }}>{photoFile.name} — preview via URL.createObjectURL</small>}
                {!photoFile && previewPhoto && editing && <small style={{ fontSize:11, color:'#6b7280', display:'block', marginTop:4 }}>Current photo — choose a new file to replace</small>}
                <div style={{ display:'flex', gap:8, marginTop:8 }}>
                  {(previewPhoto || form.photo) && <button type="button" className="admin-btn" style={{borderRadius:0, border:'1.5px solid #e6e8ec'}} onClick={()=>{ setForm(prev=>({...prev, photo:null})); setPhotoFile(null); setPreviewPhoto(null)}}>Remove</button>}
                </div>
                {photoFile && <small style={{ fontSize:11, color:'#6b7280', marginTop:4, display:'block' }}>Will upload as <code>photo</code> via FormData to POST/PUT /api/admin/cms/testimonials/ with uploadWithProgress</small>}
              </div>
              {saving && progress>0 && (
                <div style={{ gridColumn:'1 / -1' }}>
                  <div style={{ height:6, background:'#f2f3f5', borderRadius:0, overflow:'hidden', border:'1px solid #ffd7b8' }}><div style={{ width:`${progress}%`, height:'100%', background:'#f99652', transition:'width 0.2s' }} /></div>
                  <small style={{fontSize:11, color:'#6b7280'}}>{progress}% uploading…</small>
                </div>
              )}
            </div>
            <div className="admin-form-actions" style={{ marginTop:12 }}>
              <button type="button" className="admin-btn" onClick={()=>{ setShowForm(false); setEditing(null); setProgress(0)}} disabled={saving} style={{borderRadius:0, border:'1.5px solid #e6e8ec'}}>Cancel</button>
              <button className="admin-btn primary" type="submit" disabled={saving} style={{borderRadius:0, border:'1.5px solid #f99652'}}>{saving ? `Saving ${progress}%…` : (editing ? 'Update' : 'Add')} story</button>
            </div>
          </form>
        </AdminModal>

        {/* Delete confirm */}
        <AdminModal open={!!confirmDelete} onClose={()=>setConfirmDelete(null)} title="Confirm delete" subtitle="DELETE /api/admin/cms/testimonials/<id>/ — removes from live frontend">
          <p style={{fontSize:13, color:'#475467'}}>Are you sure you want to delete this testimonial? This cannot be undone.</p>
          <div style={{display:'flex', gap:8, justifyContent:'flex-end', marginTop:12}}>
            <button className="admin-btn" style={{borderRadius:0, border:'1.5px solid #e6e8ec'}} onClick={()=>setConfirmDelete(null)}>Cancel</button>
            <button className="admin-btn primary" style={{borderRadius:0, background:'#b42318', borderColor:'#b42318'}} onClick={doDelete} disabled={saving}>{saving ? 'Deleting…' : 'Yes, delete'}</button>
          </div>
        </AdminModal>

        <FeedbackModal open={feedback.open} type={feedback.type} title={feedback.title} message={feedback.message} onClose={()=>setFeedback({...feedback, open:false})} />
      </PageMotion>
    </>
  )
}
