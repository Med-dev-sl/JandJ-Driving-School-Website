import { motion, AnimatePresence } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Topbar from '../components/Topbar'
import { PageMotion } from '../components/Motion'
import { api, safeGet } from '../api/client'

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
  const [toast, setToast] = useState('')
  const [toastTone, setToastTone] = useState('success')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [heroFile, setHeroFile] = useState(null)
  const [missionFile, setMissionFile] = useState(null)
  const [mentorFile, setMentorFile] = useState(null)
  const [pillarForm, setPillarForm] = useState(null)
  const [mentorForm, setMentorForm] = useState(null)

  const flash = (m, tone='success')=>{ setToast(m); setToastTone(tone); setTimeout(()=>setToast(''),3000)}

  // ── load helpers ──
  const loadAbout = async ()=>{
    // try admin first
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
    setSaving(true)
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
        await api.post('/api/admin/cms/about/', fd, { isForm:true })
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
      flash('About page saved — live on frontend')
      setHeroFile(null); setMissionFile(null)
      await loadAbout()
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      flash(isAuth ? 'Not staff — login at /login/ to persist (demo fallback)' : (err.message||'Save failed'), isAuth ? 'warning':'error')
    }finally{ setSaving(false) }
  }

  const addPillar = ()=> setPillarForm({ icon:'shield', title:'', description:'', order: pillars.length })
  const savePillar = async (e)=>{
    e.preventDefault()
    if(!pillarForm.title) return flash('Title required','error')
    setSaving(true)
    try{
      const payload = { icon: pillarForm.icon||'', title: pillarForm.title, description: pillarForm.description||'', order: Number(pillarForm.order)||0 }
      if(pillarForm.id){
        await api.put(`/api/admin/cms/about/pillars/${pillarForm.id}/`, payload)
        flash('Pillar updated — live')
      }else{
        try{
          await api.post('/api/admin/cms/about/pillars/', payload)
        }catch(err){
          if(err.data?.error?.includes('Create AboutPage first')){
            await api.post('/api/admin/cms/about/', { hero_title: page.hero_title||'About J & J Driving School' })
            await api.post('/api/admin/cms/about/pillars/', payload)
          } else throw err
        }
        flash('Pillar added — live')
      }
      await loadPillars()
      setPillarForm(null)
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){
        if(pillarForm.id){ setPillars(l=> l.map(x=> x.id===pillarForm.id ? { ...pillarForm } : x)); flash('Pillar updated (demo)','warning') }
        else { setPillars(l=> [{ id:Date.now(), ...pillarForm }, ...l]); flash('Pillar added (demo)','warning') }
        setPillarForm(null)
      } else flash(err.message||'Save failed','error')
    }finally{ setSaving(false) }
  }
  const deletePillar = async (id)=>{
    if(!confirm('Delete this pillar?')) return
    setSaving(true)
    try{
      await api.del(`/api/admin/cms/about/pillars/${id}/`)
      flash('Pillar deleted — live')
      await loadPillars()
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){ setPillars(l=>l.filter(x=>x.id!==id)); flash('Deleted locally (demo) — login as staff to persist','warning') }
      else flash(err.message||'Delete failed','error')
    }finally{ setSaving(false) }
  }

  const addMentor = ()=> { setMentorFile(null); setMentorForm({ name:'', role:'', badge:'', photo:null, order: mentors.length, is_active:true })}
  const saveMentor = async (e)=>{
    e.preventDefault()
    if(!mentorForm.name) return flash('Name required','error')
    setSaving(true)
    try{
      const isUpdate = !!mentorForm.id && !String(mentorForm.id).startsWith('tmp')
      const hasFile = !!mentorFile
      if(hasFile){
        const fd = new FormData()
        fd.append('name', mentorForm.name||'')
        fd.append('role', mentorForm.role||'')
        fd.append('badge', mentorForm.badge||'')
        fd.append('order', String(Number(mentorForm.order)||0))
        fd.append('is_active', String(mentorForm.is_active))
        fd.append('photo', mentorFile)
        if(isUpdate){
          await api.put(`/api/admin/cms/about/mentors/${mentorForm.id}/`, fd, { isForm:true })
          flash('Mentor updated — live')
        }else{
          try{
            await api.post('/api/admin/cms/about/mentors/', fd, { isForm:true })
          }catch(err){
            if(err.data?.error?.includes('Create AboutPage first')){
              await api.post('/api/admin/cms/about/', { hero_title: page.hero_title||'About J & J Driving School' })
              await api.post('/api/admin/cms/about/mentors/', fd, { isForm:true })
            } else throw err
          }
          flash('Mentor added — live')
        }
      }else{
        const payload = { name: mentorForm.name, role: mentorForm.role||'', badge: mentorForm.badge||'', order: Number(mentorForm.order)||0, is_active: !!mentorForm.is_active }
        if(isUpdate){
          await api.put(`/api/admin/cms/about/mentors/${mentorForm.id}/`, payload)
          flash('Mentor updated — live')
        }else{
          try{
            await api.post('/api/admin/cms/about/mentors/', payload)
          }catch(err){
            if(err.data?.error?.includes('Create AboutPage first')){
              await api.post('/api/admin/cms/about/', { hero_title: page.hero_title||'About J & J Driving School' })
              await api.post('/api/admin/cms/about/mentors/', payload)
            } else throw err
          }
          flash('Mentor added — live')
        }
      }
      await loadMentors()
      setMentorForm(null); setMentorFile(null)
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){
        if(mentorForm.id){ setMentors(l=> l.map(x=> x.id===mentorForm.id ? { ...mentorForm } : x)); flash('Mentor updated (demo)','warning')}
        else { setMentors(l=> [{ id:Date.now(), ...mentorForm }, ...l]); flash('Mentor added (demo)','warning')}
        setMentorForm(null); setMentorFile(null)
      } else flash(err.message||'Save failed','error')
    }finally{ setSaving(false) }
  }
  const deleteMentor = async (id)=>{
    if(!confirm('Delete this mentor?')) return
    setSaving(true)
    try{
      await api.del(`/api/admin/cms/about/mentors/${id}/`)
      flash('Mentor deleted — live')
      await loadMentors()
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){ setMentors(l=>l.filter(x=>x.id!==id)); flash('Deleted locally (demo) — login as staff to persist','warning')}
      else flash(err.message||'Delete failed','error')
    }finally{ setSaving(false) }
  }

  return (
    <>
      <Topbar title="About Page" subtitle="Manage hero, mission, pillars, mentors & CTA — previews at /about" onMenu={()=>setOpen(v=>!v)} actions={<button className="admin-primary-btn" onClick={savePage} disabled={saving||loading} style={{opacity: saving||loading?0.7:1}}><span className="material-icons" style={{fontSize:18}}>{saving?'hourglass_empty':'save'}</span> {saving?'Saving…':'Save all'}</button>} />
      <PageMotion className="admin-content">
        {toast && <div className={`admin-alert ${toastTone==='error'?'error': toastTone==='warning'?'warning':'success'}`}>{toast}</div>}
        {loading && <div style={{ fontSize:13, color:'#6b7280', marginBottom:10 }}>Loading live content…</div>}

        <div style={{ display:'flex', gap:8, marginBottom:14, flexWrap:'wrap' }}>
          {tabs.map(t=>(
            <button key={t} onClick={()=>setTab(t)} className={tab===t ? 'admin-btn primary' : 'admin-btn'}>{t}</button>
          ))}
          <a href="/api/cms/about/" target="_blank" rel="noreferrer" className="admin-btn" style={{ textDecoration:'none', marginLeft:'auto' }}>View JSON</a>
          <span style={{ fontSize:11, color:'#9aa1b1', alignSelf:'center' }}>Live Django API at /api/admin/cms/about/…</span>
        </div>

        {tab==='Hero' && (
          <div className="admin-card">
            <div className="admin-card-header"><h2>Hero section</h2><p>Top banner on /about • POST /api/admin/cms/about/ with hero_image</p></div>
            <form onSubmit={savePage} className="admin-card-body">
              <div className="admin-form-grid">
                <div className="admin-field"><label>Hero title</label><input value={page.hero_title} onChange={e=>setPage({...page, hero_title:e.target.value})} /></div>
                <div className="admin-field"><label>Active</label><select value={String(page.is_active)} onChange={e=>setPage({...page, is_active:e.target.value==='true'})}><option value="true">Active</option><option value="false">Hidden</option></select></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Hero subtitle</label><textarea value={page.hero_subtitle} onChange={e=>setPage({...page, hero_subtitle:e.target.value})} /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Hero image</label>
                  <div style={{ height:120, border:'1px dashed #d9dce1', borderRadius:10, overflow:'hidden', display:'grid', placeItems:'center', background:'#fcfcfd' }}>
                    {page.hero_image ? <img src={page.hero_image} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : <span style={{ fontSize:12, color:'#9aa1b1' }}>No image</span>}
                  </div>
                  <div style={{ display:'flex', gap:8, marginTop:8, alignItems:'center', flexWrap:'wrap' }}>
                    <label className="admin-btn" style={{ cursor:'pointer', width:'fit-content' }}>Upload image<input type="file" accept="image/*" style={{display:'none'}} onChange={e=>{ const f=e.target.files?.[0]; if(f){ setHeroFile(f); setPage({...page, hero_image: URL.createObjectURL(f)})}}} /></label>
                    {heroFile && <span style={{ fontSize:11, color:'#0f62fe' }}>{heroFile.name}</span>}
                    {(page.hero_image||heroFile) && <button type="button" className="admin-btn" onClick={()=>{ setHeroFile(null); setPage({...page, hero_image:null})}}>Remove</button>}
                  </div>
                  {heroFile && <small style={{ fontSize:11, color:'#6b7280', marginTop:4, display:'block' }}>Will upload as <code>hero_image</code> via FormData (credentials include)</small>}
                </div>
              </div>
              <div className="admin-form-actions"><button className="admin-btn primary" type="submit" disabled={saving}>{saving?'Saving…':'Save hero'}</button></div>
            </form>
          </div>
        )}

        {tab==='Mission' && (
          <div className="admin-card">
            <div className="admin-card-header"><h2>Mission section</h2><p>Watermark, title, description, stats & image • mission_image</p></div>
            <form onSubmit={savePage} className="admin-card-body">
              <div className="admin-form-grid">
                <div className="admin-field"><label>Watermark</label><input value={page.mission_watermark} onChange={e=>setPage({...page, mission_watermark:e.target.value})} /></div>
                <div className="admin-field"><label>Mission title</label><input value={page.mission_title} onChange={e=>setPage({...page, mission_title:e.target.value})} /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Description</label><textarea value={page.mission_description} onChange={e=>setPage({...page, mission_description:e.target.value})} /></div>
                <div className="admin-field"><label>Stat 1 value</label><input value={page.mission_stat1_value} onChange={e=>setPage({...page, mission_stat1_value:e.target.value})} /></div>
                <div className="admin-field"><label>Stat 1 label</label><input value={page.mission_stat1_label} onChange={e=>setPage({...page, mission_stat1_label:e.target.value})} /></div>
                <div className="admin-field"><label>Stat 2 value</label><input value={page.mission_stat2_value} onChange={e=>setPage({...page, mission_stat2_value:e.target.value})} /></div>
                <div className="admin-field"><label>Stat 2 label</label><input value={page.mission_stat2_label} onChange={e=>setPage({...page, mission_stat2_label:e.target.value})} /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Mission image</label>
                  <div style={{ height:120, border:'1px solid #e6e8ec', borderRadius:10, overflow:'hidden', display:'grid', placeItems:'center', background:'#f2f3f5' }}>{page.mission_image ? <img src={page.mission_image} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : <span className="material-icons" style={{color:'#9aa1b1'}}>image</span>}</div>
                  <div style={{ display:'flex', gap:8, marginTop:8, alignItems:'center', flexWrap:'wrap' }}>
                    <label className="admin-btn" style={{ cursor:'pointer', width:'fit-content' }}>Upload<input type="file" accept="image/*" style={{display:'none'}} onChange={e=>{ const f=e.target.files?.[0]; if(f){ setMissionFile(f); setPage({...page, mission_image: URL.createObjectURL(f)})}}} /></label>
                    {missionFile && <span style={{ fontSize:11, color:'#0f62fe' }}>{missionFile.name}</span>}
                    {page.mission_image && <button type="button" className="admin-btn" onClick={()=>{ setMissionFile(null); setPage({...page, mission_image:null})}}>Remove preview</button>}
                  </div>
                  {missionFile && <small style={{ fontSize:11, color:'#6b7280' }}>Will upload as <code>mission_image</code> via FormData</small>}
                </div>
              </div>
              <div className="admin-form-actions"><button className="admin-btn primary" type="submit" disabled={saving}>{saving?'Saving…':'Save mission'}</button></div>
            </form>
          </div>
        )}

        {tab==='Pillars' && (
          <>
            <div className="admin-card" style={{ marginBottom:14 }}>
              <div className="admin-card-header"><div><h2>Pillars header</h2><p>Label + title above the 3 pillars • POST /api/admin/cms/about/</p></div><button className="admin-primary-btn" onClick={addPillar}><span className="material-icons" style={{fontSize:18}}>add</span> Add pillar</button></div>
              <div className="admin-card-body">
                <div className="admin-form-grid">
                  <div className="admin-field"><label>Label</label><input value={page.pillars_label} onChange={e=>setPage({...page, pillars_label:e.target.value})} /></div>
                  <div className="admin-field"><label>Title</label><input value={page.pillars_title} onChange={e=>setPage({...page, pillars_title:e.target.value})} /></div>
                </div>
                <div className="admin-form-actions"><button className="admin-btn primary" onClick={savePage} disabled={saving}>{saving?'Saving…':'Save header'}</button></div>
              </div>
            </div>

            {pillarForm && (
              <div className="admin-card" style={{ marginBottom:14 }}>
                <div className="admin-card-header"><h2>{pillarForm.id ? 'Edit pillar' : 'New pillar'}</h2><button className="admin-btn" onClick={()=>setPillarForm(null)}>Close</button></div>
                <form onSubmit={savePillar} className="admin-card-body">
                  <div className="admin-form-grid">
                    <div className="admin-field"><label>Icon (Material)</label><input value={pillarForm.icon} onChange={e=>setPillarForm({...pillarForm, icon:e.target.value})} placeholder="shield" /></div>
                    <div className="admin-field"><label>Order</label><input type="number" value={pillarForm.order} onChange={e=>setPillarForm({...pillarForm, order:Number(e.target.value)})} /></div>
                    <div className="admin-field"><label>Title</label><input required value={pillarForm.title} onChange={e=>setPillarForm({...pillarForm, title:e.target.value})} /></div>
                    <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Description</label><textarea required value={pillarForm.description} onChange={e=>setPillarForm({...pillarForm, description:e.target.value})} /></div>
                  </div>
                  <div className="admin-form-actions"><button type="button" className="admin-btn" onClick={()=>setPillarForm(null)} disabled={saving}>Cancel</button><button className="admin-btn primary" type="submit" disabled={saving}>{saving?'Saving…':'Save'}</button></div>
                </form>
              </div>
            )}

            <div className="admin-card">
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead><tr><th>Icon</th><th>Title</th><th>Description</th><th>Order</th><th></th></tr></thead>
                  <tbody>
                    {pillars.sort((a,b)=>a.order-b.order).map(p=>(
                      <tr key={p.id}>
                        <td><span className="material-icons" style={{ color:'#f99652' }}>{p.icon}</span></td>
                        <td style={{ fontWeight:700 }}>{p.title}</td>
                        <td style={{ maxWidth:360, fontSize:12, color:'#475467' }}>{p.description}</td>
                        <td>{p.order}</td>
                        <td><div className="admin-actions-row"><button className="admin-btn-sm" onClick={()=>setPillarForm(p)}>Edit</button><button className="admin-btn-sm danger" onClick={()=>deletePillar(p.id)} disabled={saving}>Delete</button></div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {tab==='Mentors' && (
          <>
            <div className="admin-card" style={{ marginBottom:14 }}>
              <div className="admin-card-header"><div><h2>Mentors header</h2><p>Title, description & button text • POST /api/admin/cms/about/</p></div><button className="admin-primary-btn" onClick={addMentor}><span className="material-icons" style={{fontSize:18}}>person_add</span> Add mentor</button></div>
              <div className="admin-card-body">
                <div className="admin-form-grid">
                  <div className="admin-field"><label>Title</label><input value={page.mentors_title} onChange={e=>setPage({...page, mentors_title:e.target.value})} /></div>
                  <div className="admin-field"><label>Button text</label><input value={page.mentors_button_text} onChange={e=>setPage({...page, mentors_button_text:e.target.value})} /></div>
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Description</label><textarea value={page.mentors_description} onChange={e=>setPage({...page, mentors_description:e.target.value})} /></div>
                </div>
                <div className="admin-form-actions"><button className="admin-btn primary" onClick={savePage} disabled={saving}>{saving?'Saving…':'Save header'}</button></div>
              </div>
            </div>

            {mentorForm && (
              <div className="admin-card" style={{ marginBottom:14 }}>
                <div className="admin-card-header"><h2>{mentorForm.id ? 'Edit mentor' : 'New mentor'}</h2><button className="admin-btn" onClick={()=>{ setMentorForm(null); setMentorFile(null)}}>Close</button></div>
                <form onSubmit={saveMentor} className="admin-card-body">
                  <div className="admin-form-grid">
                    <div className="admin-field"><label>Name</label><input required value={mentorForm.name} onChange={e=>setMentorForm({...mentorForm, name:e.target.value})} /></div>
                    <div className="admin-field"><label>Badge</label><input value={mentorForm.badge} onChange={e=>setMentorForm({...mentorForm, badge:e.target.value})} placeholder="Lead Instructor" /></div>
                    <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Role / specialty</label><input value={mentorForm.role} onChange={e=>setMentorForm({...mentorForm, role:e.target.value})} placeholder="15 Years Experience • Defensive Driving" /></div>
                    <div className="admin-field"><label>Order</label><input type="number" value={mentorForm.order} onChange={e=>setMentorForm({...mentorForm, order:Number(e.target.value)})} /></div>
                    <div className="admin-field"><label>Active</label><select value={String(mentorForm.is_active)} onChange={e=>setMentorForm({...mentorForm, is_active:e.target.value==='true'})}><option value="true">Active</option><option value="false">Hidden</option></select></div>
                    <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Photo</label>
                      <div style={{ display:'flex', gap:10, alignItems:'center', flexWrap:'wrap' }}>
                        <div style={{ width:56, height:56, borderRadius:10, background:'#f2f3f5', border:'1px solid #e6e8ec', overflow:'hidden', display:'grid', placeItems:'center' }}>{mentorForm.photo ? <img src={mentorForm.photo} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : <span className="material-icons" style={{color:'#9aa1b1'}}>person</span>}</div>
                        <label className="admin-btn" style={{cursor:'pointer'}}>Upload<input type="file" accept="image/*" style={{display:'none'}} onChange={e=>{ const f=e.target.files?.[0]; if(f){ setMentorFile(f); setMentorForm({...mentorForm, photo: URL.createObjectURL(f)})}}} /></label>
                        {mentorFile && <span style={{ fontSize:11, color:'#0f62fe' }}>{mentorFile.name} → photo</span>}
                        {mentorForm.photo && <button type="button" className="admin-btn" onClick={()=>{ setMentorFile(null); setMentorForm({...mentorForm, photo:null})}}>Remove</button>}
                      </div>
                      {mentorFile && <small style={{ fontSize:11, color:'#6b7280', marginTop:4, display:'block' }}>Will upload as <code>photo</code> via FormData</small>}
                    </div>
                  </div>
                  <div className="admin-form-actions"><button type="button" className="admin-btn" onClick={()=>{ setMentorForm(null); setMentorFile(null)}} disabled={saving}>Cancel</button><button className="admin-btn primary" type="submit" disabled={saving}>{saving?'Saving…':'Save'}</button></div>
                </form>
              </div>
            )}

            <div className="admin-card">
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead><tr><th>Mentor</th><th>Role</th><th>Badge</th><th>Order</th><th>Status</th><th></th></tr></thead>
                  <tbody>
                    {mentors.sort((a,b)=>a.order-b.order).map(m=>(
                      <tr key={m.id}>
                        <td><div style={{ display:'flex', gap:10, alignItems:'center' }}><div style={{ width:36, height:36, borderRadius:8, background:'#f2f3f5', border:'1px solid #e6e8ec', overflow:'hidden', display:'grid', placeItems:'center' }}>{m.photo ? <img src={m.photo} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : m.name[0]}</div><strong>{m.name}</strong></div></td>
                        <td style={{ fontSize:12, color:'#475467', maxWidth:240 }}>{m.role || '—'}</td>
                        <td>{m.badge || '—'}</td>
                        <td>{m.order}</td>
                        <td>{m.is_active ? <span className="admin-badge success">Active</span> : <span className="admin-badge neutral">Hidden</span>}</td>
                        <td><div className="admin-actions-row"><button className="admin-btn-sm" onClick={()=>{ setMentorFile(null); setMentorForm(m)}}>Edit</button><button className="admin-btn-sm danger" onClick={()=>deleteMentor(m.id)} disabled={saving}>Delete</button></div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {tab==='CTA' && (
          <div className="admin-card">
            <div className="admin-card-header"><h2>CTA section</h2><p>Bottom call-to-action on /about</p></div>
            <form onSubmit={savePage} className="admin-card-body">
              <div className="admin-form-grid">
                <div className="admin-field"><label>Title</label><input value={page.cta_title} onChange={e=>setPage({...page, cta_title:e.target.value})} /></div>
                <div className="admin-field"><label>Secondary button text</label><input value={page.cta_secondary_text} onChange={e=>setPage({...page, cta_secondary_text:e.target.value})} /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Subtitle</label><textarea value={page.cta_subtitle} onChange={e=>setPage({...page, cta_subtitle:e.target.value})} /></div>
                <div className="admin-field"><label>Primary button text</label><input value={page.cta_primary_text} onChange={e=>setPage({...page, cta_primary_text:e.target.value})} /></div>
              </div>
              <div className="admin-form-actions"><button className="admin-btn primary" type="submit" disabled={saving}>{saving?'Saving…':'Save CTA'}</button></div>
            </form>
          </div>
        )}
      </PageMotion>
    </>
  )
}
