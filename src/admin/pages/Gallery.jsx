import { useEffect, useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useOutletContext } from 'react-router-dom'
import Topbar from '../components/Topbar'
import { Badge } from '../components/DataTable'
import { PageMotion } from '../components/Motion'
import { Donut, BarSimple } from '../components/Charts'
import { api, safeGet, uploadWithProgress } from '../api/client'
import AdminModal from '../components/AdminModal'
import FeedbackModal from '../components/FeedbackModal'

const CATEGORY_OPTIONS = [
  { value: 'trainers', label: 'Our Trainers' },
  { value: 'vehicles', label: 'Training Vehicles' },
  { value: 'success', label: 'Student Success' },
  { value: 'bts', label: 'Behind the Scenes' },
]

export default function Gallery() {
  const { setOpen } = useOutletContext()
  const [items, setItems] = useState([
    { id:1, title:'Behind the Wheel', category:'trainers', is_video:false, duration:'', image:null, description:'Instructor guiding a student' },
    { id:2, title:'Dual-Pedal Fleet in Action', category:'vehicles', is_video:true, duration:'01:42', image:null, description:'Safety fleet demonstration' },
    { id:3, title:'Graduation Day', category:'success', is_video:false, image:null, description:'Celebrating new drivers' },
  ])
  const [hero, setHero] = useState({ label:'VISUAL ARCHIVE', title:'Life Behind the Wheel', description:'Photos and videos from our campus.', image:null, is_active:true })
  const [heroFile, setHeroFile] = useState(null)
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [progress, setProgress] = useState(0)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [showHeroEdit, setShowHeroEdit] = useState(false)
  const [form, setForm] = useState({
    category:'trainers', title:'', description:'', alt:'', is_video:false, video_url:'', duration:'', order:0, is_active:true, image:null, video:null
  })
  const [previewImage, setPreviewImage] = useState(null)
  const [previewVideoName, setPreviewVideoName] = useState('')
  const [feedback, setFeedback] = useState({ open:false, type:'success', title:'', message:'' })
  const [confirmDelete, setConfirmDelete] = useState(null)

  const categoryData = useMemo(()=>{ const m={}; items.forEach(i=>{m[i.category]=(m[i.category]||0)+1}); return Object.entries(m).map(([name,value])=>({name,value}))},[items])

  const loadItems = async ()=>{
    try{
      const data = await api.get('/api/admin/cms/gallery/items/')
      if(data?.ok && Array.isArray(data.items)){
        setItems(data.items)
        return
      }
      if(Array.isArray(data?.items)) setItems(data.items)
    }catch(e){
      if(e.status && ![401,403,404].includes(e.status)) console.warn('[Gallery] admin items load', e.message)
    }
    const d = await safeGet('/api/cms/gallery/', null)
    if(d?.items) setItems(d.items.map(i=>({ ...i, image:i.image, video:i.video })))
  }

  const loadHero = async ()=>{
    try{
      const data = await api.get('/api/admin/cms/gallery/hero/')
      const h = data?.hero
      if(h){
        setHero(prev=>({ ...prev, label: h.label ?? prev.label, title: h.title ?? prev.title, description: h.description ?? prev.description, image: h.image ?? prev.image, is_active: h.is_active ?? prev.is_active }))
        return
      }
    }catch(e){
      if(e.status && ![401,403,404].includes(e.status)) console.warn('[Gallery] admin hero load', e.message)
    }
    const d = await safeGet('/api/cms/gallery/', null)
    if(d?.hero) setHero(h=>({ ...h, label: d.hero.label || h.label, title: d.hero.title || h.title, description: d.hero.description || h.description, image: d.hero.image || h.image }))
  }

  useEffect(()=>{
    let cancelled=false
    setLoading(true)
    Promise.all([loadItems(), loadHero()]).finally(()=>{
      if(!cancelled) setLoading(false)
    })
    return ()=>{ cancelled=true }
  },[])

  const filtered = items.filter(i => filter==='all' ? true : i.category===filter)

  const openAdd = ()=>{
    setEditing(null)
    setForm({ category:'trainers', title:'', description:'', alt:'', is_video:false, video_url:'', duration:'', order: items.length, is_active:true, image:null, video:null })
    setPreviewImage(null)
    setPreviewVideoName('')
    setShowForm(true)
  }
  const openEdit = (it)=>{
    setEditing(it)
    setForm({
      category: it.category || 'trainers',
      title: it.title || '',
      description: it.description || '',
      alt: it.alt || '',
      is_video: !!it.is_video,
      video_url: it.video_url || '',
      duration: it.duration || '',
      order: it.order ?? 0,
      is_active: it.is_active !== false,
      image: null,
      video: null,
    })
    setPreviewImage(it.image || null)
    setPreviewVideoName(it.video ? String(it.video).split('/').pop() : '')
    setShowForm(true)
  }

  const onSave = async (e)=>{
    e.preventDefault()
    if(!form.title.trim()){
      setFeedback({ open:true, type:'error', title:'Validation', message:'Title is required' })
      return
    }
    setSaving(true); setProgress(0)
    try{
      const hasFile = !!(form.image || form.video)
      if(hasFile){
        const fd = new FormData()
        fd.append('category', form.category || 'trainers')
        fd.append('title', form.title || '')
        fd.append('description', form.description || '')
        fd.append('alt', form.alt || '')
        fd.append('is_video', String(!!form.is_video))
        fd.append('video_url', form.video_url || '')
        fd.append('duration', form.duration || '')
        fd.append('order', String(Number(form.order) || 0))
        fd.append('is_active', String(!!form.is_active))
        if(form.image) fd.append('image', form.image)
        if(form.video) fd.append('video', form.video)
        const path = editing ? `/api/admin/cms/gallery/items/${editing.id}/` : '/api/admin/cms/gallery/items/'
        const method = editing ? 'PUT' : 'POST'
        await uploadWithProgress(path, fd, setProgress, method)
      } else {
        const payload = {
          category: form.category || 'trainers',
          title: form.title || '',
          description: form.description || '',
          alt: form.alt || '',
          is_video: !!form.is_video,
          video_url: form.video_url || '',
          duration: form.duration || '',
          order: Number(form.order) || 0,
          is_active: !!form.is_active,
        }
        if(editing){
          await api.put(`/api/admin/cms/gallery/items/${editing.id}/`, payload)
        } else {
          await api.post('/api/admin/cms/gallery/items/', payload)
        }
      }
      await loadItems()
      setShowForm(false); setEditing(null)
      setForm({ category:'trainers', title:'', description:'', alt:'', is_video:false, video_url:'', duration:'', order:0, is_active:true, image:null, video:null })
      setPreviewImage(null); setPreviewVideoName('')
      setFeedback({ open:true, type:'success', title: editing ? 'Media updated' : 'Media created', message: editing ? 'Media updated — live on frontend' : 'Media created — live on frontend' })
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){
        // demo fallback to keep UI responsive
        if(editing){
          setItems(list=> list.map(x=> x.id===editing.id ? { ...x, ...form, image: previewImage || x.image } : x))
        } else {
          setItems(list=> [{ id: Date.now(), ...form, image: previewImage, video: previewVideoName }, ...list])
        }
        setShowForm(false); setEditing(null)
        setFeedback({ open:true, type:'error', title:'Not staff — demo save', message:'Not staff — login at /login/ to persist (demo fallback). Saved locally.' })
      } else {
        setFeedback({ open:true, type:'error', title:'Save failed', message: err.message || 'Save failed' })
      }
    }finally{ setSaving(false); setProgress(0) }
  }

  const doDelete = async ()=>{
    if(!confirmDelete) return
    const id = confirmDelete
    setSaving(true)
    try{
      await api.del(`/api/admin/cms/gallery/items/${id}/`)
      await loadItems()
      setFeedback({ open:true, type:'success', title:'Deleted', message:'Deleted — live' })
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){
        setItems(list=> list.filter(x=> x.id!==id))
        setFeedback({ open:true, type:'error', title:'Deleted locally', message:'Deleted locally (demo) — login as staff to persist' })
      } else setFeedback({ open:true, type:'error', title:'Delete failed', message: err.message || 'Delete failed' })
    }finally{ setSaving(false); setConfirmDelete(null) }
  }

  const onSaveHero = async (e)=>{
    e?.preventDefault()
    setSaving(true); setProgress(0)
    try{
      const fd = new FormData()
      fd.append('label', hero.label || '')
      fd.append('title', hero.title || '')
      fd.append('description', hero.description || '')
      fd.append('is_active', String(!!hero.is_active))
      if(heroFile) fd.append('image', heroFile)
      // hero endpoint supports FormData; use uploadWithProgress if file else api.post
      if(heroFile){
        await uploadWithProgress('/api/admin/cms/gallery/hero/', fd, setProgress, 'POST')
      } else {
        await api.post('/api/admin/cms/gallery/hero/', fd, { isForm:true })
      }
      setHeroFile(null)
      await loadHero()
      setShowHeroEdit(false)
      setFeedback({ open:true, type:'success', title:'Gallery Hero saved', message:'Gallery Hero saved — live on frontend' })
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      setFeedback({ open:true, type:'error', title:'Save failed', message: isAuth ? 'Not staff — login at /login/ to persist' : (err.message || 'Save failed') })
    }finally{ setSaving(false); setProgress(0) }
  }

  return (
    <>
      <Topbar title="Gallery" subtitle={`${filtered.length} media items • Photos & videos across 4 categories`} onMenu={()=>setOpen(v=>!v)} actions={
        <div style={{display:'flex', gap:8}}>
          <button className="admin-btn" onClick={()=>setShowHeroEdit(v=>!v)} style={{borderRadius:0, border:'1.5px solid #e6e8ec'}}><span className="material-icons" style={{fontSize:18}}>{showHeroEdit ? 'close' : 'photo'}</span> {showHeroEdit ? 'Close Hero' : 'Edit Hero'}</button>
          <motion.button whileHover={{scale:1.03}} whileTap={{scale:0.97}} className="admin-primary-btn" onClick={openAdd} style={{borderRadius:0, border:'1.5px solid #f99652'}}><span className="material-icons" style={{fontSize:18}}>add_a_photo</span> Add Media</motion.button>
        </div>
      } />
      <PageMotion className="admin-content">
        {loading && <div style={{ fontSize:13, color:'#6b7280', marginBottom:10 }}>Loading live content…</div>}

        <div className="admin-chart-grid cols-2" style={{marginBottom:14}}>
          <motion.div className="admin-card admin-card--glass" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.06}}>
            <div className="admin-card-header"><h2>Category mix</h2><p>trainers / vehicles / success / bts</p></div>
            <div className="admin-card-body"><div className="admin-chart-wrap sm"><Donut data={categoryData.length?categoryData:[{name:'None',value:1}]} /></div></div>
          </motion.div>
          <motion.div className="admin-card admin-card--glass" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.10}}>
            <div className="admin-card-header"><h2>Media type</h2><p>photo vs video</p></div>
            <div className="admin-card-body"><div className="admin-chart-wrap sm"><BarSimple data={[{name:'Photo', value: items.filter(i=>!i.is_video).length},{name:'Video', value: items.filter(i=>i.is_video).length}]} color="#f99652" /></div></div>
          </motion.div>
        </div>
        <div className="admin-card" style={{ marginBottom:14 }}>
          <div className="admin-card-body" style={{ display:'flex', gap:10, alignItems:'center', flexWrap:'wrap' }}>
            {['all','trainers','vehicles','success','bts'].map(c=>(
              <button key={c} onClick={()=>setFilter(c)} className={filter===c ? 'admin-btn primary' : 'admin-btn'} style={{ textTransform:'capitalize', borderRadius:0, border: filter===c ? '1.5px solid #f99652' : '1.5px solid #e6e8ec' }}>{c==='bts' ? 'Behind the Scenes' : c}</button>
            ))}
            <span style={{ marginLeft:'auto', fontSize:12, color:'#6b7280' }}>Model: <code style={{fontSize:11}}>cms.GalleryItem</code> • Hero: <code style={{fontSize:11}}>cms.GalleryHero</code> {hero.image && <span style={{marginLeft:6, fontSize:11, color:'#0f62fe'}}>• Hero image live</span>}</span>
          </div>
        </div>

        {/* Tabular view with preview column — ensures images render */}
        <motion.div className="admin-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.12}} style={{ marginBottom:14 }}>
          <div className="admin-card-header"><h2>Media library</h2><p>Tabular view • Preview column with image rendering • Straight corners & orange outline</p></div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Preview</th><th>Title</th><th>Category</th><th>Type</th><th>Status</th><th>Order</th><th></th></tr></thead>
              <tbody>
                {filtered.map((item, idx)=>(
                  <motion.tr key={item.id} initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{delay:0.14+idx*0.02}} whileHover={{ backgroundColor:'#fdfdfd' }}>
                    <td>
                      <div style={{ width:64, height:40, borderRadius:0, overflow:'hidden', border:'1.5px solid #f99652', background:'#fff', display:'grid', placeItems:'center' }}>
                        {item.image ? <img src={item.image} alt={item.alt || item.title} style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : <span className="material-icons" style={{ fontSize:18, color:'#cbd0d8' }}>{item.is_video ? 'play_circle' : 'image'}</span>}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight:700, fontSize:13 }}>{item.title}</div>
                      <div style={{ fontSize:11, color:'#6b7280', maxWidth:240, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{item.description || '—'}</div>
                    </td>
                    <td><Badge tone={item.category==='trainers' ? 'success' : item.category==='vehicles' ? 'warning' : 'neutral'}>{item.category}</Badge></td>
                    <td><Badge tone={item.is_video ? 'warning' : 'neutral'}>{item.is_video ? `Video ${item.duration||''}`.trim() : 'Photo'}</Badge></td>
                    <td><Badge tone={item.is_active !== false ? 'success' : 'neutral'}>{item.is_active !== false ? 'Active' : 'Hidden'}</Badge></td>
                    <td style={{ fontSize:12, fontFamily:'monospace' }}>{item.order ?? 0}</td>
                    <td>
                      <div className="admin-actions-row">
                        <motion.button whileTap={{scale:0.94}} className="admin-btn-sm" onClick={()=>openEdit(item)} style={{borderRadius:0, border:'1.5px solid #e6e8ec'}}>Edit</motion.button>
                        <motion.button whileTap={{scale:0.94}} className="admin-btn-sm danger" onClick={()=>setConfirmDelete(item.id)} disabled={saving} style={{borderRadius:0}}>Delete</motion.button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
                {!filtered.length && !loading && <tr><td colSpan={7} style={{ textAlign:'center', padding:24, color:'#6b7280' }}>No items in this category</td></tr>}
              </tbody>
            </table>
          </div>
        </motion.div>

        {/* Grid cards kept for visual preview — also ensures images render */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(240px,1fr))', gap:14 }}>
          {filtered.map((item,idx)=>(
            <motion.div key={`grid-${item.id}`} className="admin-card" initial={{opacity:0,y:10,scale:0.98}} animate={{opacity:1,y:0,scale:1}} transition={{delay:0.12+idx*0.02}} whileHover={{y:-4, scale:1.01}} style={{ overflow:'hidden', borderRadius:0, border:'1.5px solid #e6e8ec' }}>
              <div style={{ height:140, background:'#f2f3f5', display:'grid', placeItems:'center', position:'relative', overflow:'hidden', borderBottom:'1px solid #e6e8ec' }}>
                {item.image ? <img src={item.image} alt={item.alt || item.title} style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : <span className="material-icons" style={{ fontSize:32, color:'#cbd0d8' }}>{item.is_video ? 'play_circle' : 'image'}</span>}
                {item.is_video && <span style={{ position:'absolute', right:8, bottom:8, background:'rgba(0,0,0,0.72)', color:'#fff', fontSize:11, padding:'2px 6px', borderRadius:999 }}>{item.duration || 'Video'}</span>}
                {!item.is_active && <span style={{ position:'absolute', left:8, top:8, background:'#ffefeb', color:'#b42318', fontSize:10, fontWeight:700, padding:'2px 6px', borderRadius:999, border:'1px solid #ffd7c8' }}>Hidden</span>}
              </div>
              <div style={{ padding:12 }}>
                <div style={{ fontWeight:700, fontSize:13, marginBottom:4 }}>{item.title}</div>
                <div style={{ fontSize:11, color:'#6b7280', marginBottom:8, minHeight:18 }}>{item.description || '—'}</div>
                <div style={{ display:'flex', gap:6, alignItems:'center', justifyContent:'space-between' }}>
                  <Badge tone={item.is_video ? 'warning' : 'neutral'}>{item.category}</Badge>
                  <div className="admin-actions-row"><button className="admin-btn-sm" style={{borderRadius:0}} onClick={()=>openEdit(item)}>Edit</button><button className="admin-btn-sm danger" style={{borderRadius:0}} onClick={()=>setConfirmDelete(item.id)} disabled={saving}>Delete</button></div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
        {!filtered.length && !loading && null}
        {!items.length && loading && <div style={{ padding:20, textAlign:'center', color:'#6b7280', fontSize:13 }}>Loading…</div>}

        {/* Popup modal for Add/Edit — straight corners orange outline, image preview thumbnail, progress bar */}
        <AdminModal open={showForm} onClose={()=>{ setShowForm(false); setEditing(null); setProgress(0)}} title={editing ? 'Edit Media' : 'New Media'} subtitle="Straight corners • Orange outline • Image preview & upload % • POST /api/admin/cms/gallery/items/">
          <form onSubmit={onSave}>
            <div className="admin-form-grid">
              <div className="admin-field"><label>Category</label><select value={form.category} onChange={e=>setForm({...form, category:e.target.value})} required>{CATEGORY_OPTIONS.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}</select></div>
              <div className="admin-field"><label>Title</label><input required value={form.title} onChange={e=>setForm({...form, title:e.target.value})} placeholder="Behind the Wheel" style={{borderRadius:0, border:'1.5px solid #f99652'}} /></div>
              <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Description</label><textarea value={form.description} onChange={e=>setForm({...form, description:e.target.value})} placeholder="Short caption…" style={{borderRadius:0, border:'1.5px solid #e6e8ec'}} /></div>
              <div className="admin-field"><label>Alt text</label><input value={form.alt} onChange={e=>setForm({...form, alt:e.target.value})} placeholder="Image alt for accessibility" style={{borderRadius:0}} /></div>
              <div className="admin-field"><label>Type</label><select value={String(form.is_video)} onChange={e=>setForm({...form, is_video:e.target.value==='true'})} style={{borderRadius:0}}><option value="false">Photo</option><option value="true">Video</option></select></div>
              <div className="admin-field"><label>Video URL (YouTube/Vimeo)</label><input value={form.video_url} onChange={e=>setForm({...form, video_url:e.target.value})} placeholder="https://…" style={{borderRadius:0}} /></div>
              <div className="admin-field"><label>Duration badge</label><input value={form.duration} onChange={e=>setForm({...form, duration:e.target.value})} placeholder="01:42" style={{borderRadius:0}} /></div>
              <div className="admin-field"><label>Order</label><input type="number" value={form.order} onChange={e=>setForm({...form, order:Number(e.target.value)})} style={{borderRadius:0}} /></div>
              <div className="admin-field"><label>Active</label><select value={String(form.is_active)} onChange={e=>setForm({...form, is_active:e.target.value==='true'})} style={{borderRadius:0}}><option value="true">Active</option><option value="false">Hidden</option></select></div>
              <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Image file → <code>image</code> (multipart)</label>
                {previewImage && <div style={{ width:140, height:90, border:'1.5px solid #f99652', borderRadius:0, overflow:'hidden', background:'#fff', display:'grid', placeItems:'center', marginBottom:8 }}><img src={previewImage} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}} /></div>}
                <input type="file" accept="image/*" onChange={e=>{ const f=e.target.files?.[0]||null; setForm(prev=>({ ...prev, image:f })); if(f) setPreviewImage(URL.createObjectURL(f)); else if(!editing) setPreviewImage(null) }} style={{borderRadius:0}} />
                {form.image && <small style={{fontSize:11, color:'#0f62fe'}}>{form.image.name} — preview via URL.createObjectURL</small>}
                {!form.image && previewImage && editing && <small style={{fontSize:11, color:'#6b7280'}}>Current image — choose a new file to replace</small>}
              </div>
              <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Video file → <code>video</code> (MP4, multipart)</label>
                <input type="file" accept="video/*" onChange={e=>{ const f=e.target.files?.[0]||null; setForm(prev=>({ ...prev, video:f })); setPreviewVideoName(f ? f.name : (editing?.video ? String(editing.video).split('/').pop() : '')) }} style={{borderRadius:0}} />
                {(form.video || previewVideoName) && <small style={{fontSize:11, color: form.video ? '#0f62fe' : '#6b7280'}}>{form.video ? `${form.video.name} — preview` : previewVideoName ? `Current: ${previewVideoName}` : ''} {form.video && '• will upload as video field via FormData {isForm:true}'}</small>}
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
              <button type="submit" className="admin-btn primary" disabled={saving} style={{borderRadius:0, border:'1.5px solid #f99652'}}>{saving ? `Saving ${progress}%…` : (editing ? 'Update' : 'Create')} Media</button>
            </div>
          </form>
        </AdminModal>

        {/* Hero edit as modal — retains endpoint /api/admin/cms/gallery/hero/ */}
        <AdminModal open={showHeroEdit} onClose={()=>setShowHeroEdit(false)} title="Gallery Hero" subtitle="cms.GalleryHero • Header on '/gallery' • POST /api/admin/cms/gallery/hero/">
          <form onSubmit={onSaveHero}>
            <div className="admin-form-grid">
              <div className="admin-field"><label>Eyebrow label</label><input value={hero.label} onChange={e=>setHero({...hero, label:e.target.value})} placeholder="VISUAL ARCHIVE" style={{borderRadius:0}} /></div>
              <div className="admin-field"><label>Active</label><select value={String(hero.is_active)} onChange={e=>setHero({...hero, is_active:e.target.value==='true'})} style={{borderRadius:0}}><option value="true">Active</option><option value="false">Hidden</option></select></div>
              <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Title</label><input value={hero.title} onChange={e=>setHero({...hero, title:e.target.value})} placeholder="Life Behind the Wheel" style={{borderRadius:0, border:'1.5px solid #f99652'}} /></div>
              <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Description</label><textarea value={hero.description} onChange={e=>setHero({...hero, description:e.target.value})} placeholder="Hero description…" style={{borderRadius:0}} /></div>
              <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Hero image</label>
                <div style={{ height:130, border:'1.5px solid #f99652', borderRadius:0, overflow:'hidden', display:'grid', placeItems:'center', background:'#fcfcfd' }}>
                  {hero.image ? <img src={hero.image} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : <span style={{fontSize:12,color:'#9aa1b1'}}>No image</span>}
                </div>
                <div style={{ display:'flex', gap:8, marginTop:8, alignItems:'center', flexWrap:'wrap' }}>
                  <label className="admin-btn" style={{cursor:'pointer', borderRadius:0, border:'1.5px solid #e6e8ec'}}>Upload<input type="file" accept="image/*" style={{display:'none'}} onChange={e=>{ const f=e.target.files?.[0]; if(f){ setHeroFile(f); setHero(prev=>({ ...prev, image: URL.createObjectURL(f) })) }}} /></label>
                  {heroFile && <span style={{ fontSize:11, color:'#0f62fe' }}>{heroFile.name}</span>}
                  {(hero.image || heroFile) && <button type="button" className="admin-btn" style={{borderRadius:0}} onClick={()=>{ setHeroFile(null); setHero({...hero, image:null})}}>Remove</button>}
                </div>
                {heroFile && <small style={{ fontSize:11, color:'#6b7280' }}>Will upload as <code>image</code> via FormData to POST /api/admin/cms/gallery/hero/ (credentials include) — {progress}%</small>}
                {saving && progress>0 && <div style={{ marginTop:8, height:6, background:'#f2f3f5', borderRadius:0, overflow:'hidden', border:'1px solid #ffd7b8' }}><div style={{ width:`${progress}%`, height:'100%', background:'#f99652', transition:'width 0.2s' }} /></div>}
              </div>
            </div>
            <div className="admin-form-actions" style={{marginTop:12}}>
              <button type="button" className="admin-btn" onClick={()=>setShowHeroEdit(false)} disabled={saving} style={{borderRadius:0, border:'1.5px solid #e6e8ec'}}>Cancel</button>
              <button className="admin-btn primary" type="submit" disabled={saving} style={{borderRadius:0, border:'1.5px solid #f99652'}}>{saving ? `Saving ${progress}%…` : 'Save Gallery Hero'}</button>
              <a href="/api/cms/gallery/" target="_blank" rel="noreferrer" className="admin-btn" style={{ textDecoration:'none', borderRadius:0 }}>View JSON</a>
            </div>
          </form>
        </AdminModal>

        {/* Delete confirm */}
        <AdminModal open={!!confirmDelete} onClose={()=>setConfirmDelete(null)} title="Confirm delete" subtitle="DELETE /api/admin/cms/gallery/items/<id>/ — removes from live frontend">
          <p style={{fontSize:13, color:'#475467'}}>Are you sure you want to delete this media item? This cannot be undone.</p>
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
