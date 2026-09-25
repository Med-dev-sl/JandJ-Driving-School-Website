import { motion, AnimatePresence } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Topbar from '../components/Topbar'
import { Donut, BarSimple } from '../components/Charts'
import { PageMotion } from '../components/Motion'
import { api, safeGet, uploadWithProgress } from '../api/client'
import AdminModal from '../components/AdminModal'
import FeedbackModal from '../components/FeedbackModal'

const heroTabs = ['Home Banner','Home Mission','Program Hero','Gallery Hero']

export default function Banners() {
  const { setOpen } = useOutletContext()
  const [tab, setTab] = useState('Home Banner')
  const [banner, setBanner] = useState({ title:'Welcome to J & J Driving School', subtitle:'Your trusted partner in safe and professional driving education.', announcement:'Enrollments open — Intensive Bootcamp starts next Monday!', is_active:true, image:null })
  const [bannerId, setBannerId] = useState(null)
  const [bannerFile, setBannerFile] = useState(null)
  const [mission, setMission] = useState({ label:'OUR MISSION', title:'Redefining Driver Education.', description:'Blending safety science and psychology…', description_2:'Second paragraph about our approach.', image:null, image_alt:'Mission image', feature1_icon:'verified', feature1_title:'Certified Instructors', feature1_description:'State-licensed experts…', feature2_icon:'psychology', feature2_title:'Focus on Psychology', feature2_description:'We address driving anxiety…', is_active:true })
  const [missionFile, setMissionFile] = useState(null)
  const [programHero, setProgramHero] = useState({ title:'Our Programs', description:'Flexible courses for every driver…', banner_image:null, why_title:'Why Choose Us', why_description:'Reasons to pick J & J', is_active:true })
  const [programHeroFile, setProgramHeroFile] = useState(null)
  const [reasons, setReasons] = useState([
    { id:1, icon:'speed', title:'Accelerated Learning', description:'Get road-ready in weeks, not months.', icon_color:'#f99652', order:0 },
    { id:2, icon:'verified', title:'Certified Experts', description:'All instructors are state-licensed.', icon_color:'#f99652', order:1 },
  ])
  const [galleryHero, setGalleryHero] = useState({ label:'VISUAL ARCHIVE', title:'Life Behind the Wheel', description:'Photos and videos from our campus.', image:null, is_active:true })
  const [galleryFile, setGalleryFile] = useState(null)
  const [toast, setToast] = useState('')
  const [toastTone, setToastTone] = useState('success')
  const [reasonForm, setReasonForm] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [progress, setProgress] = useState(0)
  const [feedback, setFeedback] = useState({ open:false, type:'success', title:'', message:'' })
  const [confirmDelete, setConfirmDelete] = useState(null)

  const flash = (m, tone='success')=>{ setToast(m); setToastTone(tone); setTimeout(()=>setToast(''), 3000) }

  // ── load helpers ──
  const loadBanner = async () => {
    try{
      const data = await api.get('/api/admin/cms/banners/')
      if(data?.ok && data.items?.length){
        const b = data.items[0]
        setBannerId(b.id)
        setBanner(prev=>({ ...prev, title:b.title, subtitle:b.subtitle, announcement:b.announcement, is_active:b.is_active, image:b.image || prev.image }))
        return
      }
    }catch(e){
      if(e.status && ![401,403,404].includes(e.status)) console.warn('[Banners] admin banners load', e.message)
    }
    const d = await safeGet('/api/cms/banner/', null)
    if(d) setBanner(b=>({ ...b, ...d, image: d.image || b.image }))
  }
  const loadMission = async () => {
    try{
      const data = await api.get('/api/admin/cms/home-mission/')
      const m = data?.item || data?.mission || data
      if(m && (m.title || m.label)){
        setMission(prev=>({ ...prev,
          label: m.label ?? prev.label,
          title: m.title ?? prev.title,
          description: m.description ?? prev.description,
          description_2: m.description_2 ?? prev.description_2,
          image: m.image ?? prev.image,
          image_alt: m.image_alt ?? prev.image_alt,
          feature1_icon: m.feature1_icon ?? prev.feature1_icon,
          feature1_title: m.feature1_title ?? prev.feature1_title,
          feature1_description: m.feature1_description ?? prev.feature1_description,
          feature2_icon: m.feature2_icon ?? prev.feature2_icon,
          feature2_title: m.feature2_title ?? prev.feature2_title,
          feature2_description: m.feature2_description ?? prev.feature2_description,
          is_active: m.is_active ?? prev.is_active,
        }))
        return
      }
    }catch(e){ if(e.status && ![401,403,404].includes(e.status)) console.warn('[Banners] admin mission load', e.message) }
    const d = await safeGet('/api/cms/mission/', null)
    if(d) setMission(m=>({ ...m, label:d.label||m.label, title:d.title||m.title, description:d.description||m.description, description_2:d.description_2||m.description_2, image:d.image||m.image, image_alt:d.image_alt||m.image_alt, feature1_icon:d.features?.[0]?.icon||m.feature1_icon, feature1_title:d.features?.[0]?.title||m.feature1_title, feature1_description:d.features?.[0]?.description||m.feature1_description, feature2_icon:d.features?.[1]?.icon||m.feature2_icon, feature2_title:d.features?.[1]?.title||m.feature2_title, feature2_description:d.features?.[1]?.description||m.feature2_description }))
  }
  const loadProgramHero = async () => {
    try{
      const data = await api.get('/api/admin/cms/program-hero/')
      const h = data?.hero
      if(h){
        setProgramHero(prev=>({ ...prev, title:h.title ?? prev.title, description:h.description ?? prev.description, banner_image:h.banner_image ?? prev.banner_image, why_title:h.why_title ?? prev.why_title, why_description:h.why_description ?? prev.why_description, is_active:h.is_active ?? prev.is_active }))
      }
    }catch(e){ if(e.status && ![401,403,404].includes(e.status)) console.warn('[Banners] admin program-hero load', e.message) }
    const d = await safeGet('/api/cms/programs/', null)
    if(d?.hero) setProgramHero(p=>({ ...p, title:d.hero.title||p.title, description:d.hero.description||p.description, banner_image:d.hero.banner_image||p.banner_image, why_title:d.hero.why_title||p.why_title, why_description:d.hero.why_description||p.why_description }))
    if(d?.reasons) setReasons(d.reasons.map((r,i)=>({ id:r.id||i, icon:r.icon, title:r.title, description:r.description, icon_color:r.icon_color||'#f99652', order:r.order??i })))
  }
  const loadReasons = async () => {
    try{
      const data = await api.get('/api/admin/cms/why-choose/')
      if(data?.ok && Array.isArray(data.items)){
        setReasons(data.items.map(r=>({ id:r.id, icon:r.icon, title:r.title, description:r.description, icon_color:r.icon_color||'#f99652', order:r.order??0 })))
      }
    }catch(e){ if(e.status && ![401,403,404].includes(e.status)) console.warn('[Banners] admin why-choose load', e.message) }
  }
  const loadGalleryHero = async () => {
    try{
      const data = await api.get('/api/admin/cms/gallery/hero/')
      const h = data?.hero
      if(h){
        setGalleryHero(prev=>({ ...prev, label:h.label ?? prev.label, title:h.title ?? prev.title, description:h.description ?? prev.description, image:h.image ?? prev.image, is_active:h.is_active ?? prev.is_active }))
        return
      }
    }catch(e){ if(e.status && ![401,403,404].includes(e.status)) console.warn('[Banners] admin gallery hero load', e.message) }
    const d = await safeGet('/api/cms/gallery/', null)
    if(d?.hero) setGalleryHero(g=>({ ...g, label:d.hero.label||g.label, title:d.hero.title||g.title, description:d.hero.description||g.description, image:d.hero.image||g.image }))
  }

  useEffect(()=>{
    let cancelled=false
    setLoading(true)
    Promise.all([loadBanner(), loadMission(), loadProgramHero(), loadReasons(), loadGalleryHero()]).finally(()=>{
      if(!cancelled) setLoading(false)
    })
    return()=>{ cancelled=true }
  },[])

  const Field = ({ label, value, onChange, placeholder, textarea }) => (
    <div className="admin-field"><label>{label}</label>{textarea ? <textarea value={value||''} onChange={e=>onChange(e.target.value)} placeholder={placeholder} /> : <input value={value||''} onChange={e=>onChange(e.target.value)} placeholder={placeholder} />}</div>
  )

  const saveCurrent = async (e)=>{
    e?.preventDefault()
    setSaving(true); setProgress(0)
    try{
      if(tab==='Home Banner'){
        const fd = new FormData()
        fd.append('title', banner.title||'')
        fd.append('subtitle', banner.subtitle||'')
        fd.append('announcement', banner.announcement||'')
        fd.append('is_active', String(banner.is_active))
        if(bannerFile) fd.append('image', bannerFile)
        let res
        if(bannerId){
          res = await uploadWithProgress(`/api/admin/cms/banners/${bannerId}/`, fd, setProgress, 'PUT')
        }else{
          res = await uploadWithProgress('/api/admin/cms/banners/', fd, setProgress, 'POST')
          if(res?.id) setBannerId(res.id)
        }
        flash('Home Banner saved — live on frontend')
        setFeedback({ open:true, type:'success', title:'Home Banner saved', message:'Home Banner saved — live on frontend' })
        setBannerFile(null)
        await loadBanner()
      }else if(tab==='Home Mission'){
        const fd = new FormData()
        fd.append('label', mission.label||'')
        fd.append('title', mission.title||'')
        fd.append('description', mission.description||'')
        fd.append('description_2', mission.description_2||'')
        fd.append('image_alt', mission.image_alt||'')
        fd.append('feature1_icon', mission.feature1_icon||'')
        fd.append('feature1_title', mission.feature1_title||'')
        fd.append('feature1_description', mission.feature1_description||'')
        fd.append('feature2_icon', mission.feature2_icon||'')
        fd.append('feature2_title', mission.feature2_title||'')
        fd.append('feature2_description', mission.feature2_description||'')
        fd.append('is_active', String(mission.is_active))
        if(missionFile) fd.append('image', missionFile)
        await uploadWithProgress('/api/admin/cms/home-mission/', fd, setProgress, 'POST')
        flash('Home Mission saved — live on frontend')
        setFeedback({ open:true, type:'success', title:'Home Mission saved', message:'Home Mission saved — live on frontend' })
        setMissionFile(null)
        await loadMission()
      }else if(tab==='Program Hero'){
        const fd = new FormData()
        fd.append('title', programHero.title||'')
        fd.append('description', programHero.description||'')
        fd.append('why_title', programHero.why_title||'')
        fd.append('why_description', programHero.why_description||'')
        fd.append('is_active', String(programHero.is_active))
        if(programHeroFile) fd.append('banner_image', programHeroFile)
        await uploadWithProgress('/api/admin/cms/program-hero/', fd, setProgress, 'POST')
        flash('Program Hero saved — live on frontend')
        setFeedback({ open:true, type:'success', title:'Program Hero saved', message:'Program Hero saved — live on frontend' })
        setProgramHeroFile(null)
        await loadProgramHero()
      }else if(tab==='Gallery Hero'){
        const fd = new FormData()
        fd.append('label', galleryHero.label||'')
        fd.append('title', galleryHero.title||'')
        fd.append('description', galleryHero.description||'')
        fd.append('is_active', String(galleryHero.is_active))
        if(galleryFile) fd.append('image', galleryFile)
        await uploadWithProgress('/api/admin/cms/gallery/hero/', fd, setProgress, 'POST')
        flash('Gallery Hero saved — live on frontend')
        setFeedback({ open:true, type:'success', title:'Gallery Hero saved', message:'Gallery Hero saved — live on frontend' })
        setGalleryFile(null)
        await loadGalleryHero()
      }
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      const msg = isAuth ? 'Not staff — login at /login/ to persist (demo fallback)' : (err.message || 'Save failed')
      flash(msg, isAuth ? 'warning' : 'error')
      setFeedback({ open:true, type:'error', title: isAuth ? 'Not authorized' : 'Save failed', message: msg })
    }finally{ setSaving(false); setProgress(0) }
  }

  const saveReason = async (e)=>{
    e.preventDefault()
    if(!reasonForm.title) {
      setFeedback({ open:true, type:'error', title:'Validation', message:'Title required' })
      return flash('Title required','error')
    }
    setSaving(true)
    try{
      const payload = { icon: reasonForm.icon, title: reasonForm.title, description: reasonForm.description, icon_color: reasonForm.icon_color||'#f99652', order: Number(reasonForm.order)||0 }
      if(reasonForm.id && !String(reasonForm.id).startsWith('tmp')){
        await api.put(`/api/admin/cms/why-choose/${reasonForm.id}/`, payload)
        flash('Reason updated — live')
        setFeedback({ open:true, type:'success', title:'Reason updated', message:'Reason updated — live' })
      }else{
        try{ await api.post('/api/admin/cms/why-choose/', payload) }
        catch(err){
          if(err.data?.error?.includes('Create ProgramHero first')){
            const fd = new FormData()
            fd.append('title', programHero.title||'Our Programs')
            fd.append('description', programHero.description||'')
            fd.append('why_title', programHero.why_title||'Why Choose Us')
            fd.append('why_description', programHero.why_description||'')
            await uploadWithProgress('/api/admin/cms/program-hero/', fd, setProgress, 'POST')
            await api.post('/api/admin/cms/why-choose/', payload)
          } else throw err
        }
        flash('Reason added — live')
        setFeedback({ open:true, type:'success', title:'Reason added', message:'Reason added — live' })
      }
      await loadReasons()
      setReasonForm(null)
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){
        if(reasonForm.id){ setReasons(l=> l.map(x=> x.id===reasonForm.id ? { ...reasonForm } : x)); flash('Reason updated (demo) — login as staff to persist','warning')}
        else { setReasons(l=> [{ id:Date.now(), ...reasonForm }, ...l]); flash('Reason added (demo)','warning')}
        setFeedback({ open:true, type:'error', title:'Not staff — demo save', message:'Not staff — login at /login/ to persist (demo fallback). Saved locally.' })
        setReasonForm(null)
      } else {
        flash(err.message || 'Save failed','error')
        setFeedback({ open:true, type:'error', title:'Save failed', message: err.message || 'Save failed' })
      }
    }finally{ setSaving(false) }
  }

  const deleteReason = async ()=>{
    if(!confirmDelete) return
    const id = confirmDelete
    setSaving(true)
    try{
      await api.del(`/api/admin/cms/why-choose/${id}/`)
      flash('Reason deleted — live')
      setFeedback({ open:true, type:'success', title:'Deleted', message:'Reason deleted — live' })
      await loadReasons()
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){
        setReasons(l=>l.filter(x=>x.id!==id))
        flash('Deleted locally (demo) — login as staff to persist','warning')
        setFeedback({ open:true, type:'error', title:'Deleted locally', message:'Deleted locally (demo) — login as staff to persist' })
      } else {
        flash(err.message || 'Delete failed','error')
        setFeedback({ open:true, type:'error', title:'Delete failed', message: err.message || 'Delete failed' })
      }
    }finally{ setSaving(false); setConfirmDelete(null) }
  }

  return (
    <>
      <Topbar title="Banners & Heroes" subtitle="All hero sections across the site — editable live via Django admin API" onMenu={()=>setOpen(v=>!v)} actions={<button className="admin-primary-btn" onClick={saveCurrent} disabled={saving || loading} style={{opacity: saving||loading?0.7:1, borderRadius:0, border:'1.5px solid #f99652'}}><span className="material-icons" style={{fontSize:18}}>{saving?'hourglass_empty':'save'}</span> {saving? `Saving ${progress>0?progress+'%…':'…'}`:`Save ${tab}`}</button>} />
      <PageMotion className="admin-content">
        {toast && <div className={`admin-alert ${toastTone==='error'?'error': toastTone==='warning'?'warning':'success'}`}>{toast}</div>}
        {loading && <div style={{ fontSize:13, color:'#6b7280', marginBottom:10 }}>Loading live content…</div>}
        <div style={{ display:'flex', gap:8, marginBottom:14, flexWrap:'wrap' }}>
          {heroTabs.map(t=> <button key={t} onClick={()=>setTab(t)} className={tab===t ? 'admin-btn primary' : 'admin-btn'} style={{ borderRadius:0, border: tab===t ? '1.5px solid #f99652' : '1.5px solid #e6e8ec' }}>{t}</button>)}
          <span style={{ marginLeft:'auto', fontSize:11, color:'#9aa1b1', alignSelf:'center' }}>React-managed • Live Django API at /api/admin/cms/…</span>
        </div>

        {saving && progress>0 && (
          <div style={{ marginBottom:12 }}>
            <div style={{ height:6, background:'#f2f3f5', borderRadius:0, overflow:'hidden', border:'1px solid #ffd7b8' }}><div style={{ width:`${progress}%`, height:'100%', background:'#f99652', transition:'width 0.2s' }} /></div>
            <small style={{fontSize:11, color:'#6b7280'}}>{progress}% uploading…</small>
          </div>
        )}

        {tab==='Home Banner' && (
          <motion.div className="admin-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.06}} style={{ borderRadius:0, border:'1.5px solid #e6e8ec' }}>
            <div className="admin-card-header"><h2>Home Banner</h2><p>cms.HomeBanner • Shown on “/” hero + announcement bar {bannerId?`• #${bannerId}`:''} • POST/PUT /api/admin/cms/banners/</p></div>
            <form onSubmit={saveCurrent} className="admin-card-body">
              <div style={{ display:'grid', gap:12 }}>
                <div className="admin-form-grid">
                  <Field label="Title" value={banner.title} onChange={v=>setBanner({...banner, title:v})} placeholder="Welcome title" />
                  <div className="admin-field"><label>Active</label><select value={String(banner.is_active)} onChange={e=>setBanner({...banner, is_active:e.target.value==='true'})} style={{borderRadius:0}}><option value="true">Active</option><option value="false">Hidden</option></select></div>
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Subtitle</label><textarea value={banner.subtitle} onChange={e=>setBanner({...banner, subtitle:e.target.value})} placeholder="Subtitle" style={{borderRadius:0}} /></div>
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Announcement (top bar)</label><textarea value={banner.announcement} onChange={e=>setBanner({...banner, announcement:e.target.value})} placeholder="Announcement text" style={{borderRadius:0}} /></div>
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Banner image → <code>image</code></label>
                    <div style={{ height:140, border:'1.5px solid #f99652', borderRadius:0, display:'grid', placeItems:'center', background:'#fcfcfd', overflow:'hidden' }}>
                      {banner.image ? <img src={banner.image} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : <span style={{ fontSize:12, color:'#9aa1b1' }}>No image</span>}
                    </div>
                    <div style={{ display:'flex', gap:8, marginTop:8, alignItems:'center', flexWrap:'wrap' }}>
                      <label className="admin-btn" style={{ cursor:'pointer', borderRadius:0, border:'1.5px solid #e6e8ec' }}>Upload<input type="file" accept="image/*" style={{display:'none'}} onChange={e=>{ const f=e.target.files?.[0]; if(f){ setBannerFile(f); setBanner(prev=>({ ...prev, image: URL.createObjectURL(f) })) }}} /></label>
                      {bannerFile && <span style={{ fontSize:11, color:'#0f62fe' }}>{bannerFile.name} — preview via URL.createObjectURL</span>}
                      {(banner.image || bannerFile) && <button type="button" className="admin-btn" style={{borderRadius:0}} onClick={()=>{ setBannerFile(null); setBanner({...banner, image:null})}}>Remove</button>}
                    </div>
                    {bannerFile && <small style={{ fontSize:11, color:'#6b7280', marginTop:4, display:'block' }}>Will upload as <code>image</code> to {bannerId?`PUT /api/admin/cms/banners/${bannerId}/`:'POST /api/admin/cms/banners/'} (FormData, uploadWithProgress, {progress}%)</small>}
                    {saving && progress>0 && <div style={{ marginTop:8, height:6, background:'#f2f3f5', borderRadius:0, overflow:'hidden', border:'1px solid #ffd7b8' }}><div style={{ width:`${progress}%`, height:'100%', background:'#f99652', transition:'width 0.2s' }} /></div>}
                  </div>
                </div>
                <div className="admin-form-actions"><button className="admin-btn primary" type="submit" disabled={saving} style={{borderRadius:0, border:'1.5px solid #f99652'}}>{saving?`Saving ${progress}%…`:'Save Home Banner'}</button><a href="/api/cms/banner/" target="_blank" rel="noreferrer" className="admin-btn" style={{ textDecoration:'none', borderRadius:0 }}>View JSON</a></div>
              </div>
            </form>
          </motion.div>
        )}

        {tab==='Home Mission' && (
          <motion.div className="admin-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.06}} style={{ borderRadius:0, border:'1.5px solid #e6e8ec' }}>
            <div className="admin-card-header"><h2>Home Mission</h2><p>cms.HomeMission • “Our Mission” section on “/” (below stats) • POST /api/admin/cms/home-mission/</p></div>
            <form onSubmit={saveCurrent} className="admin-card-body">
              <div className="admin-form-grid">
                <Field label="Eyebrow label" value={mission.label} onChange={v=>setMission({...mission, label:v})} />
                <div className="admin-field"><label>Active</label><select value={String(mission.is_active)} onChange={e=>setMission({...mission, is_active:e.target.value==='true'})} style={{borderRadius:0}}><option value="true">Active</option><option value="false">Hidden</option></select></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Title</label><input value={mission.title} onChange={e=>setMission({...mission, title:e.target.value})} style={{borderRadius:0, border:'1.5px solid #f99652'}} /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Description paragraph 1</label><textarea value={mission.description} onChange={e=>setMission({...mission, description:e.target.value})} style={{borderRadius:0}} /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Description paragraph 2</label><textarea value={mission.description_2} onChange={e=>setMission({...mission, description_2:e.target.value})} style={{borderRadius:0}} /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Image → <code>image</code></label>
                  <div style={{ height:130, border:'1.5px solid #f99652', borderRadius:0, overflow:'hidden', display:'grid', placeItems:'center', background:'#f2f3f5' }}>{mission.image ? <img src={mission.image} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : <span className="material-icons" style={{color:'#9aa1b1'}}>image</span>}</div>
                  <div style={{ display:'flex', gap:8, marginTop:8, alignItems:'center', flexWrap:'wrap' }}>
                    <label className="admin-btn" style={{cursor:'pointer', width:'fit-content', borderRadius:0, border:'1.5px solid #e6e8ec'}}>Upload<input type="file" accept="image/*" style={{display:'none'}} onChange={e=>{ const f=e.target.files?.[0]; if(f){ setMissionFile(f); setMission(prev=>({ ...prev, image: URL.createObjectURL(f) })) }}} /></label>
                    {missionFile && <span style={{ fontSize:11, color:'#0f62fe' }}>{missionFile.name} — preview via URL.createObjectURL</span>}
                    {mission.image && <button type="button" className="admin-btn" style={{borderRadius:0}} onClick={()=>{ setMissionFile(null); setMission({...mission, image:null})}}>Remove preview</button>}
                  </div>
                  {missionFile && <small style={{ fontSize:11, color:'#6b7280' }}>Will upload as <code>image</code> via uploadWithProgress to POST /api/admin/cms/home-mission/ — {progress}%</small>}
                  {saving && progress>0 && <div style={{ marginTop:8, height:6, background:'#f2f3f5', borderRadius:0, overflow:'hidden', border:'1px solid #ffd7b8' }}><div style={{ width:`${progress}%`, height:'100%', background:'#f99652', transition:'width 0.2s' }} /></div>}
                </div>
                <Field label="Image alt" value={mission.image_alt} onChange={v=>setMission({...mission, image_alt:v})} />
                <div style={{ gridColumn:'1 / -1', height:1, background:'#e6e8ec', margin:'4px 0' }} />
                <Field label="Feature 1 icon" value={mission.feature1_icon} onChange={v=>setMission({...mission, feature1_icon:v})} />
                <Field label="Feature 1 title" value={mission.feature1_title} onChange={v=>setMission({...mission, feature1_title:v})} />
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Feature 1 description</label><textarea value={mission.feature1_description} onChange={e=>setMission({...mission, feature1_description:e.target.value})} style={{borderRadius:0}} /></div>
                <Field label="Feature 2 icon" value={mission.feature2_icon} onChange={v=>setMission({...mission, feature2_icon:v})} />
                <Field label="Feature 2 title" value={mission.feature2_title} onChange={v=>setMission({...mission, feature2_title:v})} />
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Feature 2 description</label><textarea value={mission.feature2_description} onChange={e=>setMission({...mission, feature2_description:e.target.value})} style={{borderRadius:0}} /></div>
              </div>
              <div className="admin-form-actions"><button className="admin-btn primary" type="submit" disabled={saving} style={{borderRadius:0, border:'1.5px solid #f99652'}}>{saving?`Saving ${progress}%…`:'Save Home Mission'}</button><a href="/api/cms/mission/" target="_blank" rel="noreferrer" className="admin-btn" style={{ textDecoration:'none', borderRadius:0 }}>View JSON</a></div>
            </form>
          </motion.div>
        )}

        {tab==='Program Hero' && (
          <>
            <motion.div className="admin-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.06}} style={{ marginBottom:14, borderRadius:0, border:'1.5px solid #e6e8ec' }}>
              <div className="admin-card-header"><h2>Program Hero header</h2><p>cms.ProgramHero • Header on “/programs” + Why Choose Us intro • POST /api/admin/cms/program-hero/</p></div>
              <form onSubmit={saveCurrent} className="admin-card-body">
                <div className="admin-form-grid">
                  <Field label="Title" value={programHero.title} onChange={v=>setProgramHero({...programHero, title:v})} />
                  <div className="admin-field"><label>Active</label><select value={String(programHero.is_active)} onChange={e=>setProgramHero({...programHero, is_active:e.target.value==='true'})} style={{borderRadius:0}}><option value="true">Active</option><option value="false">Hidden</option></select></div>
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Description</label><textarea value={programHero.description} onChange={e=>setProgramHero({...programHero, description:e.target.value})} style={{borderRadius:0}} /></div>
                  <Field label="Why title" value={programHero.why_title} onChange={v=>setProgramHero({...programHero, why_title:v})} />
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Why description</label><textarea value={programHero.why_description} onChange={e=>setProgramHero({...programHero, why_description:e.target.value})} style={{borderRadius:0}} /></div>
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Banner image → <code>banner_image</code></label>
                    <div style={{ height:120, border:'1.5px solid #f99652', borderRadius:0, overflow:'hidden', display:'grid', placeItems:'center', background:'#fcfcfd' }}>{programHero.banner_image ? <img src={programHero.banner_image} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : <span style={{fontSize:12,color:'#9aa1b1'}}>No banner image</span>}</div>
                    <div style={{ display:'flex', gap:8, marginTop:8, alignItems:'center', flexWrap:'wrap' }}>
                      <label className="admin-btn" style={{cursor:'pointer', width:'fit-content', borderRadius:0, border:'1.5px solid #e6e8ec'}}>Upload<input type="file" accept="image/*" style={{display:'none'}} onChange={e=>{ const f=e.target.files?.[0]; if(f){ setProgramHeroFile(f); setProgramHero(prev=>({ ...prev, banner_image: URL.createObjectURL(f) })) }}} /></label>
                      {programHeroFile && <span style={{ fontSize:11, color:'#0f62fe' }}>{programHeroFile.name} — preview via URL.createObjectURL</span>}
                      {programHero.banner_image && <button type="button" className="admin-btn" style={{borderRadius:0}} onClick={()=>{ setProgramHeroFile(null); setProgramHero(prev=>({ ...prev, banner_image:null }))}}>Remove preview</button>}
                    </div>
                    {programHeroFile && <small style={{ fontSize:11, color:'#6b7280' }}>Will upload as <code>banner_image</code> via uploadWithProgress — {progress}%</small>}
                    {saving && progress>0 && <div style={{ marginTop:8, height:6, background:'#f2f3f5', borderRadius:0, overflow:'hidden', border:'1px solid #ffd7b8' }}><div style={{ width:`${progress}%`, height:'100%', background:'#f99652', transition:'width 0.2s' }} /></div>}
                  </div>
                </div>
                <div className="admin-form-actions"><button className="admin-btn primary" type="submit" disabled={saving} style={{borderRadius:0, border:'1.5px solid #f99652'}}>{saving?`Saving ${progress}%…`:'Save header'}</button></div>
              </form>
            </motion.div>

            <motion.div className="admin-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.08}} style={{ borderRadius:0, border:'1.5px solid #e6e8ec' }}>
              <div className="admin-card-header"><div><h2>Why Choose Us — Reasons ({reasons.length})</h2><p>cms.WhyChooseReason • Icons + title + description • /api/admin/cms/why-choose/</p></div><motion.button whileHover={{scale:1.02}} whileTap={{scale:0.98}} className="admin-primary-btn" style={{borderRadius:0, border:'1.5px solid #f99652'}} onClick={()=>setReasonForm({ icon:'star', title:'', description:'', icon_color:'#f99652', order: reasons.length })}><span className="material-icons" style={{fontSize:18}}>add</span> Add reason</motion.button></div>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead><tr><th>Icon</th><th>Title</th><th>Description</th><th>Order</th><th></th></tr></thead>
                  <tbody>
                    {reasons.sort((a,b)=>a.order-b.order).map((r,idx)=>(
                      <motion.tr key={r.id} initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{delay:0.1+idx*0.02}} whileHover={{ backgroundColor:'#fdfdfd' }}>
                        <td><span className="material-icons" style={{ color: r.icon_color }}>{r.icon}</span></td>
                        <td style={{ fontWeight:700 }}>{r.title}</td>
                        <td style={{ maxWidth:380, fontSize:12, color:'#475467' }}>{r.description}</td>
                        <td>{r.order}</td>
                        <td><div className="admin-actions-row"><button className="admin-btn-sm" style={{borderRadius:0}} onClick={()=>setReasonForm(r)}>Edit</button><button className="admin-btn-sm danger" style={{borderRadius:0}} onClick={()=>setConfirmDelete(r.id)} disabled={saving}>Delete</button></div></td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          </>
        )}

        {tab==='Gallery Hero' && (
          <motion.div className="admin-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.06}} style={{ borderRadius:0, border:'1.5px solid #e6e8ec' }}>
            <div className="admin-card-header"><h2>Gallery Hero</h2><p>cms.GalleryHero • Header on “/gallery” • POST /api/admin/cms/gallery/hero/</p></div>
            <form onSubmit={saveCurrent} className="admin-card-body">
              <div className="admin-form-grid">
                <Field label="Eyebrow label" value={galleryHero.label} onChange={v=>setGalleryHero({...galleryHero, label:v})} />
                <div className="admin-field"><label>Active</label><select value={String(galleryHero.is_active)} onChange={e=>setGalleryHero({...galleryHero, is_active:e.target.value==='true'})} style={{borderRadius:0}}><option value="true">Active</option><option value="false">Hidden</option></select></div>
                <Field label="Title" value={galleryHero.title} onChange={v=>setGalleryHero({...galleryHero, title:v})} />
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Description</label><textarea value={galleryHero.description} onChange={e=>setGalleryHero({...galleryHero, description:e.target.value})} style={{borderRadius:0}} /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Hero image → <code>image</code></label>
                  <div style={{ height:130, border:'1.5px solid #f99652', borderRadius:0, overflow:'hidden', display:'grid', placeItems:'center', background:'#fcfcfd' }}>{galleryHero.image ? <img src={galleryHero.image} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : <span style={{fontSize:12,color:'#9aa1b1'}}>No image</span>}</div>
                  <div style={{ display:'flex', gap:8, marginTop:8, alignItems:'center', flexWrap:'wrap' }}>
                    <label className="admin-btn" style={{cursor:'pointer', width:'fit-content', borderRadius:0, border:'1.5px solid #e6e8ec'}}>Upload<input type="file" accept="image/*" style={{display:'none'}} onChange={e=>{ const f=e.target.files?.[0]; if(f){ setGalleryFile(f); setGalleryHero(prev=>({ ...prev, image: URL.createObjectURL(f) })) }}} /></label>
                    {galleryFile && <span style={{ fontSize:11, color:'#0f62fe' }}>{galleryFile.name} — preview via URL.createObjectURL</span>}
                    {galleryHero.image && <button type="button" className="admin-btn" style={{borderRadius:0}} onClick={()=>{ setGalleryFile(null); setGalleryHero({...galleryHero, image:null})}}>Remove preview</button>}
                  </div>
                  {galleryFile && <small style={{ fontSize:11, color:'#6b7280' }}>Will upload as <code>image</code> via uploadWithProgress to POST /api/admin/cms/gallery/hero/ — {progress}%</small>}
                  {saving && progress>0 && <div style={{ marginTop:8, height:6, background:'#f2f3f5', borderRadius:0, overflow:'hidden', border:'1px solid #ffd7b8' }}><div style={{ width:`${progress}%`, height:'100%', background:'#f99652', transition:'width 0.2s' }} /></div>}
                </div>
              </div>
              <div className="admin-form-actions"><button className="admin-btn primary" type="submit" disabled={saving} style={{borderRadius:0, border:'1.5px solid #f99652'}}>{saving?`Saving ${progress}%…`:'Save Gallery Hero'}</button><a href="/api/cms/gallery/" target="_blank" rel="noreferrer" className="admin-btn" style={{ textDecoration:'none', borderRadius:0 }}>View JSON</a></div>
            </form>
          </motion.div>
        )}

        {/* Popup modal for Why Choose Reason — AdminModal pattern */}
        <AdminModal open={!!reasonForm} onClose={()=>setReasonForm(null)} title={reasonForm?.id ? 'Edit reason' : 'New reason'} subtitle="cms.WhyChooseReason • POST/PUT /api/admin/cms/why-choose/ • Straight corners & orange outline">
          {reasonForm && (
            <form onSubmit={saveReason}>
              <div className="admin-form-grid">
                <div className="admin-field"><label>Icon (Material)</label><input required value={reasonForm.icon} onChange={e=>setReasonForm({...reasonForm, icon:e.target.value})} placeholder="verified" style={{borderRadius:0, border:'1.5px solid #f99652'}} /></div>
                <div className="admin-field"><label>Icon color</label><input type="color" value={reasonForm.icon_color} onChange={e=>setReasonForm({...reasonForm, icon_color:e.target.value})} style={{ height:42, padding:4, borderRadius:0 }} /></div>
                <div className="admin-field"><label>Title</label><input required value={reasonForm.title} onChange={e=>setReasonForm({...reasonForm, title:e.target.value})} style={{borderRadius:0, border:'1.5px solid #f99652'}} /></div>
                <div className="admin-field"><label>Order</label><input type="number" value={reasonForm.order} onChange={e=>setReasonForm({...reasonForm, order:Number(e.target.value)})} style={{borderRadius:0}} /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Description</label><textarea required value={reasonForm.description} onChange={e=>setReasonForm({...reasonForm, description:e.target.value})} style={{borderRadius:0}} /></div>
              </div>
              <div className="admin-form-actions" style={{marginTop:12}}>
                <button type="button" className="admin-btn" onClick={()=>setReasonForm(null)} disabled={saving} style={{borderRadius:0, border:'1.5px solid #e6e8ec'}}>Cancel</button>
                <button className="admin-btn primary" type="submit" disabled={saving} style={{borderRadius:0, border:'1.5px solid #f99652'}}>{saving? 'Saving…': 'Save reason'}</button>
              </div>
            </form>
          )}
        </AdminModal>

        {/* Delete confirm modal */}
        <AdminModal open={!!confirmDelete} onClose={()=>setConfirmDelete(null)} title="Confirm delete" subtitle="DELETE /api/admin/cms/why-choose/<id>/ — removes from live frontend">
          <p style={{fontSize:13, color:'#475467'}}>Are you sure you want to delete this reason? This cannot be undone.</p>
          <div style={{display:'flex', gap:8, justifyContent:'flex-end', marginTop:12}}>
            <button className="admin-btn" style={{borderRadius:0, border:'1.5px solid #e6e8ec'}} onClick={()=>setConfirmDelete(null)} disabled={saving}>Cancel</button>
            <button className="admin-btn primary" style={{borderRadius:0, background:'#b42318', borderColor:'#b42318'}} onClick={deleteReason} disabled={saving}>{saving ? 'Deleting…' : 'Yes, delete'}</button>
          </div>
        </AdminModal>

        <FeedbackModal open={feedback.open} type={feedback.type} title={feedback.title} message={feedback.message} onClose={()=>setFeedback({...feedback, open:false})} />
      </PageMotion>
    </>
  )
}
