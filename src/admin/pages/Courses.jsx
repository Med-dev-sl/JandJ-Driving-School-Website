import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import Topbar from '../components/Topbar'
import { Badge } from '../components/DataTable'
import { api, safeGet } from '../api/client'
import { PageMotion } from '../components/Motion'
import { BarSimple, Donut } from '../components/Charts'

const mockCourses = [
  { id:1, title:'Foundations Program', slug:'foundations-program', price:'1200.00', tag:'Beginner', duration:'4 weeks', is_active:true, short_description:'Perfect for first-time drivers' },
  { id:2, title:'Comprehensive Mastery', slug:'comprehensive-mastery', price:'2500.00', tag:'Best', duration:'8 weeks', is_active:true, short_description:'Our flagship all-round program' },
  { id:3, title:'Refresher Course', slug:'refresher-course', price:'800.00', tag:'Refresher', duration:'2 weeks', is_active:true, short_description:'Brush up your skills' },
  { id:4, title:'Intensive Bootcamp', slug:'intensive-bootcamp', price:'1800.00', tag:'Intensive', duration:'3 weeks', is_active:false, short_description:'Fast-track to your license' },
]

export default function Courses() {
  const { setOpen } = useOutletContext()
  const [courses, setCourses] = useState(mockCourses)
  const [q, setQ] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ title:'', slug:'', price:'', tag:'beginner', duration:'', short_description:'', is_active:true, image:null })
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState('')

  const loadCourses = async ()=>{
    // try admin API first (includes inactive + images), fallback to public
    try{
      const data = await api.get('/api/admin/cms/courses/')
      if(data?.ok && data.items) setCourses(data.items)
    }catch{
      const d = await safeGet('/api/cms/programs/', null)
      if (d?.programs) setCourses(d.programs.map(p => ({ ...p, price: p.price, is_active: true })))
    }
  }
  useEffect(() => { loadCourses() }, [])

  const filtered = courses.filter(c => (c.title + c.slug + c.tag).toLowerCase().includes(q.toLowerCase()))

  const onSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try{
      // build payload — use FormData if image present, else JSON
      let payload, isForm=false
      if(form.image){
        payload = new FormData()
        Object.entries(form).forEach(([k,v])=>{
          if(k==='image' && v) payload.append('image', v)
          else if(v!==null && v!==undefined) payload.append(k, String(v))
        })
        isForm=true
      }else{
        payload = { ...form }
      }
      if (editing) {
        if(isForm) await api.put(`/api/admin/cms/courses/${editing.id}/`, payload, { isForm })
        else await api.put(`/api/admin/cms/courses/${editing.id}/`, payload)
        setToast('Program updated — live on frontend')
      } else {
        if(isForm) await api.post('/api/admin/cms/courses/', payload, { isForm })
        else await api.post('/api/admin/cms/courses/', payload)
        setToast('Program created — live on frontend')
      }
      await loadCourses()
      setShowForm(false); setEditing(null); setForm({ title:'', slug:'', price:'', tag:'beginner', duration:'', short_description:'', is_active:true, image:null })
      setTimeout(()=>setToast(''), 2500)
    }catch(err){
      // fallback to local demo if backend not reachable or auth missing
      if (editing) {
        setCourses(cs => cs.map(x => x.id === editing.id ? { ...x, ...form } : x))
      } else {
        setCourses(cs => [{ id: Date.now(), ...form }, ...cs])
      }
      setToast(err.message || 'Saved locally (demo) — login as staff to persist to production')
      setTimeout(()=>setToast(''), 3000)
      setShowForm(false); setEditing(null)
    }finally{ setSaving(false) }
  }
  const onDelete = async (id)=>{
    if(!confirm('Delete this program?')) return
    try{
      await api.del(`/api/admin/cms/courses/${id}/`)
      setToast('Deleted — live')
      await loadCourses()
      setTimeout(()=>setToast(''), 2000)
    }catch(err){
      setCourses(cs=>cs.filter(x=>x.id!==id))
      setToast('Deleted locally (demo)')
      setTimeout(()=>setToast(''), 2000)
    }
  }

  const onEdit = (c) => { setEditing(c); setForm({ title:c.title, slug:c.slug, price:c.price, tag:(c.tag||'beginner').toLowerCase(), duration:c.duration, short_description:c.short_description, is_active: c.is_active !== false, image:null }); setShowForm(true) }

  const priceData = filtered.map(c=>({ name:c.title.split(' ')[0], value: Number(c.price)||0 }))
  const tagCounts = filtered.reduce((acc,c)=>{ const k=c.tag||'Untagged'; acc[k]=(acc[k]||0)+1; return acc}, {})
  const tagData = Object.entries(tagCounts).map(([name,value])=>({ name, value }))

  return (
    <>
      <Topbar title="Programs / Courses" subtitle={`${filtered.length} programs • Manage pricing, tags and visibility`} onMenu={() => setOpen(v=>!v)} actions={<motion.button whileHover={{scale:1.03}} whileTap={{scale:0.97}} className="admin-primary-btn" onClick={()=>{ setEditing(null); setShowForm(true)}}><span className="material-icons" style={{fontSize:18}}>add</span> Add Program</motion.button>} />
      <PageMotion className="admin-content">
        {toast && <div className="admin-alert success" style={{ marginBottom:12 }}>{toast}</div>}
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
            <span style={{ marginLeft:'auto', fontSize:12, color:'#6b7280' }}>Storage: <code style={{fontSize:11}}>cms.Course</code> • Django Admin → Programs</span>
          </div>
        </div>

        <AnimatePresence>
        {showForm && (
          <motion.div className="admin-card" style={{ marginBottom:14 }} initial={{opacity:0, y:12, scale:0.98}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:8}} transition={{duration:0.28, ease:[0.2,0.8,0.2,1]}}>
            <div className="admin-card-header"><h2>{editing ? 'Edit Program' : 'New Program'}</h2><motion.button whileTap={{scale:0.96}} className="admin-btn" onClick={()=>setShowForm(false)}>Close</motion.button></div>
            <motion.form onSubmit={onSave} className="admin-card-body" initial={{opacity:0}} animate={{opacity:1}}>
              <div className="admin-form-grid">
                <div className="admin-field"><label>Title</label><input required value={form.title} onChange={e=>setForm({...form, title:e.target.value, slug:e.target.value.toLowerCase().replace(/[^a-z0-9]+/g,'-')})} placeholder="Foundations Program" /></div>
                <div className="admin-field"><label>Slug</label><input required value={form.slug} onChange={e=>setForm({...form, slug:e.target.value})} placeholder="foundations-program" /></div>
                <div className="admin-field"><label>Price (SLe)</label><input required type="number" step="0.01" value={form.price} onChange={e=>setForm({...form, price:e.target.value})} placeholder="1200.00" /></div>
                <div className="admin-field"><label>Tag</label><select value={form.tag} onChange={e=>setForm({...form, tag:e.target.value})}><option value="best">Best</option><option value="popular">Popular</option><option value="beginner">Beginner</option><option value="advanced">Advanced</option><option value="intensive">Intensive</option><option value="refresher">Refresher</option></select></div>
                <div className="admin-field"><label>Duration</label><input value={form.duration} onChange={e=>setForm({...form, duration:e.target.value})} placeholder="4 weeks" /></div>
                <div className="admin-field"><label>Active</label><select value={String(form.is_active)} onChange={e=>setForm({...form, is_active:e.target.value==='true'})}><option value="true">Active</option><option value="false">Inactive</option></select></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Image (→ Cloudinary)</label><input type="file" accept="image/*" onChange={e=> setForm({...form, image: e.target.files?.[0]||null})} />{form.image && <small style={{fontSize:11, color:'#6b7280'}}>{form.image.name || 'New image selected'}</small>}</div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Short description</label><textarea value={form.short_description} onChange={e=>setForm({...form, short_description:e.target.value})} placeholder="Short card description…" /></div>
              </div>
              <div className="admin-form-actions"><motion.button whileTap={{scale:0.96}} type="button" className="admin-btn" onClick={()=>setShowForm(false)}>Cancel</motion.button><motion.button whileHover={{scale:1.02}} whileTap={{scale:0.98}} className="admin-btn primary" type="submit" disabled={saving}>{saving? 'Saving…': (editing ? 'Update' : 'Create')} Program</motion.button></div>
            </motion.form>
          </motion.div>
        )}
        </AnimatePresence>

        <motion.div className="admin-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.16}}>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Program</th><th>Slug</th><th>Price</th><th>Tag</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {filtered.map((c,i) => (
                  <motion.tr key={c.id} initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{delay:0.18+i*0.03}} whileHover={{ backgroundColor:'#fdfdfd' }}>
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
                        <motion.button whileTap={{scale:0.94}} className="admin-btn-sm danger" onClick={()=>onDelete(c.id)}>Delete</motion.button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
                {!filtered.length && <tr><td colSpan={6} style={{ textAlign:'center', padding:24, color:'#6b7280' }}>No programs match “{q}”</td></tr>}
              </tbody>
            </table>
          </div>
        </motion.div>
      </PageMotion>
    </>
  )
}