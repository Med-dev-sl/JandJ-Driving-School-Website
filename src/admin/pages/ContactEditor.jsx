import { motion, AnimatePresence } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Topbar from '../components/Topbar'
import { PageMotion } from '../components/Motion'
import { api, safeGet, uploadWithProgress } from '../api/client'
import AdminModal from '../components/AdminModal'
import FeedbackModal from '../components/FeedbackModal'

const tabs = ['Hero','Form','Campus & Cards','Coverage','FAQs','CTA']

export default function ContactEditor(){
  const { setOpen } = useOutletContext()
  const [tab, setTab] = useState('Hero')
  const [page, setPage] = useState({
    hero_title:'Get in Touch with J & J Driving School', hero_subtitle:'We reply within hours — visit, call or send an inquiry.', hero_image:null, call_btn_text:'Call 1-800-DRIVE-JJ', call_btn_phone:'1-800-DRIVE-JJ', consult_btn_text:'Book Consultation',
    form_label:'INSTANT RESPONSE INTAKE', form_title:'Send an Inquiry or Schedule a Consultation', form_description:'Fill the form and we will call you back.', form_privacy:'We respect your privacy. No spam.', program_options:'Foundations Program\nComprehensive Mastery\nRefresher Course\nIntensive Bootcamp',
    campus_label:'MAIN CAMPUS & DISPATCH', campus_title:'Walk-ins Welcome', campus_subtitle:'Brooklyn Operational Center', campus_description:'Corner of 74th & Ridge Boulevard.', campus_address_line1:'7420 Ridge Blvd', campus_address_line2:'Brooklyn, NY 11209', campus_directions_text:'Get Directions', campus_map_url:'https://maps.google.com',
    desk_label:'DESK SERVICES AVAILABLE ON-SITE', desk_services:'License processing\nDocument verification\nPayment & receipts',
    service_areas_title:'Door-to-Door Pickup', service_areas_description:'We provide complimentary pickup in:', service_areas:'Bay Ridge\nSunset Park\nBorough Park', service_areas_note:'+ Surrounding NYC Zones',
    fleet_title:'Dual-Pedal Safety Fleet', fleet_description:'Brand-new, instructor-controlled vehicles.',
    faq_label:'NEED QUICK CLARIFICATION?', faq_title:'Frequently Asked Questions', faq_description:'Quick answers about lessons, pickup and road tests.',
    cta_label:'IMMEDIATE ASSISTANCE', cta_title:'Have an urgent scheduling request or road test this week?', cta_description:'Our team can help you this week.', cta_phone:'1-800-DRIVE-JJ', cta_map_text:'Directions to Campus',
  })
  const [cards, setCards] = useState([
    { id:1, icon:'call', label:'HOTLINE', title:'Phone Inquiries', description:'Talk to our team', line1:'1-800-DRIVE-JJ', line2:'Mon–Sat 8am–7pm', order:0 },
    { id:2, icon:'mail', label:'EMAIL', title:'Email Us', description:'We reply quickly', line1:'info@jjdrivingschool.com', line2:'', order:1 },
    { id:3, icon:'location_on', label:'CAMPUS', title:'Visit Us', description:'Walk-ins welcome', line1:'7420 Ridge Blvd', line2:'Brooklyn, NY 11209', order:2 },
  ])
  const [faqs, setFaqs] = useState([
    { id:1, question:'Do you offer door-to-door pickup?', answer:'Yes, we pick you up from home, school or work in our service areas.', order:0 },
    { id:2, question:'What is the pass rate?', answer:'98% first-time pass rate with our certified instructors.', order:1 },
  ])
  const [cardForm, setCardForm] = useState(null)
  const [faqForm, setFaqForm] = useState(null)
  const [toast, setToast] = useState('')
  const [toastTone, setToastTone] = useState('success')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [heroFile, setHeroFile] = useState(null)
  const [progress, setProgress] = useState(0)
  const [feedback, setFeedback] = useState({ open:false, type:'success', title:'', message:'' })
  const [confirmCard, setConfirmCard] = useState(null)
  const [confirmFaq, setConfirmFaq] = useState(null)

  const flash = (m, tone='success')=>{ setToast(m); setToastTone(tone); setTimeout(()=>setToast(''),3000)}

  // ── loaders ──
  const loadContact = async ()=>{
    try{
      const data = await api.get('/api/admin/cms/contact/')
      const p = data?.page || data
      if(p && (p.hero_title !== undefined || p.hero_subtitle !== undefined || p.form_label !== undefined)){
        setPage(prev=>({
          ...prev,
          hero_title: p.hero_title ?? prev.hero_title,
          hero_subtitle: p.hero_subtitle ?? prev.hero_subtitle,
          hero_image: p.hero_image ?? prev.hero_image,
          call_btn_text: p.call_btn_text ?? prev.call_btn_text,
          call_btn_phone: p.call_btn_phone ?? prev.call_btn_phone,
          consult_btn_text: p.consult_btn_text ?? prev.consult_btn_text,
          form_label: p.form_label ?? prev.form_label,
          form_title: p.form_title ?? prev.form_title,
          form_description: p.form_description ?? prev.form_description,
          form_privacy: p.form_privacy ?? prev.form_privacy,
          program_options: p.program_options ?? prev.program_options,
          campus_label: p.campus_label ?? prev.campus_label,
          campus_title: p.campus_title ?? prev.campus_title,
          campus_subtitle: p.campus_subtitle ?? prev.campus_subtitle,
          campus_description: p.campus_description ?? prev.campus_description,
          campus_address_line1: p.campus_address_line1 ?? prev.campus_address_line1,
          campus_address_line2: p.campus_address_line2 ?? prev.campus_address_line2,
          campus_directions_text: p.campus_directions_text ?? prev.campus_directions_text,
          campus_map_url: p.campus_map_url ?? prev.campus_map_url,
          desk_label: p.desk_label ?? prev.desk_label,
          desk_services: p.desk_services ?? prev.desk_services,
          service_areas_title: p.service_areas_title ?? prev.service_areas_title,
          service_areas_description: p.service_areas_description ?? prev.service_areas_description,
          service_areas: p.service_areas ?? prev.service_areas,
          service_areas_note: p.service_areas_note ?? prev.service_areas_note,
          fleet_title: p.fleet_title ?? prev.fleet_title,
          fleet_description: p.fleet_description ?? prev.fleet_description,
          faq_label: p.faq_label ?? prev.faq_label,
          faq_title: p.faq_title ?? prev.faq_title,
          faq_description: p.faq_description ?? prev.faq_description,
          cta_label: p.cta_label ?? prev.cta_label,
          cta_title: p.cta_title ?? prev.cta_title,
          cta_description: p.cta_description ?? prev.cta_description,
          cta_phone: p.cta_phone ?? prev.cta_phone,
          cta_map_text: p.cta_map_text ?? prev.cta_map_text,
        }))
        return
      }
    }catch(e){ if(e.status && ![401,403,404].includes(e.status)) console.warn('[Contact] admin load', e.message)}
    const d = await safeGet('/api/cms/contact/', null)
    if(!d) return
    setPage(p=>({
      ...p,
      hero_title: d.hero?.title||p.hero_title, hero_subtitle: d.hero?.subtitle||p.hero_subtitle, hero_image: d.hero?.image||p.hero_image, call_btn_text: d.hero?.call_btn_text||p.call_btn_text, call_btn_phone: d.hero?.call_btn_phone||p.call_btn_phone, consult_btn_text: d.hero?.consult_btn_text||p.consult_btn_text,
      form_label: d.form?.label||p.form_label, form_title: d.form?.title||p.form_title, form_description: d.form?.description||p.form_description, form_privacy: d.form?.privacy||p.form_privacy, program_options: (d.form?.program_options||[]).join('\n') || p.program_options,
      campus_label: d.campus?.label||p.campus_label, campus_title: d.campus?.title||p.campus_title, campus_subtitle: d.campus?.subtitle||p.campus_subtitle, campus_description: d.campus?.description||p.campus_description, campus_address_line1: d.campus?.address_line1||p.campus_address_line1, campus_address_line2: d.campus?.address_line2||p.campus_address_line2, campus_directions_text: d.campus?.directions_text||p.campus_directions_text, campus_map_url: d.campus?.map_url||p.campus_map_url,
      desk_label: d.desk?.label||p.desk_label, desk_services: (d.desk?.services||[]).join('\n') || p.desk_services,
      service_areas_title: d.service_areas?.title||p.service_areas_title, service_areas_description: d.service_areas?.description||p.service_areas_description, service_areas: (d.service_areas?.areas||[]).join('\n') || p.service_areas, service_areas_note: d.service_areas?.note||p.service_areas_note,
      fleet_title: d.fleet?.title||p.fleet_title, fleet_description: d.fleet?.description||p.fleet_description,
      faq_label: d.faq?.label||p.faq_label, faq_title: d.faq?.title||p.faq_title, faq_description: d.faq?.description||p.faq_description,
      cta_label: d.cta?.label||p.cta_label, cta_title: d.cta?.title||p.cta_title, cta_description: d.cta?.description||p.cta_description, cta_phone: d.cta?.phone||p.cta_phone, cta_map_text: d.cta?.map_text||p.cta_map_text,
    }))
    if(d.cards) setCards(d.cards.map((c,i)=>({ id:c.id||i, icon:c.icon, label:c.label, title:c.title, description:c.description, line1:c.line1, line2:c.line2, order:c.order??i })))
    if(d.faq?.items) setFaqs(d.faq.items.map((f,i)=>({ id:f.id||i, question:f.question, answer:f.answer, order:f.order??i })))
  }
  const loadCards = async ()=>{
    try{
      const data = await api.get('/api/admin/cms/contact/cards/')
      if(Array.isArray(data?.items)) setCards(data.items.map(c=>({ id:c.id, icon:c.icon, label:c.label, title:c.title, description:c.description, line1:c.line1, line2:c.line2, order:c.order??0 })))
    }catch(e){ if(e.status && ![401,403,404,400].includes(e.status)) console.warn('[Contact] cards load', e.message)}
  }
  const loadFaqs = async ()=>{
    try{
      const data = await api.get('/api/admin/cms/contact/faqs/')
      if(Array.isArray(data?.items)) setFaqs(data.items.map(f=>({ id:f.id, question:f.question, answer:f.answer, order:f.order??0 })))
    }catch(e){ if(e.status && ![401,403,404,400].includes(e.status)) console.warn('[Contact] faqs load', e.message)}
  }

  useEffect(()=>{
    let cancelled=false
    setLoading(true)
    Promise.all([loadContact(), loadCards(), loadFaqs()]).finally(()=>{ if(!cancelled) setLoading(false)})
    return()=>{ cancelled=true }
  },[])

  const savePage = async (e)=>{
    e?.preventDefault()
    setSaving(true); setProgress(0)
    try{
      const hasFile = !!heroFile
      if(hasFile){
        const fd = new FormData()
        const fields = ['hero_title','hero_subtitle','call_btn_text','call_btn_phone','consult_btn_text','form_label','form_title','form_description','form_privacy','program_options','campus_label','campus_title','campus_subtitle','campus_description','campus_address_line1','campus_address_line2','campus_directions_text','campus_map_url','desk_label','desk_services','service_areas_title','service_areas_description','service_areas','service_areas_note','fleet_title','fleet_description','faq_label','faq_title','faq_description','cta_label','cta_title','cta_description','cta_phone','cta_map_text']
        for(const k of fields) fd.append(k, page[k]||'')
        fd.append('hero_image', heroFile)
        await uploadWithProgress('/api/admin/cms/contact/', fd, setProgress, 'POST')
      }else{
        const payload = {
          hero_title: page.hero_title, hero_subtitle: page.hero_subtitle,
          call_btn_text: page.call_btn_text, call_btn_phone: page.call_btn_phone, consult_btn_text: page.consult_btn_text,
          form_label: page.form_label, form_title: page.form_title, form_description: page.form_description, form_privacy: page.form_privacy, program_options: page.program_options,
          campus_label: page.campus_label, campus_title: page.campus_title, campus_subtitle: page.campus_subtitle, campus_description: page.campus_description, campus_address_line1: page.campus_address_line1, campus_address_line2: page.campus_address_line2, campus_directions_text: page.campus_directions_text, campus_map_url: page.campus_map_url,
          desk_label: page.desk_label, desk_services: page.desk_services,
          service_areas_title: page.service_areas_title, service_areas_description: page.service_areas_description, service_areas: page.service_areas, service_areas_note: page.service_areas_note,
          fleet_title: page.fleet_title, fleet_description: page.fleet_description,
          faq_label: page.faq_label, faq_title: page.faq_title, faq_description: page.faq_description,
          cta_label: page.cta_label, cta_title: page.cta_title, cta_description: page.cta_description, cta_phone: page.cta_phone, cta_map_text: page.cta_map_text,
        }
        await api.post('/api/admin/cms/contact/', payload)
      }
      flash('Contact page saved — live on frontend')
      setFeedback({ open:true, type:'success', title:'Contact page saved', message:'Contact page saved — live on frontend' })
      setHeroFile(null)
      await loadContact()
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      const msg = isAuth ? 'Not staff — login at /login/ to persist (demo fallback)' : (err.message||'Save failed')
      flash(msg, isAuth ? 'warning':'error')
      setFeedback({ open:true, type:'error', title: isAuth ? 'Not authorized' : 'Save failed', message: msg })
    }finally{ setSaving(false); setProgress(0)}
  }

  const addCard = ()=> setCardForm({ icon:'call', label:'', title:'', description:'', line1:'', line2:'', order: cards.length })
  const saveCard = async (e)=>{
    e.preventDefault()
    if(!cardForm.title){
      setFeedback({ open:true, type:'error', title:'Validation', message:'Title required' })
      return flash('Title required','error')
    }
    setSaving(true)
    try{
      const payload = { icon: cardForm.icon||'', label: cardForm.label||'', title: cardForm.title, description: cardForm.description||'', line1: cardForm.line1||'', line2: cardForm.line2||'', order: Number(cardForm.order)||0 }
      if(cardForm.id){
        await api.put(`/api/admin/cms/contact/cards/${cardForm.id}/`, payload)
        flash('Card updated — live')
        setFeedback({ open:true, type:'success', title:'Card updated', message:'Card updated — live' })
      }else{
        try{ await api.post('/api/admin/cms/contact/cards/', payload) }
        catch(err){
          if(err.data?.error?.includes('Create ContactPage first')){
            await api.post('/api/admin/cms/contact/', { hero_title: page.hero_title||'Get in Touch' })
            await api.post('/api/admin/cms/contact/cards/', payload)
          } else throw err
        }
        flash('Card added — live')
        setFeedback({ open:true, type:'success', title:'Card added', message:'Card added — live' })
      }
      await loadCards()
      setCardForm(null)
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){
        if(cardForm.id){ setCards(l=> l.map(x=> x.id===cardForm.id ? { ...cardForm } : x)); flash('Card updated (demo)','warning')}
        else { setCards(l=> [{ id:Date.now(), ...cardForm }, ...l]); flash('Card added (demo)','warning')}
        setFeedback({ open:true, type:'error', title:'Not staff — demo save', message:'Saved locally (demo) — login as staff to persist' })
        setCardForm(null)
      } else {
        flash(err.message||'Save failed','error')
        setFeedback({ open:true, type:'error', title:'Save failed', message: err.message||'Save failed' })
      }
    }finally{ setSaving(false)}
  }
  const deleteCard = async ()=>{
    if(!confirmCard) return
    const id = confirmCard
    setSaving(true)
    try{
      await api.del(`/api/admin/cms/contact/cards/${id}/`)
      flash('Card deleted — live')
      setFeedback({ open:true, type:'success', title:'Deleted', message:'Card deleted — live' })
      await loadCards()
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){ setCards(l=>l.filter(x=>x.id!==id)); flash('Deleted locally (demo) — login as staff to persist','warning'); setFeedback({ open:true, type:'error', title:'Deleted locally', message:'Deleted locally (demo) — login as staff to persist' })}
      else { flash(err.message||'Delete failed','error'); setFeedback({ open:true, type:'error', title:'Delete failed', message: err.message||'Delete failed' }) }
    }finally{ setSaving(false); setConfirmCard(null)}
  }

  const addFaq = ()=> setFaqForm({ question:'', answer:'', order: faqs.length })
  const saveFaq = async (e)=>{
    e.preventDefault()
    if(!faqForm.question){
      setFeedback({ open:true, type:'error', title:'Validation', message:'Question required' })
      return flash('Question required','error')
    }
    setSaving(true)
    try{
      const payload = { question: faqForm.question, answer: faqForm.answer||'', order: Number(faqForm.order)||0 }
      if(faqForm.id){
        await api.put(`/api/admin/cms/contact/faqs/${faqForm.id}/`, payload)
        flash('FAQ updated — live')
        setFeedback({ open:true, type:'success', title:'FAQ updated', message:'FAQ updated — live' })
      }else{
        try{ await api.post('/api/admin/cms/contact/faqs/', payload)}
        catch(err){
          if(err.data?.error?.includes('Create ContactPage first')){
            await api.post('/api/admin/cms/contact/', { hero_title: page.hero_title||'Get in Touch' })
            await api.post('/api/admin/cms/contact/faqs/', payload)
          } else throw err
        }
        flash('FAQ added — live')
        setFeedback({ open:true, type:'success', title:'FAQ added', message:'FAQ added — live' })
      }
      await loadFaqs()
      setFaqForm(null)
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){
        if(faqForm.id){ setFaqs(l=> l.map(x=> x.id===faqForm.id ? { ...faqForm } : x)); flash('FAQ updated (demo)','warning')}
        else { setFaqs(l=> [{ id:Date.now(), ...faqForm }, ...l]); flash('FAQ added (demo)','warning')}
        setFeedback({ open:true, type:'error', title:'Not staff — demo save', message:'Saved locally (demo) — login as staff to persist' })
        setFaqForm(null)
      } else { flash(err.message||'Save failed','error'); setFeedback({ open:true, type:'error', title:'Save failed', message: err.message||'Save failed' }) }
    }finally{ setSaving(false)}
  }
  const deleteFaq = async ()=>{
    if(!confirmFaq) return
    const id = confirmFaq
    setSaving(true)
    try{
      await api.del(`/api/admin/cms/contact/faqs/${id}/`)
      flash('FAQ deleted — live')
      setFeedback({ open:true, type:'success', title:'Deleted', message:'FAQ deleted — live' })
      await loadFaqs()
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){ setFaqs(l=>l.filter(x=>x.id!==id)); flash('Deleted locally (demo) — login as staff to persist','warning'); setFeedback({ open:true, type:'error', title:'Deleted locally', message:'Deleted locally (demo) — login as staff to persist' })}
      else { flash(err.message||'Delete failed','error'); setFeedback({ open:true, type:'error', title:'Delete failed', message: err.message||'Delete failed' }) }
    }finally{ setSaving(false); setConfirmFaq(null)}
  }

  const Field = ({ label, value, onChange, textarea })=>(
    <div className="admin-field"><label>{label}</label>{textarea ? <textarea value={value} onChange={e=>onChange(e.target.value)} style={{borderRadius:0}} /> : <input value={value} onChange={e=>onChange(e.target.value)} style={{borderRadius:0, border:'1.5px solid #e6e8ec'}} />}</div>
  )

  return (
    <>
      <Topbar title="Contact Page" subtitle="Edit every section of /contact — live preview via /api/cms/contact/" onMenu={()=>setOpen(v=>!v)} actions={<motion.button whileHover={{scale:1.03}} whileTap={{scale:0.97}} className="admin-primary-btn" onClick={savePage} disabled={saving||loading} style={{opacity: saving||loading?0.7:1, borderRadius:0, border:'1.5px solid #f99652'}}><span className="material-icons" style={{fontSize:18}}>{saving?'hourglass_empty':'save'}</span> {saving? `Saving ${progress>0?progress+'%…':'…'}`:'Save all'}</motion.button>} />
      <PageMotion className="admin-content">
        {toast && <div className={`admin-alert ${toastTone==='error'?'error': toastTone==='warning'?'warning':'success'}`}>{toast}</div>}
        {loading && <div style={{ fontSize:13, color:'#6b7280', marginBottom:10 }}>Loading live content…</div>}
        {saving && progress>0 && (
          <div style={{ marginBottom:12 }}>
            <div style={{ height:6, background:'#f2f3f5', borderRadius:0, overflow:'hidden', border:'1px solid #ffd7b8' }}><div style={{ width:`${progress}%`, height:'100%', background:'#f99652', transition:'width 0.2s' }} /></div>
            <small style={{fontSize:11, color:'#6b7280'}}>{progress}% uploading…</small>
          </div>
        )}
        <div style={{ display:'flex', gap:8, marginBottom:14, flexWrap:'wrap' }}>
          {tabs.map(t=> <motion.button key={t} whileTap={{scale:0.97}} onClick={()=>setTab(t)} className={tab===t ? 'admin-btn primary' : 'admin-btn'} style={{ borderRadius:0, border: tab===t ? '1.5px solid #f99652' : '1.5px solid #e6e8ec' }}>{t}</motion.button>)}
          <a href="/api/cms/contact/" target="_blank" rel="noreferrer" className="admin-btn" style={{ textDecoration:'none', marginLeft:'auto', borderRadius:0, border:'1.5px solid #e6e8ec' }}>View JSON</a>
          <span style={{ fontSize:11, color:'#9aa1b1', alignSelf:'center' }}>Live Django API at /api/admin/cms/contact/…</span>
        </div>

        {tab==='Hero' && (
          <motion.div className="admin-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.06}} style={{ borderRadius:0, border:'1.5px solid #e6e8ec' }}><div className="admin-card-header"><h2>Hero</h2><p>POST /api/admin/cms/contact/ with hero_image via uploadWithProgress</p></div>
            <form onSubmit={savePage} className="admin-card-body">
              <div className="admin-form-grid">
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Hero title</label><input value={page.hero_title} onChange={e=>setPage({...page, hero_title:e.target.value})} style={{borderRadius:0, border:'1.5px solid #e6e8ec'}} /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Subtitle</label><textarea value={page.hero_subtitle} onChange={e=>setPage({...page, hero_subtitle:e.target.value})} style={{borderRadius:0}} /></div>
                <Field label="Call button text" value={page.call_btn_text} onChange={v=>setPage({...page, call_btn_text:v})} />
                <Field label="Call phone" value={page.call_btn_phone} onChange={v=>setPage({...page, call_btn_phone:v})} />
                <Field label="Consult button text" value={page.consult_btn_text} onChange={v=>setPage({...page, consult_btn_text:v})} />
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Hero image → <code>hero_image</code> — preview below (renders in hero & table)</label><div style={{ height:110, border:'1.5px solid #f99652', borderRadius:0, overflow:'hidden', display:'grid', placeItems:'center', background:'#fcfcfd' }}>{page.hero_image ? <img src={page.hero_image} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : <span style={{fontSize:12,color:'#9aa1b1'}}>No image</span>}</div>
                  <div style={{ display:'flex', gap:8, marginTop:8, alignItems:'center', flexWrap:'wrap' }}>
                    <label className="admin-btn" style={{cursor:'pointer', width:'fit-content', borderRadius:0, border:'1.5px solid #e6e8ec'}}>Upload<input type="file" accept="image/*" style={{display:'none'}} onChange={e=>{ const f=e.target.files?.[0]; if(f){ setHeroFile(f); setPage({...page, hero_image: URL.createObjectURL(f)})}}} /></label>
                    {heroFile && <span style={{ fontSize:11, color:'#0f62fe' }}>{heroFile.name} — preview via URL.createObjectURL → hero_image</span>}
                    {(page.hero_image||heroFile) && <button type="button" className="admin-btn" style={{borderRadius:0, border:'1.5px solid #e6e8ec'}} onClick={()=>{ setHeroFile(null); setPage({...page, hero_image:null})}}>Remove</button>}
                  </div>
                  {heroFile && <small style={{ fontSize:11, color:'#6b7280', marginTop:4, display:'block' }}>Will upload as <code>hero_image</code> via FormData (uploadWithProgress {progress}%)</small>}
                  {saving && progress>0 && heroFile && <div style={{ marginTop:8, height:6, background:'#f2f3f5', borderRadius:0, overflow:'hidden', border:'1px solid #ffd7b8' }}><div style={{ width:`${progress}%`, height:'100%', background:'#f99652', transition:'width 0.2s' }} /></div>}
                </div>
              </div>
              <div className="admin-form-actions"><button className="admin-btn primary" type="submit" disabled={saving} style={{borderRadius:0, border:'1.5px solid #f99652'}}>{saving? `Saving ${progress}%…`:'Save hero'}</button></div>
            </form>
          </motion.div>
        )}

        {tab==='Form' && (
          <motion.div className="admin-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.06}} style={{ borderRadius:0, border:'1.5px solid #e6e8ec' }}><div className="admin-card-header"><h2>Inquiry form</h2></div>
            <form onSubmit={savePage} className="admin-card-body">
              <div className="admin-form-grid">
                <Field label="Eyebrow label" value={page.form_label} onChange={v=>setPage({...page, form_label:v})} />
                <Field label="Title" value={page.form_title} onChange={v=>setPage({...page, form_title:v})} />
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Description</label><textarea value={page.form_description} onChange={e=>setPage({...page, form_description:e.target.value})} style={{borderRadius:0}} /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Program options (one per line)</label><textarea value={page.program_options} onChange={e=>setPage({...page, program_options:e.target.value})} style={{ minHeight:120, borderRadius:0 }} /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Privacy line</label><input value={page.form_privacy} onChange={e=>setPage({...page, form_privacy:e.target.value})} style={{borderRadius:0}} /></div>
              </div>
              <div className="admin-form-actions"><button className="admin-btn primary" type="submit" disabled={saving} style={{borderRadius:0, border:'1.5px solid #f99652'}}>{saving?'Saving…':'Save form'}</button></div>
            </form>
          </motion.div>
        )}

        {tab==='Campus & Cards' && (
          <>
            <motion.div className="admin-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.06}} style={{ marginBottom:14, borderRadius:0, border:'1.5px solid #e6e8ec' }}><div className="admin-card-header"><h2>Campus section</h2></div>
              <form onSubmit={savePage} className="admin-card-body">
                <div className="admin-form-grid">
                  <Field label="Label" value={page.campus_label} onChange={v=>setPage({...page, campus_label:v})} />
                  <Field label="Title" value={page.campus_title} onChange={v=>setPage({...page, campus_title:v})} />
                  <Field label="Subtitle" value={page.campus_subtitle} onChange={v=>setPage({...page, campus_subtitle:v})} />
                  <Field label="Directions text" value={page.campus_directions_text} onChange={v=>setPage({...page, campus_directions_text:v})} />
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Description</label><textarea value={page.campus_description} onChange={e=>setPage({...page, campus_description:e.target.value})} style={{borderRadius:0}} /></div>
                  <Field label="Address line 1" value={page.campus_address_line1} onChange={v=>setPage({...page, campus_address_line1:v})} />
                  <Field label="Address line 2" value={page.campus_address_line2} onChange={v=>setPage({...page, campus_address_line2:v})} />
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Map URL</label><input value={page.campus_map_url} onChange={e=>setPage({...page, campus_map_url:e.target.value})} style={{borderRadius:0}} /></div>
                  <Field label="Desk label" value={page.desk_label} onChange={v=>setPage({...page, desk_label:v})} />
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Desk services (one per line)</label><textarea value={page.desk_services} onChange={e=>setPage({...page, desk_services:e.target.value})} style={{borderRadius:0}} /></div>
                  <Field label="Fleet title" value={page.fleet_title} onChange={v=>setPage({...page, fleet_title:v})} />
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Fleet description</label><textarea value={page.fleet_description} onChange={e=>setPage({...page, fleet_description:e.target.value})} style={{borderRadius:0}} /></div>
                </div>
                <div className="admin-form-actions"><button className="admin-btn primary" type="submit" disabled={saving} style={{borderRadius:0, border:'1.5px solid #f99652'}}>{saving?'Saving…':'Save campus'}</button></div>
              </form>
            </motion.div>

            <motion.div className="admin-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.08}} style={{ marginBottom:14, borderRadius:0, border:'1.5px solid #e6e8ec' }}>
              <div className="admin-card-header"><div><h2>Contact cards ({cards.length})</h2><p>Tabular view • Preview column with Material icon • /api/admin/cms/contact/cards/</p></div><motion.button whileHover={{scale:1.03}} whileTap={{scale:0.97}} className="admin-primary-btn" style={{borderRadius:0, border:'1.5px solid #f99652'}} onClick={addCard}><span className="material-icons" style={{fontSize:18}}>add</span> Add card</motion.button></div>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead><tr><th>Icon</th><th>Title</th><th>Label</th><th>Order</th><th></th></tr></thead>
                  <tbody>
                    {[...cards].sort((a,b)=>a.order-b.order).map((c,idx)=>(
                      <motion.tr key={c.id} initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{delay:0.1+idx*0.02}} whileHover={{ backgroundColor:'#fdfdfd' }}><td><div style={{ width:40, height:40, borderRadius:0, border:'1.5px solid #f99652', display:'grid', placeItems:'center', background:'#fff' }}><span className="material-icons" style={{ color:'#f99652' }}>{c.icon}</span></div></td><td><strong>{c.title}</strong><div style={{fontSize:11,color:'#6b7280'}}>{c.line1} {c.line2}</div></td><td>{c.label}</td><td>{c.order}</td><td><div className="admin-actions-row"><motion.button whileTap={{scale:0.94}} className="admin-btn-sm" style={{borderRadius:0, border:'1.5px solid #e6e8ec'}} onClick={()=>setCardForm(c)}>Edit</motion.button><motion.button whileTap={{scale:0.94}} className="admin-btn-sm danger" style={{borderRadius:0}} onClick={()=>setConfirmCard(c.id)} disabled={saving}>Delete</motion.button></div></td></motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          </>
        )}

        {tab==='Coverage' && (
          <motion.div className="admin-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.06}} style={{ borderRadius:0, border:'1.5px solid #e6e8ec' }}><div className="admin-card-header"><h2>Service coverage</h2></div>
            <form onSubmit={savePage} className="admin-card-body">
              <div className="admin-form-grid">
                <Field label="Service areas title" value={page.service_areas_title} onChange={v=>setPage({...page, service_areas_title:v})} />
                <Field label="Note (+ zones)" value={page.service_areas_note} onChange={v=>setPage({...page, service_areas_note:v})} />
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Description</label><textarea value={page.service_areas_description} onChange={e=>setPage({...page, service_areas_description:e.target.value})} style={{borderRadius:0}} /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Areas (one per line)</label><textarea value={page.service_areas} onChange={e=>setPage({...page, service_areas:e.target.value})} style={{ minHeight:120, borderRadius:0 }} /></div>
              </div>
              <div className="admin-form-actions"><button className="admin-btn primary" type="submit" disabled={saving} style={{borderRadius:0, border:'1.5px solid #f99652'}}>{saving?'Saving…':'Save coverage'}</button></div>
            </form>
          </motion.div>
        )}

        {tab==='FAQs' && (
          <>
            <motion.div className="admin-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.06}} style={{ marginBottom:14, borderRadius:0, border:'1.5px solid #e6e8ec' }}>
              <div className="admin-card-header"><div><h2>FAQ header</h2><p>Heading above FAQ list • POST /api/admin/cms/contact/</p></div><motion.button whileHover={{scale:1.03}} whileTap={{scale:0.97}} className="admin-primary-btn" style={{borderRadius:0, border:'1.5px solid #f99652'}} onClick={addFaq}><span className="material-icons" style={{fontSize:18}}>add</span> Add FAQ</motion.button></div>
              <form onSubmit={savePage} className="admin-card-body">
                <div className="admin-form-grid">
                  <Field label="Label" value={page.faq_label} onChange={v=>setPage({...page, faq_label:v})} />
                  <Field label="Title" value={page.faq_title} onChange={v=>setPage({...page, faq_title:v})} />
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Description</label><textarea value={page.faq_description} onChange={e=>setPage({...page, faq_description:e.target.value})} style={{borderRadius:0}} /></div>
                </div>
                <div className="admin-form-actions"><button className="admin-btn primary" type="submit" disabled={saving} style={{borderRadius:0, border:'1.5px solid #f99652'}}>{saving?'Saving…':'Save header'}</button></div>
              </form>
            </motion.div>
            <motion.div className="admin-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.08}} style={{ borderRadius:0, border:'1.5px solid #e6e8ec' }}>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead><tr><th>Question</th><th>Answer</th><th>Order</th><th></th></tr></thead>
                  <tbody>
                    {[...faqs].sort((a,b)=>a.order-b.order).map((f,idx)=>(
                      <motion.tr key={f.id} initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{delay:0.1+idx*0.02}} whileHover={{ backgroundColor:'#fdfdfd' }}><td style={{ fontWeight:600, maxWidth:260 }}>{f.question}</td><td style={{ maxWidth:380, fontSize:12, color:'#475467', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }} title={f.answer}>{f.answer}</td><td>{f.order}</td><td><div className="admin-actions-row"><motion.button whileTap={{scale:0.94}} className="admin-btn-sm" style={{borderRadius:0, border:'1.5px solid #e6e8ec'}} onClick={()=>setFaqForm(f)}>Edit</motion.button><motion.button whileTap={{scale:0.94}} className="admin-btn-sm danger" style={{borderRadius:0}} onClick={()=>setConfirmFaq(f.id)} disabled={saving}>Delete</motion.button></div></td></motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          </>
        )}

        {tab==='CTA' && (
          <motion.div className="admin-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.06}} style={{ borderRadius:0, border:'1.5px solid #e6e8ec' }}><div className="admin-card-header"><h2>Immediate assistance CTA</h2></div>
            <form onSubmit={savePage} className="admin-card-body">
              <div className="admin-form-grid">
                <Field label="Label" value={page.cta_label} onChange={v=>setPage({...page, cta_label:v})} />
                <Field label="Phone" value={page.cta_phone} onChange={v=>setPage({...page, cta_phone:v})} />
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Title</label><input value={page.cta_title} onChange={e=>setPage({...page, cta_title:e.target.value})} style={{borderRadius:0}} /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Description</label><textarea value={page.cta_description} onChange={e=>setPage({...page, cta_description:e.target.value})} style={{borderRadius:0}} /></div>
                <Field label="Map button text" value={page.cta_map_text} onChange={v=>setPage({...page, cta_map_text:v})} />
              </div>
              <div className="admin-form-actions"><button className="admin-btn primary" type="submit" disabled={saving} style={{borderRadius:0, border:'1.5px solid #f99652'}}>{saving?'Saving…':'Save CTA'}</button></div>
            </form>
          </motion.div>
        )}

        {/* Card Popup Modal — AdminModal pattern */}
        <AdminModal open={!!cardForm} onClose={()=>setCardForm(null)} title={cardForm?.id ? 'Edit Card' : 'New Card'} subtitle="Tabular • Preview column with Material icon • POST/PUT /api/admin/cms/contact/cards/<id>/">
          {cardForm && (
            <form onSubmit={saveCard}>
              <div className="admin-form-grid">
                <div className="admin-field"><label>Icon (Material)</label><input required value={cardForm.icon} onChange={e=>setCardForm({...cardForm, icon:e.target.value})} placeholder="call" style={{borderRadius:0, border:'1.5px solid #f99652'}} /></div>
                <div className="admin-field"><label>Label</label><input value={cardForm.label} onChange={e=>setCardForm({...cardForm, label:e.target.value})} placeholder="HOTLINE" style={{borderRadius:0}} /></div>
                <div className="admin-field"><label>Title</label><input required value={cardForm.title} onChange={e=>setCardForm({...cardForm, title:e.target.value})} style={{borderRadius:0, border:'1.5px solid #e6e8ec'}} /></div>
                <div className="admin-field"><label>Order</label><input type="number" value={cardForm.order} onChange={e=>setCardForm({...cardForm, order:Number(e.target.value)})} style={{borderRadius:0}} /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Description</label><input value={cardForm.description} onChange={e=>setCardForm({...cardForm, description:e.target.value})} style={{borderRadius:0}} /></div>
                <div className="admin-field"><label>Line 1</label><input value={cardForm.line1} onChange={e=>setCardForm({...cardForm, line1:e.target.value})} style={{borderRadius:0}} /></div>
                <div className="admin-field"><label>Line 2</label><input value={cardForm.line2} onChange={e=>setCardForm({...cardForm, line2:e.target.value})} style={{borderRadius:0}} /></div>
                {cardForm.icon && <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Preview</label><div style={{ width:56, height:56, border:'1.5px solid #f99652', borderRadius:0, display:'grid', placeItems:'center', background:'#fff' }}><span className="material-icons" style={{ color:'#f99652', fontSize:28 }}>{cardForm.icon}</span></div></div>}
              </div>
              <div className="admin-form-actions" style={{ marginTop:12 }}>
                <button type="button" className="admin-btn" onClick={()=>setCardForm(null)} disabled={saving} style={{borderRadius:0, border:'1.5px solid #e6e8ec'}}>Cancel</button>
                <button className="admin-btn primary" type="submit" disabled={saving} style={{borderRadius:0, border:'1.5px solid #f99652'}}>{saving?'Saving…':'Save card'}</button>
              </div>
            </form>
          )}
        </AdminModal>

        {/* FAQ Popup Modal — AdminModal pattern */}
        <AdminModal open={!!faqForm} onClose={()=>setFaqForm(null)} title={faqForm?.id ? 'Edit FAQ' : 'New FAQ'} subtitle="Tabular • POST/PUT /api/admin/cms/contact/faqs/<id>/">
          {faqForm && (
            <form onSubmit={saveFaq}>
              <div className="admin-form-grid">
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Question</label><input required value={faqForm.question} onChange={e=>setFaqForm({...faqForm, question:e.target.value})} style={{borderRadius:0, border:'1.5px solid #f99652'}} /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Answer</label><textarea required value={faqForm.answer} onChange={e=>setFaqForm({...faqForm, answer:e.target.value})} style={{borderRadius:0}} /></div>
                <div className="admin-field"><label>Order</label><input type="number" value={faqForm.order} onChange={e=>setFaqForm({...faqForm, order:Number(e.target.value)})} style={{borderRadius:0}} /></div>
              </div>
              <div className="admin-form-actions" style={{ marginTop:12 }}>
                <button type="button" className="admin-btn" onClick={()=>setFaqForm(null)} disabled={saving} style={{borderRadius:0, border:'1.5px solid #e6e8ec'}}>Cancel</button>
                <button className="admin-btn primary" type="submit" disabled={saving} style={{borderRadius:0, border:'1.5px solid #f99652'}}>{saving?'Saving…':'Save FAQ'}</button>
              </div>
            </form>
          )}
        </AdminModal>

        {/* Delete confirms — AdminModal not confirm() */}
        <AdminModal open={!!confirmCard} onClose={()=>setConfirmCard(null)} title="Confirm delete" subtitle="DELETE /api/admin/cms/contact/cards/<id>/ — removes from live frontend">
          <p style={{fontSize:13, color:'#475467'}}>Are you sure you want to delete this card? This cannot be undone.</p>
          <div style={{display:'flex', gap:8, justifyContent:'flex-end', marginTop:12}}>
            <button className="admin-btn" style={{borderRadius:0, border:'1.5px solid #e6e8ec'}} onClick={()=>setConfirmCard(null)} disabled={saving}>Cancel</button>
            <button className="admin-btn primary" style={{borderRadius:0, background:'#b42318', borderColor:'#b42318'}} onClick={deleteCard} disabled={saving}>{saving ? 'Deleting…' : 'Yes, delete'}</button>
          </div>
        </AdminModal>
        <AdminModal open={!!confirmFaq} onClose={()=>setConfirmFaq(null)} title="Confirm delete" subtitle="DELETE /api/admin/cms/contact/faqs/<id>/ — removes from live frontend">
          <p style={{fontSize:13, color:'#475467'}}>Are you sure you want to delete this FAQ? This cannot be undone.</p>
          <div style={{display:'flex', gap:8, justifyContent:'flex-end', marginTop:12}}>
            <button className="admin-btn" style={{borderRadius:0, border:'1.5px solid #e6e8ec'}} onClick={()=>setConfirmFaq(null)} disabled={saving}>Cancel</button>
            <button className="admin-btn primary" style={{borderRadius:0, background:'#b42318', borderColor:'#b42318'}} onClick={deleteFaq} disabled={saving}>{saving ? 'Deleting…' : 'Yes, delete'}</button>
          </div>
        </AdminModal>

        <FeedbackModal open={feedback.open} type={feedback.type} title={feedback.title} message={feedback.message} onClose={()=>setFeedback({...feedback, open:false})} />
      </PageMotion>
    </>
  )
}
