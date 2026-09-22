import { motion, AnimatePresence } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Topbar from '../components/Topbar'
import { Donut, BarSimple } from '../components/Charts'
import { PageMotion } from '../components/Motion'
import { Badge } from '../components/DataTable'
import { api, safeGet } from '../api/client'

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
  const [showForm, setShowForm] = useState(false)
  const [toast, setToast] = useState('')
  const [toastTone, setToastTone] = useState('success')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  const flash = (msg, tone='success')=>{ setToast(msg); setToastTone(tone); setTimeout(()=>setToast(''), 3000) }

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
    // fallback to public combined endpoint already handles label/title/description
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
      flash('Testimonials header saved — live on frontend')
      await loadSection()
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      flash(isAuth ? 'Not staff — login at /login/ to persist (demo fallback)' : (err.message || 'Save failed'), isAuth ? 'warning' : 'error')
    }finally{ setSaving(false) }
  }

  const openAdd = ()=>{ setEditing(null); setForm({ name:'', program:'', quote:'', order: items.length, is_active:true, photo:null }); setPhotoFile(null); setShowForm(true)}
  const openEdit = (it)=>{ setEditing(it); setForm({ name:it.name, program:it.program, quote:it.quote, order:it.order, is_active:it.is_active, photo:it.photo }); setPhotoFile(null); setShowForm(true)}

  const onSaveItem = async (e)=>{
    e.preventDefault()
    if(!form.name || !form.quote) return flash('Name and quote are required','error')
    setSaving(true)
    try{
      const fd = new FormData()
      fd.append('name', form.name||'')
      fd.append('program', form.program||'')
      fd.append('quote', form.quote||'')
      fd.append('order', String(form.order ?? 0))
      fd.append('is_active', String(form.is_active))
      if(photoFile) fd.append('photo', photoFile)

      if(editing){
        await api.put(`/api/admin/cms/testimonials/${editing.id}/`, fd, { isForm: true })
        flash('Testimonial updated — live')
      } else {
        const res = await api.post('/api/admin/cms/testimonials/', fd, { isForm: true })
        flash('Testimonial added — live')
        // res.id available but reload handles it
      }
      await loadItems()
      setShowForm(false)
      setEditing(null)
      setPhotoFile(null)
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){
        // demo fallback to keep UX working when not staff
        if(editing){
          setItems(list=> list.map(x=> x.id===editing.id ? { ...x, ...form, photo: photoFile ? URL.createObjectURL(photoFile) : form.photo } : x))
          flash('Testimonial updated (demo) — login as staff to persist','warning')
        } else {
          setItems(list=> [{ id: Date.now(), ...form, photo: photoFile ? URL.createObjectURL(photoFile) : form.photo, initials: form.name.split(' ').map(p=>p[0]).join('').slice(0,2).toUpperCase(), rating:5 }, ...list])
          flash('Testimonial added (demo) — login as staff to persist','warning')
        }
        setShowForm(false)
        setEditing(null)
        setPhotoFile(null)
      } else {
        flash(err.message || 'Save failed','error')
      }
    }finally{ setSaving(false) }
  }

  const toggleActive = async (id)=>{
    const target = items.find(x=> x.id===id)
    if(!target) return
    const next = !target.is_active
    // optimistic
    setItems(l=> l.map(x=> x.id===id ? { ...x, is_active: next } : x))
    try{
      await api.put(`/api/admin/cms/testimonials/${id}/`, { is_active: next })
      flash(next ? 'Testimonial activated — live' : 'Testimonial hidden — live')
      await loadItems()
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){
        flash('Toggled locally (demo) — login as staff to persist','warning')
      } else {
        // revert
        setItems(l=> l.map(x=> x.id===id ? { ...x, is_active: !next } : x))
        flash(err.message || 'Toggle failed','error')
      }
    }
  }

  const removeItem = async (id)=>{
    if(!confirm('Delete this testimonial?')) return
    // we keep backup for revert on non-auth error
    const backup = items
    setItems(l=> l.filter(x=>x.id!==id))
    try{
      await api.del(`/api/admin/cms/testimonials/${id}/`)
      flash('Testimonial deleted — live')
      await loadItems()
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){
        flash('Deleted locally (demo) — login as staff to persist','warning')
      } else {
        setItems(backup)
        flash(err.message || 'Delete failed','error')
      }
    }
  }

  return (
    <>
      <Topbar title="Testimonials" subtitle={`${items.length} stories • Manage Student Success section`} onMenu={()=>setOpen(v=>!v)} actions={<button className="admin-primary-btn" onClick={openAdd}><span className="material-icons" style={{fontSize:18}}>add</span> Add Story</button>} />
      <PageMotion className="admin-content">
        {toast && <div className={`admin-alert ${toastTone==='error'?'error': toastTone==='warning'?'warning':'success'}`}>{toast}</div>}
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
              <div className="admin-field"><label>Eyebrow label</label><input value={section.label} onChange={e=>setSection({...section, label:e.target.value})} placeholder="STUDENT SUCCESS" /></div>
              <div className="admin-field"><label>Title</label><input value={section.title} onChange={e=>setSection({...section, title:e.target.value})} placeholder="Stories from Our Graduates" /></div>
              <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Description</label><textarea value={section.description} onChange={e=>setSection({...section, description:e.target.value})} placeholder="Intro text above cards" /></div>
              <div className="admin-field"><label>Visible</label><select value={String(section.is_active)} onChange={e=>setSection({...section, is_active:e.target.value==='true'})}><option value="true">Visible</option><option value="false">Hidden</option></select></div>
            </div>
            <div className="admin-form-actions"><button className="admin-btn primary" type="submit" disabled={saving}>{saving?'Saving…':'Save header'}</button><a href="/api/cms/testimonials/" target="_blank" rel="noreferrer" className="admin-btn" style={{ textDecoration:'none' }}>View JSON</a></div>
          </form>
        </div>

        {showForm && (
          <div className="admin-card" style={{ marginBottom:16 }}>
            <div className="admin-card-header"><h2>{editing ? 'Edit story' : 'New story'}</h2><button className="admin-btn" onClick={()=>{ setShowForm(false); setPhotoFile(null) }}>Close</button></div>
            <form onSubmit={onSaveItem} className="admin-card-body">
              <div className="admin-form-grid">
                <div className="admin-field"><label>Student name</label><input required value={form.name} onChange={e=>setForm({...form, name:e.target.value})} placeholder="Fatmata Sesay" /></div>
                <div className="admin-field"><label>Program badge</label><input value={form.program} onChange={e=>setForm({...form, program:e.target.value})} placeholder="Comprehensive Mastery Graduate" /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Quote</label><textarea required value={form.quote} onChange={e=>setForm({...form, quote:e.target.value})} placeholder="Student testimonial…" /></div>
                <div className="admin-field"><label>Order</label><input type="number" value={form.order} onChange={e=>setForm({...form, order: Number(e.target.value)})} /></div>
                <div className="admin-field"><label>Active</label><select value={String(form.is_active)} onChange={e=>setForm({...form, is_active:e.target.value==='true'})}><option value="true">Active</option><option value="false">Hidden</option></select></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Photo</label>
                  <div style={{ display:'flex', gap:10, alignItems:'center' }}>
                    <div style={{ width:56, height:56, borderRadius:'50%', background:'#f2f3f5', border:'1px solid #e6e8ec', display:'grid', placeItems:'center', overflow:'hidden' }}>
                      {form.photo ? <img src={form.photo} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : <span style={{ fontWeight:800 }}>{(form.name||'??').slice(0,1).toUpperCase()}</span>}
                    </div>
                    <label className="admin-btn" style={{ cursor:'pointer' }}>Upload
                      <input type="file" accept="image/*" style={{ display:'none' }} onChange={e=>{
                        const f=e.target.files?.[0]; if(!f) return; setPhotoFile(f); const url=URL.createObjectURL(f); setForm({...form, photo:url})
                      }} />
                    </label>
                    {photoFile && <span style={{ fontSize:11, color:'#0f62fe' }}>{photoFile.name}</span>}
                    {form.photo && <button type="button" className="admin-btn" onClick={()=>{ setForm({...form, photo:null}); setPhotoFile(null)}}>Remove</button>}
                  </div>
                  {photoFile && <small style={{ fontSize:11, color:'#6b7280', marginTop:4, display:'block' }}>Will upload as <code>photo</code> via FormData to /api/admin/cms/testimonials/</small>}
                </div>
              </div>
              <div className="admin-form-actions"><button type="button" className="admin-btn" onClick={()=>{ setShowForm(false); setPhotoFile(null)}} disabled={saving}>Cancel</button><button className="admin-btn primary" type="submit" disabled={saving}>{saving ? 'Saving…' : (editing ? 'Update' : 'Add')} story</button></div>
            </form>
          </div>
        )}

        <div className="admin-card">
          <div className="admin-card-header"><h2>Stories ({items.length})</h2><p>Drag order field to reorder • is_active controls visibility • /api/admin/cms/testimonials/</p></div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Student</th><th>Quote</th><th>Order</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {items.sort((a,b)=>a.order-b.order).map(it=>(
                  <tr key={it.id}>
                    <td>
                      <div style={{ display:'flex', gap:10, alignItems:'center' }}>
                        <div style={{ width:34, height:34, borderRadius:'50%', background:'#fff2e8', border:'1px solid #ffd7b8', display:'grid', placeItems:'center', fontWeight:800, fontSize:12, overflow:'hidden' }}>
                          {it.photo ? <img src={it.photo} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : it.initials}
                        </div>
                        <div><div style={{ fontWeight:700, fontSize:13 }}>{it.name}</div><div style={{ fontSize:11, color:'#6b7280' }}>{it.program || '—'}</div></div>
                      </div>
                    </td>
                    <td style={{ maxWidth:380 }}><div style={{ fontSize:12, color:'#344054', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }} title={it.quote}>{it.quote}</div></td>
                    <td><input type="number" value={it.order} onChange={e=> setItems(l=> l.map(x=> x.id===it.id ? { ...x, order: Number(e.target.value)} : x))} style={{ width:60, padding:'6px 8px', border:'1px solid #e6e8ec', borderRadius:8 }} /></td>
                    <td><button onClick={()=>toggleActive(it.id)}><Badge tone={it.is_active ? 'success' : 'neutral'}>{it.is_active ? 'Active' : 'Hidden'}</Badge></button></td>
                    <td><div className="admin-actions-row"><button className="admin-btn-sm" onClick={()=>openEdit(it)}>Edit</button><button className="admin-btn-sm danger" onClick={()=>removeItem(it.id)}>Delete</button></div></td>
                  </tr>
                ))}
                {!items.length && <tr><td colSpan={5} style={{ textAlign:'center', padding:24, color:'#6b7280' }}>No stories yet</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </PageMotion>
    </>
  )
}
