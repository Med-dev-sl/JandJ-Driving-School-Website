import { motion, AnimatePresence } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Topbar from '../components/Topbar'
import { PageMotion } from '../components/Motion'
import { safeGet } from '../api/client'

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
  const [pillarForm, setPillarForm] = useState(null)
  const [mentorForm, setMentorForm] = useState(null)

  useEffect(()=>{
    safeGet('/api/cms/about/', null).then(d=>{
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
    })
  },[])

  const flash = (m)=>{ setToast(m); setTimeout(()=>setToast(''),2200)}
  const save = (e)=>{ e?.preventDefault(); flash('About page saved (demo). Wire to PUT /api/cms/about/') }

  const addPillar = ()=> setPillarForm({ icon:'shield', title:'', description:'', order: pillars.length })
  const savePillar = (e)=>{
    e.preventDefault()
    if(!pillarForm.title) return flash('Title required')
    if(pillarForm.id){ setPillars(l=> l.map(x=> x.id===pillarForm.id ? { ...pillarForm } : x)); flash('Pillar updated') }
    else { setPillars(l=> [{ id:Date.now(), ...pillarForm }, ...l]); flash('Pillar added') }
    setPillarForm(null)
  }
  const addMentor = ()=> setMentorForm({ name:'', role:'', badge:'', photo:null, order: mentors.length, is_active:true })
  const saveMentor = (e)=>{
    e.preventDefault()
    if(!mentorForm.name) return flash('Name required')
    if(mentorForm.id){ setMentors(l=> l.map(x=> x.id===mentorForm.id ? { ...mentorForm } : x)); flash('Mentor updated') }
    else { setMentors(l=> [{ id:Date.now(), ...mentorForm }, ...l]); flash('Mentor added') }
    setMentorForm(null)
  }

  return (
    <>
      <Topbar title="About Page" subtitle="Manage hero, mission, pillars, mentors & CTA — previews at /about" onMenu={()=>setOpen(v=>!v)} actions={<button className="admin-primary-btn" onClick={save}><span className="material-icons" style={{fontSize:18}}>save</span> Save all</button>} />
      <PageMotion className="admin-content">
        {toast && <div className="admin-alert success">{toast}</div>}

        <div style={{ display:'flex', gap:8, marginBottom:14, flexWrap:'wrap' }}>
          {tabs.map(t=>(
            <button key={t} onClick={()=>setTab(t)} className={tab===t ? 'admin-btn primary' : 'admin-btn'}>{t}</button>
          ))}
          <a href="/api/cms/about/" target="_blank" rel="noreferrer" className="admin-btn" style={{ textDecoration:'none', marginLeft:'auto' }}>View JSON</a>
        </div>

        {tab==='Hero' && (
          <div className="admin-card">
            <div className="admin-card-header"><h2>Hero section</h2><p>Top banner on /about</p></div>
            <form onSubmit={save} className="admin-card-body">
              <div className="admin-form-grid">
                <div className="admin-field"><label>Hero title</label><input value={page.hero_title} onChange={e=>setPage({...page, hero_title:e.target.value})} /></div>
                <div className="admin-field"><label>Active</label><select value={String(page.is_active)} onChange={e=>setPage({...page, is_active:e.target.value==='true'})}><option value="true">Active</option><option value="false">Hidden</option></select></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Hero subtitle</label><textarea value={page.hero_subtitle} onChange={e=>setPage({...page, hero_subtitle:e.target.value})} /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Hero image</label>
                  <div style={{ height:120, border:'1px dashed #d9dce1', borderRadius:10, overflow:'hidden', display:'grid', placeItems:'center', background:'#fcfcfd' }}>
                    {page.hero_image ? <img src={page.hero_image} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : <span style={{ fontSize:12, color:'#9aa1b1' }}>No image</span>}
                  </div>
                  <label className="admin-btn" style={{ cursor:'pointer', width:'fit-content', marginTop:8 }}>Upload image<input type="file" accept="image/*" style={{display:'none'}} onChange={e=>{ const f=e.target.files?.[0]; if(f) setPage({...page, hero_image: URL.createObjectURL(f)})}} /></label>
                </div>
              </div>
              <div className="admin-form-actions"><button className="admin-btn primary" type="submit">Save hero</button></div>
            </form>
          </div>
        )}

        {tab==='Mission' && (
          <div className="admin-card">
            <div className="admin-card-header"><h2>Mission section</h2><p>Watermark, title, description, stats & image</p></div>
            <form onSubmit={save} className="admin-card-body">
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
                  <label className="admin-btn" style={{ cursor:'pointer', width:'fit-content', marginTop:8 }}>Upload<input type="file" accept="image/*" style={{display:'none'}} onChange={e=>{ const f=e.target.files?.[0]; if(f) setPage({...page, mission_image: URL.createObjectURL(f)})}} /></label>
                </div>
              </div>
              <div className="admin-form-actions"><button className="admin-btn primary" type="submit">Save mission</button></div>
            </form>
          </div>
        )}

        {tab==='Pillars' && (
          <>
            <div className="admin-card" style={{ marginBottom:14 }}>
              <div className="admin-card-header"><div><h2>Pillars header</h2><p>Label + title above the 3 pillars</p></div><button className="admin-primary-btn" onClick={addPillar}><span className="material-icons" style={{fontSize:18}}>add</span> Add pillar</button></div>
              <div className="admin-card-body">
                <div className="admin-form-grid">
                  <div className="admin-field"><label>Label</label><input value={page.pillars_label} onChange={e=>setPage({...page, pillars_label:e.target.value})} /></div>
                  <div className="admin-field"><label>Title</label><input value={page.pillars_title} onChange={e=>setPage({...page, pillars_title:e.target.value})} /></div>
                </div>
                <div className="admin-form-actions"><button className="admin-btn primary" onClick={save}>Save header</button></div>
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
                  <div className="admin-form-actions"><button type="button" className="admin-btn" onClick={()=>setPillarForm(null)}>Cancel</button><button className="admin-btn primary" type="submit">Save</button></div>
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
                        <td><div className="admin-actions-row"><button className="admin-btn-sm" onClick={()=>setPillarForm(p)}>Edit</button><button className="admin-btn-sm danger" onClick={()=>setPillars(l=>l.filter(x=>x.id!==p.id))}>Delete</button></div></td>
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
              <div className="admin-card-header"><div><h2>Mentors header</h2><p>Title, description & button text</p></div><button className="admin-primary-btn" onClick={addMentor}><span className="material-icons" style={{fontSize:18}}>person_add</span> Add mentor</button></div>
              <div className="admin-card-body">
                <div className="admin-form-grid">
                  <div className="admin-field"><label>Title</label><input value={page.mentors_title} onChange={e=>setPage({...page, mentors_title:e.target.value})} /></div>
                  <div className="admin-field"><label>Button text</label><input value={page.mentors_button_text} onChange={e=>setPage({...page, mentors_button_text:e.target.value})} /></div>
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Description</label><textarea value={page.mentors_description} onChange={e=>setPage({...page, mentors_description:e.target.value})} /></div>
                </div>
                <div className="admin-form-actions"><button className="admin-btn primary" onClick={save}>Save header</button></div>
              </div>
            </div>

            {mentorForm && (
              <div className="admin-card" style={{ marginBottom:14 }}>
                <div className="admin-card-header"><h2>{mentorForm.id ? 'Edit mentor' : 'New mentor'}</h2><button className="admin-btn" onClick={()=>setMentorForm(null)}>Close</button></div>
                <form onSubmit={saveMentor} className="admin-card-body">
                  <div className="admin-form-grid">
                    <div className="admin-field"><label>Name</label><input required value={mentorForm.name} onChange={e=>setMentorForm({...mentorForm, name:e.target.value})} /></div>
                    <div className="admin-field"><label>Badge</label><input value={mentorForm.badge} onChange={e=>setMentorForm({...mentorForm, badge:e.target.value})} placeholder="Lead Instructor" /></div>
                    <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Role / specialty</label><input value={mentorForm.role} onChange={e=>setMentorForm({...mentorForm, role:e.target.value})} placeholder="15 Years Experience • Defensive Driving" /></div>
                    <div className="admin-field"><label>Order</label><input type="number" value={mentorForm.order} onChange={e=>setMentorForm({...mentorForm, order:Number(e.target.value)})} /></div>
                    <div className="admin-field"><label>Active</label><select value={String(mentorForm.is_active)} onChange={e=>setMentorForm({...mentorForm, is_active:e.target.value==='true'})}><option value="true">Active</option><option value="false">Hidden</option></select></div>
                    <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Photo</label>
                      <div style={{ display:'flex', gap:10, alignItems:'center' }}>
                        <div style={{ width:56, height:56, borderRadius:10, background:'#f2f3f5', border:'1px solid #e6e8ec', overflow:'hidden', display:'grid', placeItems:'center' }}>{mentorForm.photo ? <img src={mentorForm.photo} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : <span className="material-icons" style={{color:'#9aa1b1'}}>person</span>}</div>
                        <label className="admin-btn" style={{cursor:'pointer'}}>Upload<input type="file" accept="image/*" style={{display:'none'}} onChange={e=>{ const f=e.target.files?.[0]; if(f) setMentorForm({...mentorForm, photo: URL.createObjectURL(f)})}} /></label>
                      </div>
                    </div>
                  </div>
                  <div className="admin-form-actions"><button type="button" className="admin-btn" onClick={()=>setMentorForm(null)}>Cancel</button><button className="admin-btn primary" type="submit">Save</button></div>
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
                        <td><div className="admin-actions-row"><button className="admin-btn-sm" onClick={()=>setMentorForm(m)}>Edit</button><button className="admin-btn-sm danger" onClick={()=>setMentors(l=>l.filter(x=>x.id!==m.id))}>Delete</button></div></td>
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
            <form onSubmit={save} className="admin-card-body">
              <div className="admin-form-grid">
                <div className="admin-field"><label>Title</label><input value={page.cta_title} onChange={e=>setPage({...page, cta_title:e.target.value})} /></div>
                <div className="admin-field"><label>Secondary button text</label><input value={page.cta_secondary_text} onChange={e=>setPage({...page, cta_secondary_text:e.target.value})} /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Subtitle</label><textarea value={page.cta_subtitle} onChange={e=>setPage({...page, cta_subtitle:e.target.value})} /></div>
                <div className="admin-field"><label>Primary button text</label><input value={page.cta_primary_text} onChange={e=>setPage({...page, cta_primary_text:e.target.value})} /></div>
              </div>
              <div className="admin-form-actions"><button className="admin-btn primary" type="submit">Save CTA</button></div>
            </form>
          </div>
        )}
      </PageMotion>
    </>
  )
}