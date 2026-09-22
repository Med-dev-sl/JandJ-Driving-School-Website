import { useEffect, useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useOutletContext } from 'react-router-dom'
import Topbar from '../components/Topbar'
import { Badge } from '../components/DataTable'
import { PageMotion } from '../components/Motion'
import { Donut, BarSimple } from '../components/Charts'
import { api, safeGet } from '../api/client'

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
  const [toast, setToast] = useState('')
  const [toastTone, setToastTone] = useState('success')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [showHeroEdit, setShowHeroEdit] = useState(false)
  const [form, setForm] = useState({
    category:'trainers', title:'', description:'', alt:'', is_video:false, video_url:'', duration:'', order:0, is_active:true, image:null, video:null
  })
  const [previewImage, setPreviewImage] = useState(null)
  const [previewVideoName, setPreviewVideoName] = useState('')

  const categoryData = useMemo(()=>{ const m={}; items.forEach(i=>{m[i.category]=(m[i.category]||0)+1}); return Object.entries(m).map(([name,value])=>({name,value}))},[items])

  const flash = (msg, tone='success')=>{ setToast(msg); setToastTone(tone); setTimeout(()=>setToast(''), 3000) }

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
    if(!form.title.trim()) return flash('Title is required','error')
    setSaving(true)
    try{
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

      if(editing){
        await api.put(`/api/admin/cms/gallery/items/${editing.id}/`, fd, { isForm:true })
        flash('Media updated — live on frontend')
      }else{
        await api.post('/api/admin/cms/gallery/items/', fd, { isForm:true })
        flash('Media created — live on frontend')
      }
      await loadItems()
      setShowForm(false); setEditing(null)
      setForm({ category:'trainers', title:'', description:'', alt:'', is_video:false, video_url:'', duration:'', order:0, is_active:true, image:null, video:null })
      setPreviewImage(null); setPreviewVideoName('')
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      flash(isAuth ? 'Not staff — login at /login/ to persist (demo fallback)' : (err.message || 'Save failed'), isAuth ? 'warning' : 'error')
      if(isAuth){
        // demo fallback to keep UI responsive
        if(editing){
          setItems(list=> list.map(x=> x.id===editing.id ? { ...x, ...form, image: previewImage || x.image } : x))
        } else {
          setItems(list=> [{ id: Date.now(), ...form, image: previewImage, video: previewVideoName }, ...list])
        }
        setShowForm(false); setEditing(null)
      }
    }finally{ setSaving(false) }
  }

  const onDelete = async (id)=>{
    if(!confirm('Delete this media item?')) return
    setSaving(true)
    try{
      await api.del(`/api/admin/cms/gallery/items/${id}/`)
      flash('Deleted — live')
      await loadItems()
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){
        setItems(list=> list.filter(x=> x.id!==id))
        flash('Deleted locally (demo) — login as staff to persist','warning')
      } else flash(err.message || 'Delete failed','error')
    }finally{ setSaving(false) }
  }

  const onSaveHero = async (e)=>{
    e?.preventDefault()
    setSaving(true)
    try{
      const fd = new FormData()
      fd.append('label', hero.label || '')
      fd.append('title', hero.title || '')
      fd.append('description', hero.description || '')
      fd.append('is_active', String(!!hero.is_active))
      if(heroFile) fd.append('image', heroFile)
      await api.post('/api/admin/cms/gallery/hero/', fd, { isForm:true })
      flash('Gallery Hero saved — live on frontend')
      setHeroFile(null)
      await loadHero()
      setShowHeroEdit(false)
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      flash(isAuth ? 'Not staff — login at /login/ to persist' : (err.message || 'Save failed'), isAuth ? 'warning' : 'error')
    }finally{ setSaving(false) }
  }

  return (
    <>
      <Topbar title="Gallery" subtitle={`${filtered.length} media items • Photos & videos across 4 categories`} onMenu={()=>setOpen(v=>!v)} actions={
        <div style={{display:'flex', gap:8}}>
          <button className="admin-btn" onClick={()=>setShowHeroEdit(v=>!v)}><span className="material-icons" style={{fontSize:18}}>{showHeroEdit ? 'close' : 'photo'}</span> {showHeroEdit ? 'Close Hero' : 'Edit Hero'}</button>
          <motion.button whileHover={{scale:1.03}} whileTap={{scale:0.97}} className="admin-primary-btn" onClick={openAdd}><span className="material-icons" style={{fontSize:18}}>add_a_photo</span> Add Media</motion.button>
        </div>
      } />
      <PageMotion className="admin-content">
        {toast && <div className={`admin-alert ${toastTone==='error'?'error': toastTone==='warning'?'warning':'success'}`} style={{ marginBottom:12 }}>{toast}</div>}
        {loading && <div style={{ fontSize:13, color:'#6b7280', marginBottom:10 }}>Loading live content…</div>}

        <AnimatePresence>
          {showHeroEdit && (
            <motion.div className="admin-card" style={{ marginBottom:14 }} initial={{opacity:0, y:12}} animate={{opacity:1,y:0}} exit={{opacity:0,y:8}}>
              <div className="admin-card-header"><div><h2>Gallery Hero</h2><p>cms.GalleryHero • Header on “/gallery” • GET/POST /api/admin/cms/gallery/hero/</p></div><button className="admin-btn" onClick={()=>setShowHeroEdit(false)}>Close</button></div>
              <form onSubmit={onSaveHero} className="admin-card-body">
                <div className="admin-form-grid">
                  <div className="admin-field"><label>Eyebrow label</label><input value={hero.label} onChange={e=>setHero({...hero, label:e.target.value})} placeholder="VISUAL ARCHIVE" /></div>
                  <div className="admin-field"><label>Active</label><select value={String(hero.is_active)} onChange={e=>setHero({...hero, is_active:e.target.value==='true'})}><option value="true">Active</option><option value="false">Hidden</option></select></div>
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Title</label><input value={hero.title} onChange={e=>setHero({...hero, title:e.target.value})} placeholder="Life Behind the Wheel" /></div>
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Description</label><textarea value={hero.description} onChange={e=>setHero({...hero, description:e.target.value})} placeholder="Hero description…" /></div>
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Hero image</label>
                    <div style={{ height:130, border:'1px dashed #d9dce1', borderRadius:10, overflow:'hidden', display:'grid', placeItems:'center', background:'#fcfcfd' }}>
                      {hero.image ? <img src={hero.image} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : <span style={{fontSize:12,color:'#9aa1b1'}}>No image</span>}
                    </div>
                    <div style={{ display:'flex', gap:8, marginTop:8, alignItems:'center', flexWrap:'wrap' }}>
                      <label className="admin-btn" style={{cursor:'pointer'}}>Upload<input type="file" accept="image/*" style={{display:'none'}} onChange={e=>{ const f=e.target.files?.[0]; if(f){ setHeroFile(f); setHero(prev=>({ ...prev, image: URL.createObjectURL(f) })) }}} /></label>
                      {heroFile && <span style={{ fontSize:11, color:'#0f62fe' }}>{heroFile.name}</span>}
                      {(hero.image || heroFile) && <button type="button" className="admin-btn" onClick={()=>{ setHeroFile(null); setHero({...hero, image:null})}}>Remove</button>}
                    </div>
                    {heroFile && <small style={{ fontSize:11, color:'#6b7280' }}>Will upload as <code>image</code> via FormData to POST /api/admin/cms/gallery/hero/ (credentials include)</small>}
                  </div>
                </div>
                <div className="admin-form-actions"><button type="button" className="admin-btn" onClick={()=>setShowHeroEdit(false)} disabled={saving}>Cancel</button><button className="admin-btn primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save Gallery Hero'}</button><a href="/api/cms/gallery/" target="_blank" rel="noreferrer" className="admin-btn" style={{ textDecoration:'none' }}>View JSON</a></div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showForm && (
            <motion.div className="admin-card" style={{ marginBottom:14 }} initial={{opacity:0, y:12, scale:0.98}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:8}} transition={{duration:0.28, ease:[0.2,0.8,0.2,1]}}>
              <div className="admin-card-header"><h2>{editing ? 'Edit Media' : 'New Media'}</h2><motion.button whileTap={{scale:0.96}} className="admin-btn" onClick={()=>{ setShowForm(false); setEditing(null)}}>Close</motion.button></div>
              <motion.form onSubmit={onSave} className="admin-card-body" initial={{opacity:0}} animate={{opacity:1}}>
                <div className="admin-form-grid">
                  <div className="admin-field"><label>Category</label><select value={form.category} onChange={e=>setForm({...form, category:e.target.value})} required>{CATEGORY_OPTIONS.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}</select></div>
                  <div className="admin-field"><label>Title</label><input required value={form.title} onChange={e=>setForm({...form, title:e.target.value})} placeholder="Behind the Wheel" /></div>
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Description</label><textarea value={form.description} onChange={e=>setForm({...form, description:e.target.value})} placeholder="Short caption…" /></div>
                  <div className="admin-field"><label>Alt text</label><input value={form.alt} onChange={e=>setForm({...form, alt:e.target.value})} placeholder="Image alt for accessibility" /></div>
                  <div className="admin-field"><label>Type</label><select value={String(form.is_video)} onChange={e=>setForm({...form, is_video:e.target.value==='true'})}><option value="false">Photo</option><option value="true">Video</option></select></div>
                  <div className="admin-field"><label>Video URL (YouTube/Vimeo)</label><input value={form.video_url} onChange={e=>setForm({...form, video_url:e.target.value})} placeholder="https://…" /></div>
                  <div className="admin-field"><label>Duration badge</label><input value={form.duration} onChange={e=>setForm({...form, duration:e.target.value})} placeholder="01:42" /></div>
                  <div className="admin-field"><label>Order</label><input type="number" value={form.order} onChange={e=>setForm({...form, order:Number(e.target.value)})} /></div>
                  <div className="admin-field"><label>Active</label><select value={String(form.is_active)} onChange={e=>setForm({...form, is_active:e.target.value==='true'})}><option value="true">Active</option><option value="false">Hidden</option></select></div>
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Image file → <code>image</code> (multipart)</label>
                    {previewImage && <div style={{ height:120, border:'1px solid #e6e8ec', borderRadius:10, overflow:'hidden', display:'grid', placeItems:'center', background:'#f2f3f5', marginBottom:8 }}><img src={previewImage} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}} /></div>}
                    <input type="file" accept="image/*" onChange={e=>{ const f=e.target.files?.[0]||null; setForm(prev=>({ ...prev, image:f })); if(f) setPreviewImage(URL.createObjectURL(f)); else if(!editing) setPreviewImage(null) }} />
                    {form.image && <small style={{fontSize:11, color:'#0f62fe'}}>{form.image.name} — preview via URL.createObjectURL</small>}
                    {!form.image && previewImage && editing && <small style={{fontSize:11, color:'#6b7280'}}>Current image — choose a new file to replace</small>}
                  </div>
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Video file → <code>video</code> (MP4, multipart)</label>
                    <input type="file" accept="video/*" onChange={e=>{ const f=e.target.files?.[0]||null; setForm(prev=>({ ...prev, video:f })); setPreviewVideoName(f ? f.name : (editing?.video ? String(editing.video).split('/').pop() : '')) }} />
                    {(form.video || previewVideoName) && <small style={{fontSize:11, color: form.video ? '#0f62fe' : '#6b7280'}}>{form.video ? `${form.video.name} — preview` : previewVideoName ? `Current: ${previewVideoName}` : ''} {form.video && '• will upload as video field via FormData {isForm:true}'}</small>}
                  </div>
                </div>
                <div className="admin-form-actions"><motion.button whileTap={{scale:0.96}} type="button" className="admin-btn" onClick={()=>{ setShowForm(false); setEditing(null)}} disabled={saving}>Cancel</motion.button><motion.button whileHover={{scale:1.02}} whileTap={{scale:0.98}} className="admin-btn primary" type="submit" disabled={saving}>{saving ? 'Saving…' : (editing ? 'Update' : 'Create')} Media</motion.button></div>
              </motion.form>
            </motion.div>
          )}
        </AnimatePresence>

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
              <button key={c} onClick={()=>setFilter(c)} className={filter===c ? 'admin-btn primary' : 'admin-btn'} style={{ textTransform:'capitalize' }}>{c==='bts' ? 'Behind the Scenes' : c}</button>
            ))}
            <span style={{ marginLeft:'auto', fontSize:12, color:'#6b7280' }}>Model: <code style={{fontSize:11}}>cms.GalleryItem</code> • Hero: <code style={{fontSize:11}}>cms.GalleryHero</code> {hero.image && <span style={{marginLeft:6, fontSize:11, color:'#0f62fe'}}>• Hero image live</span>}</span>
          </div>
        </div>

        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(240px,1fr))', gap:14 }}>
          {filtered.map((item,idx)=>(
            <motion.div key={item.id} className="admin-card" initial={{opacity:0,y:10,scale:0.98}} animate={{opacity:1,y:0,scale:1}} transition={{delay:0.12+idx*0.02}} whileHover={{y:-4, scale:1.01}} style={{ overflow:'hidden' }}>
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
                  <div className="admin-actions-row"><button className="admin-btn-sm" onClick={()=>openEdit(item)}>Edit</button><button className="admin-btn-sm danger" onClick={()=>onDelete(item.id)} disabled={saving}>Delete</button></div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
        {!filtered.length && !loading && <motion.div className="admin-card" initial={{opacity:0}} animate={{opacity:1}} style={{ marginTop:14 }}><div style={{ padding:20, textAlign:'center', color:'#6b7280', fontSize:13 }}>No items in this category</div></motion.div>}
        {!items.length && loading && <div style={{ padding:20, textAlign:'center', color:'#6b7280', fontSize:13 }}>Loading…</div>}
      </PageMotion>
    </>
  )
}
