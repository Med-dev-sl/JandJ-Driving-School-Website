import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { motion } from 'framer-motion'
import Topbar from '../components/Topbar'
import { Badge } from '../components/DataTable'
import { api, safeGet, uploadWithProgress } from '../api/client'
import { PageMotion } from '../components/Motion'
import { BarSimple, Donut } from '../components/Charts'
import AdminModal from '../components/AdminModal'
import FeedbackModal from '../components/FeedbackModal'

const mockCourses = [
  { id:1, title:'Foundations Program', slug:'foundations-program', price:'1200.00', tag:'Beginner', duration:'4 weeks', is_active:true, short_description:'Perfect for first-time drivers', image:null },
  { id:2, title:'Comprehensive Mastery', slug:'comprehensive-mastery', price:'2500.00', tag:'Best', duration:'8 weeks', is_active:true, short_description:'Our flagship all-round program', image:null },
  { id:3, title:'Refresher Course', slug:'refresher-course', price:'800.00', tag:'Refresher', duration:'2 weeks', is_active:true, short_description:'Brush up your skills', image:null },
  { id:4, title:'Intensive Bootcamp', slug:'intensive-bootcamp', price:'1800.00', tag:'Intensive', duration:'3 weeks', is_active:false, short_description:'Fast-track to your license', image:null },
]

export default function Courses() {
  const { setOpen } = useOutletContext()
  const [courses, setCourses] = useState(mockCourses)
  const [q, setQ] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ title:'', slug:'', price:'', tag:'beginner', duration:'', short_description:'', is_active:true, image:null })
  const [preview, setPreview] = useState(null)
  const [saving, setSaving] = useState(false)
  const [progress, setProgress] = useState(0)
  const [feedback, setFeedback] = useState({ open:false, type:'success', title:'', message:'' })
  const [confirmDelete, setConfirmDelete] = useState(null)

  const loadCourses = async ()=>{
    try{
      const data = await api.get('/api/admin/cms/courses/')
      if(data?.ok && data.items) setCourses(data.items)
    }catch{
      const d = await safeGet('/api/cms/programs/', null)
      if (d?.programs) setCourses(d.programs.map(p => ({ ...p, price: p.price, is_active: true, image: p.image })))
    }
  }
  useEffect(() => { loadCourses() }, [])

  const filtered = courses.filter(c => (c.title + c.slug + c.tag).toLowerCase().includes(q.toLowerCase()))
  const priceData = filtered.map(c=>({ name:c.title.split(' ')[0], value: Number(c.price)||0 }))
  const tagCounts = filtered.reduce((acc,c)=>{ const k=c.tag||'Untagged'; acc[k]=(acc[k]||0)+1; return acc}, {})
  const tagData = Object.entries(tagCounts).map(([name,value])=>({ name, value }))

  const onFile = (e)=>{
    const f=e.target.files?.[0]||null
    setForm({...form, image:f})
    if(f) setPreview(URL.createObjectURL(f))
    else setPreview(null)
  }
  const onEdit = (c) => {
    setEditing(c)
    setForm({ title:c.title, slug:c.slug, price:c.price, tag:(c.tag||'beginner').toLowerCase(), duration:c.duration, short_description:c.short_description, is_active: c.is_active !== false, image:null })
    setPreview(c.image || null)
    setShowForm(true)
  }
  const onSave = async (e) => {
    e.preventDefault()
    setSaving(true); setProgress(0)
    try{
      let res
      if(form.image){
        const fd=new FormData()
        Object.entries(form).forEach(([k,v])=>{
          if(k==='image' && v) fd.append('image', v)
          else if(v!==null && v!==undefined) fd.append(k, String(v))
        })
        const path = editing ? `/api/admin/cms/courses/${editing.id}/` : '/api/admin/cms/courses/'
        // Use POST for FormData even on update — PUT multipart is not parsed by Django's request.FILES
        res = await uploadWithProgress(path, fd, setProgress, 'POST')
      }else{
        const payload={...form}; delete payload.image
        if (editing) res = await api.put(`/api/admin/cms/courses/${editing.id}/`, payload)
        else res = await api.post('/api/admin/cms/courses/', payload)
      }
      await loadCourses()
      setShowForm(false); setEditing(null); setForm({ title:'', slug:'', price:'', tag:'beginner', duration:'', short_description:'', is_active:true, image:null }); setPreview(null)
      setFeedback({ open:true, type:'success', title: editing ? 'Program updated' : 'Program created', message: editing ? 'Course updated — live on frontend via Cloudinary.' : 'New course is live on production frontend.' })
    }catch(err){
      setFeedback({ open:true, type:'error', title:'Save failed', message: err.message || 'Could not save. Login as JandJ0001 to persist, otherwise saved locally.' })
      // fallback demo
      if (editing) setCourses(cs => cs.map(x => x.id === editing.id ? { ...x, ...form, image: preview } : x))
      else setCourses(cs => [{ id: Date.now(), ...form, image: preview }, ...cs])
    }finally{ setSaving(false); setProgress(0) }
  }
  const onDelete = async ()=>{
    if(!confirmDelete) return
    setSaving(true)
    try{
      await api.del(`/api/admin/cms/courses/${confirmDelete}/`)
      setFeedback({ open:true, type:'success', title:'Deleted', message:'Program removed — live.' })
      await loadCourses()
    }catch(err){
      setCourses(cs=>cs.filter(x=>x.id!==confirmDelete))
      setFeedback({ open:true, type:'error', title:'Deleted locally', message:'Backend not reachable — deleted in demo only. Login as staff to persist.' })
    }finally{ setSaving(false); setConfirmDelete(null) }
  }

  return (
    <>
      <Topbar title="Programs / Courses" subtitle={`${filtered.length} programs • Manage pricing, tags and visibility`} onMenu={() => setOpen(v=>!v)} actions={<motion.button whileHover={{scale:1.03}} whileTap={{scale:0.97}} className="admin-primary-btn" onClick={()=>{ setEditing(null); setForm({ title:'', slug:'', price:'', tag:'beginner', duration:'', short_description:'', is_active:true, image:null }); setPreview(null); setShowForm(true)}}><span className="material-icons" style={{fontSize:18}}>add</span> Add Program</motion.button>} />
      <PageMotion className="admin-content">
        <div className="admin-chart-grid cols-2" style={{ marginBottom:14 }}>
          <motion.div className="admin-card admin-card--glass" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.08}}>
            <div className="admin-card-header"><h2>Price distribution</h2><p>SLe per program</p></div>
            <div className="admin-card-body"><div className="admin-chart-wrap sm"><BarSimple data={priceData} dataKey="value" color="#f99652" /></div></div>
          </motion.div>
          <motion.div className="admin-card admin-card--glass" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.12}}>
            <div className="admin-card-header"><h2>Tags mix</h2><p>Share by badge</p></div>
            <div className="admin-card-body"><div className="admin-chart-wrap sm"><Donut data={tagData.length?tagData:[{name:'None',value:1}]} /></div></div>
          </motion.div>
        </div>
        <div className="admin-card" style={{ marginBottom:14 }}>
          <div className="admin-card-body" style={{ display:'flex', gap:10, alignItems:'center', flexWrap:'wrap' }}>
            <label className="admin-search" style={{ minWidth:280 }}><span className="material-icons" style={{fontSize:18, color:'#9aa1b1'}}>search</span><input placeholder="Search programs…" value={q} onChange={e=>setQ(e.target.value)} /></label>
            <select className="admin-filter" defaultValue="all"><option value="all">All tags</option><option>Best</option><option>Popular</option><option>Beginner</option></select>
            <span style={{ marginLeft:'auto', fontSize:12, color:'#6b7280' }}>Images render via Cloudinary • Tabular view</span>
          </div>
        </div>

        {/* Tabular */}
        <motion.div className="admin-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.16}}>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Preview</th><th>Program</th><th>Slug</th><th>Price</th><th>Tag</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {filtered.map((c,i) => (
                  <motion.tr key={c.id} initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{delay:0.18+i*0.03}} whileHover={{ backgroundColor:'#fdfdfd' }}>
                    <td>
                      <div style={{ width:56, height:36, borderRadius:0, overflow:'hidden', border:'1.5px solid #f99652', background:'#fff', display:'grid', placeItems:'center' }}>
                        {c.image ? <img src={c.image} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}} /> : <span className="material-icons" style={{fontSize:18, color:'#9aa1b1'}}>image</span>}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight:700 }}>{c.title}</div>
                      <div style={{ fontSize:11, color:'#6b7280' }}>{c.duration || '—'} • {c.short_description?.slice(0,48) || '—'}</div>
                    </td>
                    <td style={{ fontFamily:'monospace', fontSize:12 }}>{c.slug}</td>
                    <td style={{ fontWeight:700 }}>SLe {c.price}</td>
                    <td><Badge tone={c.tag==='Best' ? 'warning' : c.tag==='Beginner' ? 'success' : 'neutral'}>{c.tag || '—'}</Badge></td>
                    <td><Badge tone={c.is_active !== false ? 'success' : 'neutral'}>{c.is_active !== false ? 'Active' : 'Inactive'}</Badge></td>
                    <td>
                      <div className="admin-actions-row">
                        <motion.button whileTap={{scale:0.94}} className="admin-btn-sm" onClick={()=>onEdit(c)}>Edit</motion.button>
                        <motion.button whileTap={{scale:0.94}} className="admin-btn-sm danger" onClick={()=>setConfirmDelete(c.id)}>Delete</motion.button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
                {!filtered.length && <tr><td colSpan={7} style={{ textAlign:'center', padding:24, color:'#6b7280' }}>No programs match “{q}”</td></tr>}
              </tbody>
            </table>
          </div>
        </motion.div>

        {/* Popup modal for Add/Edit — not inline */}
        <AdminModal open={showForm} onClose={()=>setShowForm(false)} title={editing ? 'Edit Program' : 'New Program'} subtitle="Straight corners • Orange outline • Cloudinary upload with preview & %">
          <form onSubmit={onSave}>
            <div className="admin-form-grid">
              <div className="admin-field"><label>Title</label><input required value={form.title} onChange={e=>setForm({...form, title:e.target.value, slug:e.target.value.toLowerCase().replace(/[^a-z0-9]+/g,'-')})} placeholder="Foundations Program" /></div>
              <div className="admin-field"><label>Slug</label><input required value={form.slug} onChange={e=>setForm({...form, slug:e.target.value})} placeholder="foundations-program" /></div>
              <div className="admin-field"><label>Price (SLe)</label><input required type="number" step="0.01" value={form.price} onChange={e=>setForm({...form, price:e.target.value})} placeholder="1200.00" /></div>
              <div className="admin-field"><label>Tag</label><select value={form.tag} onChange={e=>setForm({...form, tag:e.target.value})}><option value="best">Best</option><option value="popular">Popular</option><option value="beginner">Beginner</option><option value="advanced">Advanced</option><option value="intensive">Intensive</option><option value="refresher">Refresher</option></select></div>
              <div className="admin-field"><label>Duration</label><input value={form.duration} onChange={e=>setForm({...form, duration:e.target.value})} placeholder="4 weeks" /></div>
              <div className="admin-field"><label>Active</label><select value={String(form.is_active)} onChange={e=>setForm({...form, is_active:e.target.value==='true'})}><option value="true">Active</option><option value="false">Inactive</option></select></div>
              <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Image — preview below (renders in table & frontend)</label>
                <input type="file" accept="image/*" onChange={onFile} />
                {(preview || form.image) && <div style={{ marginTop:8, width:120, height:80, border:'1.5px solid #f99652', borderRadius:0, overflow:'hidden', background:'#fff' }}><img src={preview || form.image} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}} /></div>}
                {saving && progress>0 && <div style={{ marginTop:8, height:6, background:'#f2f3f5', borderRadius:0, overflow:'hidden', border:'1px solid #ffd7b8' }}><div style={{ width:`${progress}%`, height:'100%', background:'#f99652', transition:'width 0.2s' }} /></div>}
                {saving && <small style={{fontSize:11, color:'#6b7280'}}>{progress}% uploading to Cloudinary…</small>}
              </div>
              <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Short description</label><textarea value={form.short_description} onChange={e=>setForm({...form, short_description:e.target.value})} placeholder="Short card description…" /></div>
            </div>
            <div className="admin-form-actions" style={{ marginTop:12 }}>
              <button type="button" className="admin-btn" onClick={()=>setShowForm(false)} style={{borderRadius:0, border:'1.5px solid #e6e8ec'}}>Cancel</button>
              <button type="submit" className="admin-btn primary" disabled={saving} style={{borderRadius:0, border:'1.5px solid #f99652'}}>{saving ? `Saving ${progress}%…` : (editing ? 'Update' : 'Create')} Program</button>
            </div>
          </form>
        </AdminModal>

        {/* Delete confirm */}
        <AdminModal open={!!confirmDelete} onClose={()=>setConfirmDelete(null)} title="Confirm delete" subtitle="This will remove the program from live frontend">
          <p style={{fontSize:13, color:'#475467'}}>Are you sure you want to delete this program? This cannot be undone.</p>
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
