import { motion, AnimatePresence } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Topbar from '../components/Topbar'
import { Donut, BarSimple } from '../components/Charts'
import { PageMotion } from '../components/Motion'
import { safeGet } from '../api/client'

const heroTabs = ['Home Banner','Home Mission','Program Hero','Gallery Hero']

export default function Banners() {
  const { setOpen } = useOutletContext()
  const [tab, setTab] = useState('Home Banner')
  const [banner, setBanner] = useState({ title:'Welcome to J & J Driving School', subtitle:'Your trusted partner in safe and professional driving education.', announcement:'Enrollments open — Intensive Bootcamp starts next Monday!', is_active:true, image:null })
  const [mission, setMission] = useState({ label:'OUR MISSION', title:'Redefining Driver Education.', description:'Blending safety science and psychology…', description_2:'Second paragraph about our approach.', image:null, image_alt:'Mission image', feature1_icon:'verified', feature1_title:'Certified Instructors', feature1_description:'State-licensed experts…', feature2_icon:'psychology', feature2_title:'Focus on Psychology', feature2_description:'We address driving anxiety…', is_active:true })
  const [programHero, setProgramHero] = useState({ title:'Our Programs', description:'Flexible courses for every driver…', banner_image:null, why_title:'Why Choose Us', why_description:'Reasons to pick J & J', is_active:true })
  const [reasons, setReasons] = useState([
    { id:1, icon:'speed', title:'Accelerated Learning', description:'Get road-ready in weeks, not months.', icon_color:'#f99652', order:0 },
    { id:2, icon:'verified', title:'Certified Experts', description:'All instructors are state-licensed.', icon_color:'#f99652', order:1 },
  ])
  const [galleryHero, setGalleryHero] = useState({ label:'VISUAL ARCHIVE', title:'Life Behind the Wheel', description:'Photos and videos from our campus.', image:null, is_active:true })
  const [toast, setToast] = useState('')
  const [reasonForm, setReasonForm] = useState(null)

  useEffect(()=>{
    safeGet('/api/cms/banner/', null).then(d=>{ if(d) setBanner(b=>({ ...b, ...d })) })
    safeGet('/api/cms/mission/', null).then(d=>{ if(d) setMission(m=>({ ...m, label:d.label||m.label, title:d.title||m.title, description:d.description||m.description, description_2:d.description_2||m.description_2, image:d.image||m.image, image_alt:d.image_alt||m.image_alt, feature1_icon:d.features?.[0]?.icon||m.feature1_icon, feature1_title:d.features?.[0]?.title||m.feature1_title, feature1_description:d.features?.[0]?.description||m.feature1_description, feature2_icon:d.features?.[1]?.icon||m.feature2_icon, feature2_title:d.features?.[1]?.title||m.feature2_title, feature2_description:d.features?.[1]?.description||m.feature2_description })) })
    safeGet('/api/cms/programs/', null).then(d=>{ if(d?.hero) setProgramHero(p=>({ ...p, title:d.hero.title||p.title, description:d.hero.description||p.description, banner_image:d.hero.banner_image||p.banner_image, why_title:d.hero.why_title||p.why_title, why_description:d.hero.why_description||p.why_description })); if(d?.reasons) setReasons(d.reasons.map((r,i)=>({ id:r.id||i, icon:r.icon, title:r.title, description:r.description, icon_color:r.icon_color||'#f99652', order:r.order??i }))) })
    safeGet('/api/cms/gallery/', null).then(d=>{ if(d?.hero) setGalleryHero(g=>({ ...g, label:d.hero.label||g.label, title:d.hero.title||g.title, description:d.hero.description||g.description, image:d.hero.image||g.image })) })
  },[])

  const flash=(m)=>{ setToast(m); setTimeout(()=>setToast(''),2200)}
  const Field = ({ label, value, onChange, placeholder, textarea }) => (
    <div className="admin-field"><label>{label}</label>{textarea ? <textarea value={value||''} onChange={e=>onChange(e.target.value)} placeholder={placeholder} /> : <input value={value||''} onChange={e=>onChange(e.target.value)} placeholder={placeholder} />}</div>
  )

  const saveCurrent = (e)=>{
    e?.preventDefault()
    flash(`${tab} saved (demo). Wire to Django REST: PUT /api/cms/${tab.toLowerCase().replace(' ','-')}/`)
  }

  const saveReason=(e)=>{
    e.preventDefault()
    if(!reasonForm.title) return flash('Title required')
    if(reasonForm.id){ setReasons(l=> l.map(x=> x.id===reasonForm.id ? { ...reasonForm } : x)); flash('Reason updated')}
    else { setReasons(l=> [{ id:Date.now(), ...reasonForm }, ...l]); flash('Reason added')}
    setReasonForm(null)
  }

  return (
    <>
      <Topbar title="Banners & Heroes" subtitle="All hero sections across the site — fully editable in React" onMenu={()=>setOpen(v=>!v)} actions={<button className="admin-primary-btn" onClick={saveCurrent}><span className="material-icons" style={{fontSize:18}}>save</span> Save {tab}</button>} />
      <PageMotion className="admin-content">
        {toast && <div className="admin-alert success">{toast}</div>}
        <div style={{ display:'flex', gap:8, marginBottom:14, flexWrap:'wrap' }}>
          {heroTabs.map(t=> <button key={t} onClick={()=>setTab(t)} className={tab===t ? 'admin-btn primary' : 'admin-btn'}>{t}</button>)}
          <span style={{ marginLeft:'auto', fontSize:11, color:'#9aa1b1', alignSelf:'center' }}>React-managed • Django API fallback at /api/cms/…</span>
        </div>

        {tab==='Home Banner' && (
          <div className="admin-card">
            <div className="admin-card-header"><h2>Home Banner</h2><p>cms.HomeBanner • Shown on “/” hero + announcement bar</p></div>
            <form onSubmit={saveCurrent} className="admin-card-body">
              <div style={{ display:'grid', gap:12 }}>
                <div className="admin-form-grid">
                  <Field label="Title" value={banner.title} onChange={v=>setBanner({...banner, title:v})} placeholder="Welcome title" />
                  <div className="admin-field"><label>Active</label><select value={String(banner.is_active)} onChange={e=>setBanner({...banner, is_active:e.target.value==='true'})}><option value="true">Active</option><option value="false">Hidden</option></select></div>
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Subtitle</label><textarea value={banner.subtitle} onChange={e=>setBanner({...banner, subtitle:e.target.value})} placeholder="Subtitle" /></div>
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Announcement (top bar)</label><textarea value={banner.announcement} onChange={e=>setBanner({...banner, announcement:e.target.value})} placeholder="Announcement text" /></div>
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Banner image</label>
                    <div style={{ height:140, border:'1px dashed #d9dce1', borderRadius:10, display:'grid', placeItems:'center', background:'#fcfcfd', overflow:'hidden' }}>
                      {banner.image ? <img src={banner.image} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : <span style={{ fontSize:12, color:'#9aa1b1' }}>No image</span>}
                    </div>
                    <div style={{ display:'flex', gap:8, marginTop:8 }}>
                      <label className="admin-btn" style={{ cursor:'pointer' }}>Upload<input type="file" accept="image/*" style={{display:'none'}} onChange={e=>{ const f=e.target.files?.[0]; if(f) setBanner({...banner, image: URL.createObjectURL(f)})}} /></label>
                      {banner.image && <button type="button" className="admin-btn" onClick={()=>setBanner({...banner, image:null})}>Remove</button>}
                    </div>
                  </div>
                </div>
                <div className="admin-form-actions"><button className="admin-btn primary" type="submit">Save Home Banner</button><a href="/api/cms/banner/" target="_blank" rel="noreferrer" className="admin-btn" style={{ textDecoration:'none' }}>View JSON</a></div>
              </div>
            </form>
          </div>
        )}

        {tab==='Home Mission' && (
          <div className="admin-card">
            <div className="admin-card-header"><h2>Home Mission</h2><p>cms.HomeMission • “Our Mission” section on “/” (below stats)</p></div>
            <form onSubmit={saveCurrent} className="admin-card-body">
              <div className="admin-form-grid">
                <Field label="Eyebrow label" value={mission.label} onChange={v=>setMission({...mission, label:v})} />
                <div className="admin-field"><label>Active</label><select value={String(mission.is_active)} onChange={e=>setMission({...mission, is_active:e.target.value==='true'})}><option value="true">Active</option><option value="false">Hidden</option></select></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Title</label><input value={mission.title} onChange={e=>setMission({...mission, title:e.target.value})} /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Description paragraph 1</label><textarea value={mission.description} onChange={e=>setMission({...mission, description:e.target.value})} /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Description paragraph 2</label><textarea value={mission.description_2} onChange={e=>setMission({...mission, description_2:e.target.value})} /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Image</label>
                  <div style={{ height:130, border:'1px solid #e6e8ec', borderRadius:10, overflow:'hidden', display:'grid', placeItems:'center', background:'#f2f3f5' }}>{mission.image ? <img src={mission.image} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : <span className="material-icons" style={{color:'#9aa1b1'}}>image</span>}</div>
                  <label className="admin-btn" style={{cursor:'pointer', width:'fit-content', marginTop:8}}>Upload<input type="file" accept="image/*" style={{display:'none'}} onChange={e=>{ const f=e.target.files?.[0]; if(f) setMission({...mission, image: URL.createObjectURL(f)})}} /></label>
                </div>
                <Field label="Image alt" value={mission.image_alt} onChange={v=>setMission({...mission, image_alt:v})} />
                <div style={{ gridColumn:'1 / -1', height:1, background:'#e6e8ec', margin:'4px 0' }} />
                <Field label="Feature 1 icon" value={mission.feature1_icon} onChange={v=>setMission({...mission, feature1_icon:v})} />
                <Field label="Feature 1 title" value={mission.feature1_title} onChange={v=>setMission({...mission, feature1_title:v})} />
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Feature 1 description</label><textarea value={mission.feature1_description} onChange={e=>setMission({...mission, feature1_description:e.target.value})} /></div>
                <Field label="Feature 2 icon" value={mission.feature2_icon} onChange={v=>setMission({...mission, feature2_icon:v})} />
                <Field label="Feature 2 title" value={mission.feature2_title} onChange={v=>setMission({...mission, feature2_title:v})} />
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Feature 2 description</label><textarea value={mission.feature2_description} onChange={e=>setMission({...mission, feature2_description:e.target.value})} /></div>
              </div>
              <div className="admin-form-actions"><button className="admin-btn primary" type="submit">Save Home Mission</button><a href="/api/cms/mission/" target="_blank" rel="noreferrer" className="admin-btn" style={{ textDecoration:'none' }}>View JSON</a></div>
            </form>
          </div>
        )}

        {tab==='Program Hero' && (
          <>
            <div className="admin-card" style={{ marginBottom:14 }}>
              <div className="admin-card-header"><h2>Program Hero header</h2><p>cms.ProgramHero • Header on “/programs” + Why Choose Us intro</p></div>
              <form onSubmit={saveCurrent} className="admin-card-body">
                <div className="admin-form-grid">
                  <Field label="Title" value={programHero.title} onChange={v=>setProgramHero({...programHero, title:v})} />
                  <div className="admin-field"><label>Active</label><select value={String(programHero.is_active)} onChange={e=>setProgramHero({...programHero, is_active:e.target.value==='true'})}><option value="true">Active</option><option value="false">Hidden</option></select></div>
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Description</label><textarea value={programHero.description} onChange={e=>setProgramHero({...programHero, description:e.target.value})} /></div>
                  <Field label="Why title" value={programHero.why_title} onChange={v=>setProgramHero({...programHero, why_title:v})} />
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Why description</label><textarea value={programHero.why_description} onChange={e=>setProgramHero({...programHero, why_description:e.target.value})} /></div>
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Banner image</label>
                    <div style={{ height:120, border:'1px dashed #d9dce1', borderRadius:10, overflow:'hidden', display:'grid', placeItems:'center', background:'#fcfcfd' }}>{programHero.banner_image ? <img src={programHero.banner_image} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : <span style={{fontSize:12,color:'#9aa1b1'}}>No banner image</span>}</div>
                    <label className="admin-btn" style={{cursor:'pointer', width:'fit-content', marginTop:8}}>Upload<input type="file" accept="image/*" style={{display:'none'}} onChange={e=>{ const f=e.target.files?.[0]; if(f) setProgramHero({...programHero, banner_image: URL.createObjectURL(f)})}} /></label>
                  </div>
                </div>
                <div className="admin-form-actions"><button className="admin-btn primary" type="submit">Save header</button></div>
              </form>
            </div>

            <div className="admin-card">
              <div className="admin-card-header"><div><h2>Why Choose Us — Reasons ({reasons.length})</h2><p>cms.WhyChooseReason • Icons + title + description</p></div><button className="admin-primary-btn" onClick={()=>setReasonForm({ icon:'star', title:'', description:'', icon_color:'#f99652', order: reasons.length })}><span className="material-icons" style={{fontSize:18}}>add</span> Add reason</button></div>
              {reasonForm && (
                <form onSubmit={saveReason} className="admin-card-body" style={{ borderBottom:'1px solid #e6e8ec' }}>
                  <div className="admin-form-grid">
                    <div className="admin-field"><label>Icon (Material)</label><input required value={reasonForm.icon} onChange={e=>setReasonForm({...reasonForm, icon:e.target.value})} placeholder="verified" /></div>
                    <div className="admin-field"><label>Icon color</label><input type="color" value={reasonForm.icon_color} onChange={e=>setReasonForm({...reasonForm, icon_color:e.target.value})} style={{ height:42, padding:4 }} /></div>
                    <div className="admin-field"><label>Title</label><input required value={reasonForm.title} onChange={e=>setReasonForm({...reasonForm, title:e.target.value})} /></div>
                    <div className="admin-field"><label>Order</label><input type="number" value={reasonForm.order} onChange={e=>setReasonForm({...reasonForm, order:Number(e.target.value)})} /></div>
                    <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Description</label><textarea required value={reasonForm.description} onChange={e=>setReasonForm({...reasonForm, description:e.target.value})} /></div>
                  </div>
                  <div className="admin-form-actions"><button type="button" className="admin-btn" onClick={()=>setReasonForm(null)}>Cancel</button><button className="admin-btn primary" type="submit">Save reason</button></div>
                </form>
              )}
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead><tr><th>Icon</th><th>Title</th><th>Description</th><th>Order</th><th></th></tr></thead>
                  <tbody>
                    {reasons.sort((a,b)=>a.order-b.order).map(r=>(
                      <tr key={r.id}><td><span className="material-icons" style={{ color: r.icon_color }}>{r.icon}</span></td><td style={{ fontWeight:700 }}>{r.title}</td><td style={{ maxWidth:380, fontSize:12, color:'#475467' }}>{r.description}</td><td>{r.order}</td><td><div className="admin-actions-row"><button className="admin-btn-sm" onClick={()=>setReasonForm(r)}>Edit</button><button className="admin-btn-sm danger" onClick={()=>setReasons(l=>l.filter(x=>x.id!==r.id))}>Delete</button></div></td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {tab==='Gallery Hero' && (
          <div className="admin-card">
            <div className="admin-card-header"><h2>Gallery Hero</h2><p>cms.GalleryHero • Header on “/gallery”</p></div>
            <form onSubmit={saveCurrent} className="admin-card-body">
              <div className="admin-form-grid">
                <Field label="Eyebrow label" value={galleryHero.label} onChange={v=>setGalleryHero({...galleryHero, label:v})} />
                <div className="admin-field"><label>Active</label><select value={String(galleryHero.is_active)} onChange={e=>setGalleryHero({...galleryHero, is_active:e.target.value==='true'})}><option value="true">Active</option><option value="false">Hidden</option></select></div>
                <Field label="Title" value={galleryHero.title} onChange={v=>setGalleryHero({...galleryHero, title:v})} />
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Description</label><textarea value={galleryHero.description} onChange={e=>setGalleryHero({...galleryHero, description:e.target.value})} /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Hero image</label>
                  <div style={{ height:130, border:'1px dashed #d9dce1', borderRadius:10, overflow:'hidden', display:'grid', placeItems:'center', background:'#fcfcfd' }}>{galleryHero.image ? <img src={galleryHero.image} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : <span style={{fontSize:12,color:'#9aa1b1'}}>No image</span>}</div>
                  <label className="admin-btn" style={{cursor:'pointer', width:'fit-content', marginTop:8}}>Upload<input type="file" accept="image/*" style={{display:'none'}} onChange={e=>{ const f=e.target.files?.[0]; if(f) setGalleryHero({...galleryHero, image: URL.createObjectURL(f)})}} /></label>
                </div>
              </div>
              <div className="admin-form-actions"><button className="admin-btn primary" type="submit">Save Gallery Hero</button><a href="/api/cms/gallery/" target="_blank" rel="noreferrer" className="admin-btn" style={{ textDecoration:'none' }}>View JSON</a></div>
            </form>
          </div>
        )}
      </PageMotion>
    </>
  )
}