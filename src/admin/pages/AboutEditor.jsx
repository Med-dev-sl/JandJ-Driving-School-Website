import { motion, AnimatePresence } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Topbar from '../components/Topbar'
import { PageMotion } from '../components/Motion'
import { api, safeGet, uploadWithProgress } from '../api/client'
import AdminModal from '../components/AdminModal'
import FeedbackModal from '../components/FeedbackModal'

const tabs = ['Hero','Mission','Pillars','Mentors','CTA']

export default function AboutEditor(){
  const { setOpen } = useOutletContext()
  const [tab, setTab] = useState('Hero')
  const [page, setPage] = useState({
    hero_title:'About J & J Driving School', hero_subtitle:'Safe, patient, and professional driver education in Sierra Leone & NYC.', hero_image:null,
    mission_watermark:'MISSION', mission_title:'Cultivating the Modern Driver.', mission_description:'We blend defensive-driving science, psychology, and patient coaching…', mission_image:null, mission_stat1_value:'10k+', mission_stat1_label:'Graduates', mission_stat2_value:'100%', mission_stat2_label:'Certified',
    pillars_label:'Our Pillars', pillars_title:'The Foundation of Excellence',
    mentors_title:'The Mentors', mentors_description:'Meet our certified instructors…', mentors_button_text:'View All Profiles',
    cta_title:'Ready to master the road?', cta_subtitle:'Join thousands of confident graduates.', cta_primary_text:'Explore Courses', cta_secondary_text:'Book Assessment',
    is_active:true,
  })
  const [pillars, setPillars] = useState([
    { id:1, icon:'shield', title:'Safety First', description:'Dual-pedal fleet, defensive techniques.', order:0 },
    { id:2, icon:'psychology', title:'Psychology', description:'Address anxiety, build resilience.', order:1 },
    { id:3, icon:'tune', title:'Precision', description:'Patient, step-by-step coaching.', order:2 },
  ])
  const [mentors, setMentors] = useState([
    { id:1, name:'Aminata Conteh', role:'15 Years Experience • Defensive Driving Specialist', badge:'Lead Instructor', photo:null, order:0, is_active:true },
    { id:2, name:'John Kamara', role:'10 Years Experience • Road Test Expert', badge:'', photo:null, order:1, is_active:true },
  ])
  const [saving, setSaving] = useState(false)
  const [progress, setProgress] = useState(0)
  const [loading, setLoading] = useState(true)
  const [heroFile, setHeroFile] = useState(null)
  const [missionFile, setMissionFile] = useState(null)
  const [mentorFile, setMentorFile] = useState(null)
  const [mentorPreview, setMentorPreview] = useState(null)
  const [pillarForm, setPillarForm] = useState(null)
  const [mentorForm, setMentorForm] = useState(null)
  const [feedback, setFeedback] = useState({ open:false, type:'success', title:'', message:'' })
  const [confirmPillar, setConfirmPillar] = useState(null)
  const [confirmMentor, setConfirmMentor] = useState(null)

  // ── load helpers ──
  const loadAbout = async ()=>{
    try{
      const data = await api.get('/api/admin/cms/about/')
      const p = data?.page || data
      if(p && (p.hero_title !== undefined || p.hero_subtitle !== undefined)){
        setPage(prev=>({
          ...prev,
          hero_title: p.hero_title ?? prev.hero_title,
          hero_subtitle: p.hero_subtitle ?? prev.hero_subtitle,
          hero_image: p.hero_image ?? prev.hero_image,
          mission_watermark: p.mission_watermark ?? prev.mission_watermark,
          mission_title: p.mission_title ?? prev.mission_title,
          mission_description: p.mission_description ?? prev.mission_description,
          mission_image: p.mission_image ?? prev.mission_image,
          mission_stat1_value: p.mission_stat1_value ?? prev.mission_stat1_value,
          mission_stat1_label: p.mission_stat1_label ?? prev.mission_stat1_label,
          mission_stat2_value: p.mission_stat2_value ?? prev.mission_stat2_value,
          mission_stat2_label: p.mission_stat2_label ?? prev.mission_stat2_label,
          pillars_label: p.pillars_label ?? prev.pillars_label,
          pillars_title: p.pillars_title ?? prev.pillars_title,
          mentors_title: p.mentors_title ?? prev.mentors_title,
          mentors_description: p.mentors_description ?? prev.mentors_description,
          mentors_button_text: p.mentors_button_text ?? prev.mentors_button_text,
          cta_title: p.cta_title ?? prev.cta_title,
          cta_subtitle: p.cta_subtitle ?? prev.cta_subtitle,
          cta_primary_text: p.cta_primary_text ?? prev.cta_primary_text,
          cta_secondary_text: p.cta_secondary_text ?? prev.cta_secondary_text,
          is_active: p.is_active ?? prev.is_active,
        }))
        return
      }
    }catch(e){
      if(e.status && ![401,403,404].includes(e.status)) console.warn('[About] admin load', e.message)
    }
    const d = await safeGet('/api/cms/about/', null)
    if(!d) return
    setPage(p=>({ ...p,
      hero_title: d.hero?.title||p.hero_title, hero_subtitle: d.hero?.subtitle||p.hero_subtitle, hero_image: d.hero?.image||p.hero_image,
      mission_watermark: d.mission?.watermark||p.mission_watermark, mission_title: d.mission?.title||p.mission_title, mission_description: d.mission?.description||p.mission_description, mission_image: d.mission?.image||p.mission_image, mission_stat1_value: d.mission?.stat1_value||p.mission_stat1_value, mission_stat1_label: d.mission?.stat1_label||p.mission_stat1_label, mission_stat2_value: d.mission?.stat2_value||p.mission_stat2_value, mission_stat2_label: d.mission?.stat2_label||p.mission_stat2_label,
      pillars_label: d.pillars?.label||p.pillars_label, pillars_title: d.pillars?.title||p.pillars_title,
      mentors_title: d.mentors?.title||p.mentors_title, mentors_description: d.mentors?.description||p.mentors_description, mentors_button_text: d.mentors?.button_text||p.mentors_button_text,
      cta_title: d.cta?.title||p.cta_title, cta_subtitle: d.cta?.subtitle||p.cta_subtitle, cta_primary_text: d.cta?.primary_text||p.cta_primary_text, cta_secondary_text: d.cta?.secondary_text||p.cta_secondary_text,
    }))
    if(d.pillars?.items) setPillars(d.pillars.items.map((x,i)=>({ id:x.id||i, icon:x.icon, title:x.title, description:x.description, order:x.order??i })))
    if(d.mentors?.items) setMentors(d.mentors.items.map((x,i)=>({ id:x.id||i, name:x.name, role:x.role, badge:x.badge, photo:x.photo, order:x.order??i, is_active:true })))
  }
  const loadPillars = async ()=>{
    try{
      const data = await api.get('/api/admin/cms/about/pillars/')
      if(Array.isArray(data?.items)){
        setPillars(data.items.map(x=>({ id:x.id, icon:x.icon, title:x.title, description:x.description, order:x.order??0 })))
      }
    }catch(e){ if(e.status && ![401,403,404,400].includes(e.status)) console.warn('[About] pillars load', e.message)}
  }
  const loadMentors = async ()=>{
    try{
      const data = await api.get('/api/admin/cms/about/mentors/')
      if(Array.isArray(data?.items)){
        setMentors(data.items.map(x=>({ id:x.id, name:x.name, role:x.role, badge:x.badge, photo:x.photo, order:x.order??0, is_active:x.is_active!==false })))
      }
    }catch(e){ if(e.status && ![401,403,404,400].includes(e.status)) console.warn('[About] mentors load', e.message)}
  }

  useEffect(()=>{
    let cancelled=false
    setLoading(true)
    Promise.all([loadAbout(), loadPillars(), loadMentors()]).finally(()=>{
      if(!cancelled) setLoading(false)
    })
    return()=>{ cancelled=true }
  },[])

  const savePage = async (e)=>{
    e?.preventDefault()
    setSaving(true); setProgress(0)
    try{
      const hasFile = !!heroFile || !!missionFile
      if(hasFile){
        const fd = new FormData()
        fd.append('hero_title', page.hero_title||'')
        fd.append('hero_subtitle', page.hero_subtitle||'')
        fd.append('mission_watermark', page.mission_watermark||'')
        fd.append('mission_title', page.mission_title||'')
        fd.append('mission_description', page.mission_description||'')
        fd.append('mission_stat1_value', page.mission_stat1_value||'')
        fd.append('mission_stat1_label', page.mission_stat1_label||'')
        fd.append('mission_stat2_value', page.mission_stat2_value||'')
        fd.append('mission_stat2_label', page.mission_stat2_label||'')
        fd.append('pillars_label', page.pillars_label||'')
        fd.append('pillars_title', page.pillars_title||'')
        fd.append('mentors_title', page.mentors_title||'')
        fd.append('mentors_description', page.mentors_description||'')
        fd.append('mentors_button_text', page.mentors_button_text||'')
        fd.append('cta_title', page.cta_title||'')
        fd.append('cta_subtitle', page.cta_subtitle||'')
        fd.append('cta_primary_text', page.cta_primary_text||'')
        fd.append('cta_secondary_text', page.cta_secondary_text||'')
        fd.append('is_active', String(page.is_active))
        if(heroFile) fd.append('hero_image', heroFile)
        if(missionFile) fd.append('mission_image', missionFile)
        await uploadWithProgress('/api/admin/cms/about/', fd, setProgress, 'POST')
      }else{
        const payload = {
          hero_title: page.hero_title,
          hero_subtitle: page.hero_subtitle,
          mission_watermark: page.mission_watermark,
          mission_title: page.mission_title,
          mission_description: page.mission_description,
          mission_stat1_value: page.mission_stat1_value,
          mission_stat1_label: page.mission_stat1_label,
          mission_stat2_value: page.mission_stat2_value,
          mission_stat2_label: page.mission_stat2_label,
          pillars_label: page.pillars_label,
          pillars_title: page.pillars_title,
          mentors_title: page.mentors_title,
          mentors_description: page.mentors_description,
          mentors_button_text: page.mentors_button_text,
          cta_title: page.cta_title,
          cta_subtitle: page.cta_subtitle,
          cta_primary_text: page.cta_primary_text,
          cta_secondary_text: page.cta_secondary_text,
          is_active: page.is_active,
        }
        await api.post('/api/admin/cms/about/', payload)
      }
      setHeroFile(null); setMissionFile(null)
      await loadAbout()
      setFeedback({ open:true, type:'success', title:'About page saved', message:'About page saved — live on frontend' })
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      setFeedback({ open:true, type:'error', title:'Save failed', message: isAuth ? 'Not staff — login at /login/ to persist (demo fallback)' : (err.message||'Save failed') })
    }finally{ setSaving(false); setProgress(0) }
  }

  const addPillar = ()=> setPillarForm({ icon:'shield', title:'', description:'', order: pillars.length })
  const savePillar = async (e)=>{
    e.preventDefault()
    if(!pillarForm.title){
      setFeedback({ open:true, type:'error', title:'Validation', message:'Title required' })
      return
    }
    setSaving(true); setProgress(0)
    try{
      const payload = { icon: pillarForm.icon||'', title: pillarForm.title, description: pillarForm.description||'', order: Number(pillarForm.order)||0 }
      if(pillarForm.id){
        await api.put(`/api/admin/cms/about/pillars/${pillarForm.id}/`, payload)
        setFeedback({ open:true, type:'success', title:'Pillar updated', message:'Pillar updated — live' })
      }else{
        try{
          await api.post('/api/admin/cms/about/pillars/', payload)
        }catch(err){
          if(err.data?.error?.includes('Create AboutPage first')){
            await api.post('/api/admin/cms/about/', { hero_title: page.hero_title||'About J & J Driving School' })
            await api.post('/api/admin/cms/about/pillars/', payload)
          } else throw err
        }
        setFeedback({ open:true, type:'success', title:'Pillar created', message:'Pillar added — live' })
      }
      await loadPillars()
      setPillarForm(null)
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){
        if(pillarForm.id){ setPillars(l=> l.map(x=> x.id===pillarForm.id ? { ...pillarForm } : x)) }
        else { setPillars(l=> [{ id:Date.now(), ...pillarForm }, ...l]) }
        setPillarForm(null)
        setFeedback({ open:true, type:'error', title:'Not staff — demo save', message:'Pillar saved locally (demo) — login as staff to persist' })
      } else setFeedback({ open:true, type:'error', title:'Save failed', message: err.message||'Save failed' })
    }finally{ setSaving(false); setProgress(0) }
  }
  const deletePillar = async ()=>{
    if(!confirmPillar) return
    const id = confirmPillar
    setSaving(true)
    try{
      await api.del(`/api/admin/cms/about/pillars/${id}/`)
      await loadPillars()
      setFeedback({ open:true, type:'success', title:'Pillar deleted', message:'Pillar deleted — live' })
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){ setPillars(l=>l.filter(x=>x.id!==id)); setFeedback({ open:true, type:'error', title:'Deleted locally', message:'Deleted locally (demo) — login as staff to persist' }) }
      else setFeedback({ open:true, type:'error', title:'Delete failed', message: err.message||'Delete failed' })
    }finally{ setSaving(false); setConfirmPillar(null) }
  }

  const addMentor = ()=> { setMentorFile(null); setMentorPreview(null); setMentorForm({ name:'', role:'', badge:'', photo:null, order: mentors.length, is_active:true })}
  const openEditMentor = (m)=>{ setMentorFile(null); setMentorPreview(m.photo || null); setMentorForm(m) }
  const saveMentor = async (e)=>{
    e.preventDefault()
    if(!mentorForm.name){
      setFeedback({ open:true, type:'error', title:'Validation', message:'Name required' })
      return
    }
    setSaving(true); setProgress(0)
    try{
      const isUpdate = !!mentorForm.id && !String(mentorForm.id).startsWith('tmp')
      const hasFile = !!mentorFile
      if(hasFile){
        const fd = new FormData()
        fd.append('name', mentorForm.name||'')
        fd.append('role', mentorForm.role||'')
        fd.append('badge', mentorForm.badge||'')
        fd.append('order', String(Number(mentorForm.order)||0))
        fd.append('is_active', String(!!mentorForm.is_active))
        fd.append('photo', mentorFile)
        if(isUpdate){
          await uploadWithProgress(`/api/admin/cms/about/mentors/${mentorForm.id}/`, fd, setProgress, 'PUT')
          setFeedback({ open:true, type:'success', title:'Mentor updated', message:'Mentor updated — live' })
        }else{
          try{
            await uploadWithProgress('/api/admin/cms/about/mentors/', fd, setProgress, 'POST')
          }catch(err){
            if(err.data?.error?.includes('Create AboutPage first')){
              await api.post('/api/admin/cms/about/', { hero_title: page.hero_title||'About J & J Driving School' })
              await uploadWithProgress('/api/admin/cms/about/mentors/', fd, setProgress, 'POST')
            } else throw err
          }
          setFeedback({ open:true, type:'success', title:'Mentor created', message:'Mentor added — live' })
        }
      }else{
        const payload = { name: mentorForm.name, role: mentorForm.role||'', badge: mentorForm.badge||'', order: Number(mentorForm.order)||0, is_active: !!mentorForm.is_active }
        if(isUpdate){
          await api.put(`/api/admin/cms/about/mentors/${mentorForm.id}/`, payload)
          setFeedback({ open:true, type:'success', title:'Mentor updated', message:'Mentor updated — live' })
        }else{
          try{
            await api.post('/api/admin/cms/about/mentors/', payload)
          }catch(err){
            if(err.data?.error?.includes('Create AboutPage first')){
              await api.post('/api/admin/cms/about/', { hero_title: page.hero_title||'About J & J Driving School' })
              await api.post('/api/admin/cms/about/mentors/', payload)
            } else throw err
          }
          setFeedback({ open:true, type:'success', title:'Mentor created', message:'Mentor added — live' })
        }
      }
      await loadMentors()
      setMentorForm(null); setMentorFile(null); setMentorPreview(null)
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){
        if(mentorForm.id){ setMentors(l=> l.map(x=> x.id===mentorForm.id ? { ...mentorForm, photo: mentorPreview || mentorForm.photo } : x))}
        else { setMentors(l=> [{ id:Date.now(), ...mentorForm, photo: mentorPreview }, ...l])}
        setMentorForm(null); setMentorFile(null); setMentorPreview(null)
        setFeedback({ open:true, type:'error', title:'Not staff — demo save', message:'Mentor saved locally (demo) — login as staff to persist' })
      } else setFeedback({ open:true, type:'error', title:'Save failed', message: err.message||'Save failed' })
    }finally{ setSaving(false); setProgress(0) }
  }
  const deleteMentor = async ()=>{
    if(!confirmMentor) return
    const id = confirmMentor
    setSaving(true)
    try{
      await api.del(`/api/admin/cms/about/mentors/${id}/`)
      await loadMentors()
      setFeedback({ open:true, type:'success', title:'Mentor deleted', message:'Mentor deleted — live' })
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){ setMentors(l=>l.filter(x=>x.id!==id)); setFeedback({ open:true, type:'error', title:'Deleted locally', message:'Deleted locally (demo) — login as staff to persist' })}
      else setFeedback({ open:true, type:'error', title:'Delete failed', message: err.message||'Delete failed' })
    }finally{ setSaving(false); setConfirmMentor(null) }
  }

  return (
    <>
      <Topbar title="About Page" subtitle="Manage hero, mission, pillars, mentors & CTA — previews at /about" onMenu={()=>setOpen(v=>!v)} actions={<motion.button whileHover={{scale:1.03}} whileTap={{scale:0.97}} className="admin-primary-btn" onClick={savePage} disabled={saving||loading} style={{opacity: saving||loading?0.7:1, borderRadius:0, border:'1.5px solid #f99652'}}><span className="material-icons" style={{fontSize:18}}>{saving?'hourglass_empty':'save'}</span> {saving?`Saving ${progress>0?progress+'%':''}…`:'Save all'}</motion.button>} />
      <PageMotion className="admin-content">
        {loading && <div style={{ fontSize:13, color:'#6b7280', marginBottom:10 }}>Loading live content…</div>}
        {saving && progress>0 && (
          <div style={{ height:6, background:'#f2f3f5', borderRadius:0, overflow:'hidden', border:'1px solid #ffd7b8', marginBottom:12 }}>
            <motion.div style={{ height:'100%', background:'#f99652' }} initial={{ width:0 }} animate={{ width:`${progress}%`}} transition={{ duration:0.2 }} />
          </div>
        )}

        <div style={{ display:'flex', gap:8, marginBottom:14, flexWrap:'wrap' }}>
          {tabs.map(t=>(
            <motion.button key={t} whileTap={{scale:0.97}} onClick={()=>setTab(t)} className={tab===t ? 'admin-btn primary' : 'admin-btn'} style={{ borderRadius:0, border: tab===t ? '1.5px solid #f99652' : '1.5px solid #e6e8ec'}}>{t}</motion.button>
          ))}
          <a href="/api/cms/about/" target="_blank" rel="noreferrer" className="admin-btn" style={{ textDecoration:'none', marginLeft:'auto', borderRadius:0, border:'1.5px solid #e6e8ec' }}>View JSON</a>
          <span style={{ fontSize:11, color:'#9aa1b1', alignSelf:'center' }}>Live Django API at /api/admin/cms/about/…</span>
        </div>

        <AnimatePresence mode="wait">
          {tab==='Hero' && (
            <motion.div key="hero" initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-8}} transition={{duration:0.2}} className="admin-card" style={{ borderRadius:0, border:'1.5px solid #e6e8ec' }}>
              <div className="admin-card-header"><h2>Hero section</h2><p>Top banner on /about • POST /api/admin/cms/about/ with hero_image</p></div>
              <form onSubmit={savePage} className="admin-card-body">
                <div className="admin-form-grid">
                  <div className="admin-field"><label>Hero title</label><input value={page.hero_title} onChange={e=>setPage({...page, hero_title:e.target.value})} style={{borderRadius:0, border:'1.5px solid #e6e8ec'}} /></div>
                  <div className="admin-field"><label>Active</label><select value={String(page.is_active)} onChange={e=>setPage({...page, is_active:e.target.value==='true'})} style={{borderRadius:0}}><option value="true">Active</option><option value="false">Hidden</option></select></div>
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Hero subtitle</label><textarea value={page.hero_subtitle} onChange={e=>setPage({...page, hero_subtitle:e.target.value})} style={{borderRadius:0}} /></div>
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Hero image — preview below (renders in hero & table)</label>
                    <div style={{ height:140, border:'1.5px solid #f99652', borderRadius:0, overflow:'hidden', display:'grid', placeItems:'center', background:'#fcfcfd' }}>
                      {page.hero_image ? <img src={page.hero_image} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : <span className="material-icons" style={{color:'#9aa1b1'}}>image</span>}
                    </div>
                    <div style={{ display:'flex', gap:8, marginTop:8, alignItems:'center', flexWrap:'wrap' }}>
                      <label className="admin-btn" style={{ cursor:'pointer', width:'fit-content', borderRadius:0, border:'1.5px solid #e6e8ec' }}>Upload image<input type="file" accept="image/*" style={{display:'none'}} onChange={e=>{ const f=e.target.files?.[0]; if(f){ setHeroFile(f); setPage({...page, hero_image: URL.createObjectURL(f)})}}} /></label>
                      {heroFile && <span style={{ fontSize:11, color:'#0f62fe' }}>{heroFile.name}</span>}
                      {(page.hero_image||heroFile) && <button type="button" className="admin-btn" style={{borderRadius:0}} onClick={()=>{ setHeroFile(null); setPage({...page, hero_image:null})}}>Remove</button>}
                    </div>
                    {heroFile && <small style={{ fontSize:11, color:'#6b7280', marginTop:4, display:'block' }}>Will upload as <code>hero_image</code> via FormData (credentials include) • {progress>0?progress+'%':''}</small>}
                    {saving && progress>0 && heroFile && <div style={{ marginTop:8, height:6, background:'#f2f3f5', borderRadius:0, overflow:'hidden', border:'1px solid #ffd7b8' }}><div style={{ width:`${progress}%`, height:'100%', background:'#f99652', transition:'width 0.2s' }} /></div>}
                  </div>
                </div>
                <div className="admin-form-actions"><button className="admin-btn primary" type="submit" disabled={saving} style={{borderRadius:0, border:'1.5px solid #f99652'}}>{saving?'Saving…':'Save hero'}</button></div>
              </form>
            </motion.div>
          )}

          {tab==='Mission' && (
            <motion.div key="mission" initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-8}} transition={{duration:0.2}} className="admin-card" style={{ borderRadius:0, border:'1.5px solid #e6e8ec' }}>
              <div className="admin-card-header"><h2>Mission section</h2><p>Watermark, title, description, stats & image • mission_image</p></div>
              <form onSubmit={savePage} className="admin-card-body">
                <div className="admin-form-grid">
                  <div className="admin-field"><label>Watermark</label><input value={page.mission_watermark} onChange={e=>setPage({...page, mission_watermark:e.target.value})} style={{borderRadius:0}} /></div>
                  <div className="admin-field"><label>Mission title</label><input value={page.mission_title} onChange={e=>setPage({...page, mission_title:e.target.value})} style={{borderRadius:0}} /></div>
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Description</label><textarea value={page.mission_description} onChange={e=>setPage({...page, mission_description:e.target.value})} style={{borderRadius:0}} /></div>
                  <div className="admin-field"><label>Stat 1 value</label><input value={page.mission_stat1_value} onChange={e=>setPage({...page, mission_stat1_value:e.target.value})} style={{borderRadius:0}} /></div>
                  <div className="admin-field"><label>Stat 1 label</label><input value={page.mission_stat1_label} onChange={e=>setPage({...page, mission_stat1_label:e.target.value})} style={{borderRadius:0}} /></div>
                  <div className="admin-field"><label>Stat 2 value</label><input value={page.mission_stat2_value} onChange={e=>setPage({...page, mission_stat2_value:e.target.value})} style={{borderRadius:0}} /></div>
                  <div className="admin-field"><label>Stat 2 label</label><input value={page.mission_stat2_label} onChange={e=>setPage({...page, mission_stat2_label:e.target.value})} style={{borderRadius:0}} /></div>
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Mission image — preview (renders in mission & preview card)</label>
                    <div style={{ height:140, border:'1.5px solid #f99652', borderRadius:0, overflow:'hidden', display:'grid', placeItems:'center', background:'#f2f3f5' }}>{page.mission_image ? <img src={page.mission_image} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : <span className="material-icons" style={{color:'#9aa1b1'}}>image</span>}</div>
                    <div style={{ display:'flex', gap:8, marginTop:8, alignItems:'center', flexWrap:'wrap' }}>
                      <label className="admin-btn" style={{ cursor:'pointer', width:'fit-content', borderRadius:0, border:'1.5px solid #e6e8ec' }}>Upload<input type="file" accept="image/*" style={{display:'none'}} onChange={e=>{ const f=e.target.files?.[0]; if(f){ setMissionFile(f); setPage({...page, mission_image: URL.createObjectURL(f)})}}} /></label>
                      {missionFile && <span style={{ fontSize:11, color:'#0f62fe' }}>{missionFile.name}</span>}
                      {page.mission_image && <button type="button" className="admin-btn" style={{borderRadius:0}} onClick={()=>{ setMissionFile(null); setPage({...page, mission_image:null})}}>Remove preview</button>}
                    </div>
                    {missionFile && <small style={{ fontSize:11, color:'#6b7280' }}>Will upload as <code>mission_image</code> via FormData • {progress>0?progress+'%':''}</small>}
                    {saving && progress>0 && missionFile && <div style={{ marginTop:8, height:6, background:'#f2f3f5', borderRadius:0, overflow:'hidden', border:'1px solid #ffd7b8' }}><div style={{ width:`${progress}%`, height:'100%', background:'#f99652', transition:'width 0.2s' }} /></div>}
                  </div>
                </div>
                <div className="admin-form-actions"><button className="admin-btn primary" type="submit" disabled={saving} style={{borderRadius:0, border:'1.5px solid #f99652'}}>{saving?'Saving…':'Save mission'}</button></div>
              </form>
            </motion.div>
          )}

          {tab==='Pillars' && (
            <motion.div key="pillars" initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-8}} transition={{duration:0.2}}>
              <div className="admin-card" style={{ marginBottom:14, borderRadius:0, border:'1.5px solid #e6e8ec' }}>
                <div className="admin-card-header"><div><h2>Pillars header</h2><p>Label + title above the 3 pillars • POST /api/admin/cms/about/</p></div><motion.button whileHover={{scale:1.03}} whileTap={{scale:0.97}} className="admin-primary-btn" style={{borderRadius:0, border:'1.5px solid #f99652'}} onClick={addPillar}><span className="material-icons" style={{fontSize:18}}>add</span> Add pillar</motion.button></div>
                <div className="admin-card-body">
                  <div className="admin-form-grid">
                    <div className="admin-field"><label>Label</label><input value={page.pillars_label} onChange={e=>setPage({...page, pillars_label:e.target.value})} style={{borderRadius:0}} /></div>
                    <div className="admin-field"><label>Title</label><input value={page.pillars_title} onChange={e=>setPage({...page, pillars_title:e.target.value})} style={{borderRadius:0}} /></div>
                  </div>
                  <div className="admin-form-actions"><button className="admin-btn primary" onClick={savePage} disabled={saving} style={{borderRadius:0, border:'1.5px solid #f99652'}}>{saving?'Saving…':'Save header'}</button></div>
                </div>
              </div>

              <motion.div className="admin-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.1}} style={{ borderRadius:0, border:'1.5px solid #e6e8ec' }}>
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead><tr><th>Icon</th><th>Title</th><th>Description</th><th>Order</th><th></th></tr></thead>
                    <tbody>
                      {pillars.sort((a,b)=>a.order-b.order).map((p,i)=>(
                        <motion.tr key={p.id} initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{delay:0.12+i*0.03}} whileHover={{ backgroundColor:'#fdfdfd' }}>
                          <td><span className="material-icons" style={{ color:'#f99652' }}>{p.icon}</span></td>
                          <td style={{ fontWeight:700 }}>{p.title}</td>
                          <td style={{ maxWidth:360, fontSize:12, color:'#475467' }}>{p.description}</td>
                          <td>{p.order}</td>
                          <td><div className="admin-actions-row"><motion.button whileTap={{scale:0.94}} className="admin-btn-sm" style={{borderRadius:0, border:'1.5px solid #e6e8ec'}} onClick={()=>setPillarForm(p)}>Edit</motion.button><motion.button whileTap={{scale:0.94}} className="admin-btn-sm danger" style={{borderRadius:0}} onClick={()=>setConfirmPillar(p.id)} disabled={saving}>Delete</motion.button></div></td>
                        </motion.tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            </motion.div>
          )}

          {tab==='Mentors' && (
            <motion.div key="mentors" initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-8}} transition={{duration:0.2}}>
              <div className="admin-card" style={{ marginBottom:14, borderRadius:0, border:'1.5px solid #e6e8ec' }}>
                <div className="admin-card-header"><div><h2>Mentors header</h2><p>Title, description & button text • POST /api/admin/cms/about/</p></div><motion.button whileHover={{scale:1.03}} whileTap={{scale:0.97}} className="admin-primary-btn" style={{borderRadius:0, border:'1.5px solid #f99652'}} onClick={addMentor}><span className="material-icons" style={{fontSize:18}}>person_add</span> Add mentor</motion.button></div>
                <div className="admin-card-body">
                  <div className="admin-form-grid">
                    <div className="admin-field"><label>Title</label><input value={page.mentors_title} onChange={e=>setPage({...page, mentors_title:e.target.value})} style={{borderRadius:0}} /></div>
                    <div className="admin-field"><label>Button text</label><input value={page.mentors_button_text} onChange={e=>setPage({...page, mentors_button_text:e.target.value})} style={{borderRadius:0}} /></div>
                    <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Description</label><textarea value={page.mentors_description} onChange={e=>setPage({...page, mentors_description:e.target.value})} style={{borderRadius:0}} /></div>
                  </div>
                  <div className="admin-form-actions"><button className="admin-btn primary" onClick={savePage} disabled={saving} style={{borderRadius:0, border:'1.5px solid #f99652'}}>{saving?'Saving…':'Save header'}</button></div>
                </div>
              </div>

              <motion.div className="admin-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.1}} style={{ borderRadius:0, border:'1.5px solid #e6e8ec' }}>
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead><tr><th>Mentor</th><th>Role</th><th>Badge</th><th>Order</th><th>Status</th><th></th></tr></thead>
                    <tbody>
                      {mentors.sort((a,b)=>a.order-b.order).map((m,i)=>(
                        <motion.tr key={m.id} initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{delay:0.12+i*0.03}} whileHover={{ backgroundColor:'#fdfdfd' }}>
                          <td><div style={{ display:'flex', gap:10, alignItems:'center' }}><div style={{ width:36, height:36, borderRadius:0, overflow:'hidden', border:'1.5px solid #f99652', background:'#f2f3f5', display:'grid', placeItems:'center' }}>{m.photo ? <img src={m.photo} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : <span style={{fontSize:12, fontWeight:700}}>{m.name?.[0] || '?'}</span>}</div><strong style={{fontSize:13}}>{m.name}</strong></div></td>
                          <td style={{ fontSize:12, color:'#475467', maxWidth:240 }}>{m.role || '—'}</td>
                          <td>{m.badge || '—'}</td>
                          <td>{m.order}</td>
                          <td>{m.is_active ? <span className="admin-badge success">Active</span> : <span className="admin-badge neutral">Hidden</span>}</td>
                          <td><div className="admin-actions-row"><motion.button whileTap={{scale:0.94}} className="admin-btn-sm" style={{borderRadius:0, border:'1.5px solid #e6e8ec'}} onClick={()=>openEditMentor(m)}>Edit</motion.button><motion.button whileTap={{scale:0.94}} className="admin-btn-sm danger" style={{borderRadius:0}} onClick={()=>setConfirmMentor(m.id)} disabled={saving}>Delete</motion.button></div></td>
                        </motion.tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            </motion.div>
          )}

          {tab==='CTA' && (
            <motion.div key="cta" initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-8}} transition={{duration:0.2}} className="admin-card" style={{ borderRadius:0, border:'1.5px solid #e6e8ec' }}>
              <div className="admin-card-header"><h2>CTA section</h2><p>Bottom call-to-action on /about</p></div>
              <form onSubmit={savePage} className="admin-card-body">
                <div className="admin-form-grid">
                  <div className="admin-field"><label>Title</label><input value={page.cta_title} onChange={e=>setPage({...page, cta_title:e.target.value})} style={{borderRadius:0}} /></div>
                  <div className="admin-field"><label>Secondary button text</label><input value={page.cta_secondary_text} onChange={e=>setPage({...page, cta_secondary_text:e.target.value})} style={{borderRadius:0}} /></div>
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Subtitle</label><textarea value={page.cta_subtitle} onChange={e=>setPage({...page, cta_subtitle:e.target.value})} style={{borderRadius:0}} /></div>
                  <div className="admin-field"><label>Primary button text</label><input value={page.cta_primary_text} onChange={e=>setPage({...page, cta_primary_text:e.target.value})} style={{borderRadius:0}} /></div>
                </div>
                <div className="admin-form-actions"><button className="admin-btn primary" type="submit" disabled={saving} style={{borderRadius:0, border:'1.5px solid #f99652'}}>{saving?'Saving…':'Save CTA'}</button></div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Pillar Popup Modal */}
        <AdminModal open={!!pillarForm} onClose={()=>setPillarForm(null)} title={pillarForm?.id ? 'Edit Pillar' : 'New Pillar'} subtitle="Straight corners • Orange outline • POST /api/admin/cms/about/pillars/ — PUT/DELETE /api/admin/cms/about/pillars/<id>/">
          {pillarForm && (
            <form onSubmit={savePillar}>
              <div className="admin-form-grid">
                <div className="admin-field"><label>Icon (Material)</label><input value={pillarForm.icon} onChange={e=>setPillarForm({...pillarForm, icon:e.target.value})} placeholder="shield" style={{borderRadius:0, border:'1.5px solid #e6e8ec'}} /></div>
                <div className="admin-field"><label>Order</label><input type="number" value={pillarForm.order} onChange={e=>setPillarForm({...pillarForm, order:Number(e.target.value)})} style={{borderRadius:0}} /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Title</label><input required value={pillarForm.title} onChange={e=>setPillarForm({...pillarForm, title:e.target.value})} placeholder="Safety First" style={{borderRadius:0, border:'1.5px solid #f99652'}} /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Description</label><textarea required value={pillarForm.description} onChange={e=>setPillarForm({...pillarForm, description:e.target.value})} placeholder="Describe the pillar…" style={{borderRadius:0}} /></div>
                {pillarForm.icon && (
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Icon preview</label><div style={{ width:56, height:56, border:'1.5px solid #f99652', borderRadius:0, display:'grid', placeItems:'center', background:'#fff' }}><span className="material-icons" style={{ color:'#f99652', fontSize:28 }}>{pillarForm.icon}</span></div></div>
                )}
              </div>
              <div className="admin-form-actions" style={{ marginTop:12 }}>
                <button type="button" className="admin-btn" onClick={()=>setPillarForm(null)} disabled={saving} style={{borderRadius:0, border:'1.5px solid #e6e8ec'}}>Cancel</button>
                <button className="admin-btn primary" type="submit" disabled={saving} style={{borderRadius:0, border:'1.5px solid #f99652'}}>{saving?'Saving…':'Save Pillar'}</button>
              </div>
            </form>
          )}
        </AdminModal>

        {/* Mentor Popup Modal with image preview & progress */}
        <AdminModal open={!!mentorForm} onClose={()=>{ setMentorForm(null); setMentorFile(null); setMentorPreview(null); setProgress(0)}} title={mentorForm?.id ? 'Edit Mentor' : 'New Mentor'} subtitle="Straight corners • Orange outline • Photo preview & upload % • POST/PUT /api/admin/cms/about/mentors/<id>/ with photo via uploadWithProgress">
          {mentorForm && (
            <form onSubmit={saveMentor}>
              <div className="admin-form-grid">
                <div className="admin-field"><label>Name</label><input required value={mentorForm.name} onChange={e=>setMentorForm({...mentorForm, name:e.target.value})} placeholder="Aminata Conteh" style={{borderRadius:0, border:'1.5px solid #f99652'}} /></div>
                <div className="admin-field"><label>Badge</label><input value={mentorForm.badge} onChange={e=>setMentorForm({...mentorForm, badge:e.target.value})} placeholder="Lead Instructor" style={{borderRadius:0}} /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Role / specialty</label><input value={mentorForm.role} onChange={e=>setMentorForm({...mentorForm, role:e.target.value})} placeholder="15 Years Experience • Defensive Driving" style={{borderRadius:0}} /></div>
                <div className="admin-field"><label>Order</label><input type="number" value={mentorForm.order} onChange={e=>setMentorForm({...mentorForm, order:Number(e.target.value)})} style={{borderRadius:0}} /></div>
                <div className="admin-field"><label>Active</label><select value={String(mentorForm.is_active)} onChange={e=>setMentorForm({...mentorForm, is_active:e.target.value==='true'})} style={{borderRadius:0}}><option value="true">Active</option><option value="false">Hidden</option></select></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Photo — preview below (thumbnail & table)</label>
                  {(mentorPreview || mentorForm.photo) && <div style={{ width:96, height:96, border:'1.5px solid #f99652', borderRadius:0, overflow:'hidden', background:'#f2f3f5', display:'grid', placeItems:'center', marginBottom:8 }}>{(mentorPreview || mentorForm.photo) ? <img src={mentorPreview || mentorForm.photo} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : <span className="material-icons" style={{color:'#9aa1b1'}}>person</span>}</div>}
                  {!mentorPreview && !mentorForm.photo && <div style={{ width:96, height:96, border:'1.5px dashed #d9dce1', borderRadius:0, display:'grid', placeItems:'center', background:'#fcfcfd', marginBottom:8 }}><span className="material-icons" style={{color:'#9aa1b1'}}>person</span></div>}
                  <input type="file" accept="image/*" onChange={e=>{ const f=e.target.files?.[0]||null; setMentorFile(f); if(f) { const url=URL.createObjectURL(f); setMentorPreview(url); setMentorForm(prev=>({ ...prev, photo:url })) } }} style={{borderRadius:0}} />
                  {mentorFile && <small style={{fontSize:11, color:'#0f62fe', display:'block', marginTop:4}}>{mentorFile.name} → photo via uploadWithProgress</small>}
                  {!mentorFile && mentorPreview && <small style={{fontSize:11, color:'#6b7280'}}>Current photo — choose a new file to replace</small>}
                  {mentorFile && <small style={{ fontSize:11, color:'#6b7280', display:'block' }}>Will upload as <code>photo</code> via FormData with credentials include</small>}
                </div>
                {saving && progress>0 && (
                  <div style={{ gridColumn:'1 / -1' }}>
                    <div style={{ height:6, background:'#f2f3f5', borderRadius:0, overflow:'hidden', border:'1px solid #ffd7b8' }}><div style={{ width:`${progress}%`, height:'100%', background:'#f99652', transition:'width 0.2s' }} /></div>
                    <small style={{fontSize:11, color:'#6b7280'}}>{progress}% uploading…</small>
                  </div>
                )}
              </div>
              <div className="admin-form-actions" style={{ marginTop:12 }}>
                <button type="button" className="admin-btn" onClick={()=>{ setMentorForm(null); setMentorFile(null); setMentorPreview(null); setProgress(0)}} disabled={saving} style={{borderRadius:0, border:'1.5px solid #e6e8ec'}}>Cancel</button>
                <button type="submit" className="admin-btn primary" disabled={saving} style={{borderRadius:0, border:'1.5px solid #f99652'}}>{saving ? `Saving ${progress}%…` : 'Save Mentor'}</button>
              </div>
            </form>
          )}
        </AdminModal>

        {/* Delete confirms */}
        <AdminModal open={!!confirmPillar} onClose={()=>setConfirmPillar(null)} title="Confirm delete" subtitle="DELETE /api/admin/cms/about/pillars/<id>/ — removes from live frontend">
          <p style={{fontSize:13, color:'#475467'}}>Are you sure you want to delete this pillar? This cannot be undone.</p>
          <div style={{display:'flex', gap:8, justifyContent:'flex-end', marginTop:12}}>
            <button className="admin-btn" style={{borderRadius:0, border:'1.5px solid #e6e8ec'}} onClick={()=>setConfirmPillar(null)}>Cancel</button>
            <button className="admin-btn primary" style={{borderRadius:0, background:'#b42318', borderColor:'#b42318'}} onClick={deletePillar} disabled={saving}>{saving ? 'Deleting…' : 'Yes, delete'}</button>
          </div>
        </AdminModal>

        <AdminModal open={!!confirmMentor} onClose={()=>setConfirmMentor(null)} title="Confirm delete" subtitle="DELETE /api/admin/cms/about/mentors/<id>/ — removes from live frontend">
          <p style={{fontSize:13, color:'#475467'}}>Are you sure you want to delete this mentor? This cannot be undone.</p>
          <div style={{display:'flex', gap:8, justifyContent:'flex-end', marginTop:12}}>
            <button className="admin-btn" style={{borderRadius:0, border:'1.5px solid #e6e8ec'}} onClick={()=>setConfirmMentor(null)}>Cancel</button>
            <button className="admin-btn primary" style={{borderRadius:0, background:'#b42318', borderColor:'#b42318'}} onClick={deleteMentor} disabled={saving}>{saving ? 'Deleting…' : 'Yes, delete'}</button>
          </div>
        </AdminModal>

        <FeedbackModal open={feedback.open} type={feedback.type} title={feedback.title} message={feedback.message} onClose={()=>setFeedback({...feedback, open:false})} />
      </PageMotion>
    </>
  )
}
