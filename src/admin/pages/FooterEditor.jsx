import { motion, AnimatePresence } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Topbar from '../components/Topbar'
import { PageMotion } from '../components/Motion'
import { safeGet } from '../api/client'

export default function FooterEditor(){
  const { setOpen } = useOutletContext()
  const [page, setPage] = useState({
    logo:null, description:'Drive with confidence. Professional, patient driver education.',
    contact_title:'Contact Us', phone:'1-800-DRIVE-JJ', email:'info@jjdrivingschool.com', address:'7420 Ridge Blvd, Suite 4B\nBrooklyn, NY 11209', hours:'Mon–Sat: 8 AM – 7 PM, Sun: 9 AM – 4 PM',
    quick_links_title:'Quick Links', social_links_title:'Follow Us', bottom_text:'© 2026 J & J Driving School. All rights reserved.', is_active:true,
  })
  const [links, setLinks] = useState([
    { id:1, title:'About', url:'/about', order:0, is_active:true },
    { id:2, title:'Programs', url:'/programs', order:1, is_active:true },
    { id:3, title:'Gallery', url:'/gallery', order:2, is_active:true },
    { id:4, title:'Contact', url:'/contact', order:3, is_active:true },
  ])
  const [socials, setSocials] = useState([
    { id:1, name:'Facebook', url:'https://facebook.com', icon:null, material_icon:'facebook', order:0, is_active:true },
    { id:2, name:'Instagram', url:'https://instagram.com', icon:null, material_icon:'camera_alt', order:1, is_active:true },
    { id:3, name:'YouTube', url:'https://youtube.com', icon:null, material_icon:'play_circle', order:2, is_active:true },
  ])
  const [linkForm, setLinkForm] = useState(null)
  const [socialForm, setSocialForm] = useState(null)
  const [toast, setToast] = useState('')

  useEffect(()=>{
    safeGet('/api/cms/footer/', null).then(d=>{
      if(!d) return
      setPage(p=>({ ...p, description: d.description||p.description, logo: d.logo||p.logo, contact_title: d.contact?.title||p.contact_title, phone: d.contact?.phone||p.phone, email: d.contact?.email||p.email, address: d.contact?.address||p.address, hours: d.contact?.hours||p.hours, quick_links_title: d.quick_links?.title||p.quick_links_title, social_links_title: d.socials?.title||p.social_links_title, bottom_text: d.bottom_text||p.bottom_text }))
      if(d.quick_links?.items) setLinks(d.quick_links.items.map((l,i)=>({ id:l.id||i, title:l.title, url:l.url, order:l.order??i, is_active: l.is_active!==false })))
      if(d.socials?.items) setSocials(d.socials.items.map((s,i)=>({ id:s.id||i, name:s.name, url:s.url, icon:s.icon, material_icon:s.material_icon||'share', order:s.order??i, is_active: s.is_active!==false })))
    })
  },[])

  const flash = (m)=>{ setToast(m); setTimeout(()=>setToast(''),2200)}
  const save = (e)=>{ e?.preventDefault(); flash('Footer saved (demo). Wire to PUT /api/cms/footer/')}

  const saveLink = (e)=>{
    e.preventDefault()
    if(!linkForm.title || !linkForm.url) return flash('Title and URL required')
    if(linkForm.id){ setLinks(l=> l.map(x=> x.id===linkForm.id ? { ...linkForm } : x)); flash('Link updated')}
    else { setLinks(l=> [{ id:Date.now(), ...linkForm }, ...l]); flash('Link added')}
    setLinkForm(null)
  }
  const saveSocial = (e)=>{
    e.preventDefault()
    if(!socialForm.name || !socialForm.url) return flash('Name and URL required')
    if(socialForm.id){ setSocials(l=> l.map(x=> x.id===socialForm.id ? { ...socialForm } : x)); flash('Social updated')}
    else { setSocials(l=> [{ id:Date.now(), ...socialForm }, ...l]); flash('Social added')}
    setSocialForm(null)
  }

  return (
    <>
      <Topbar title="Footer & Socials" subtitle="Manage site-wide footer, quick links and social icons" onMenu={()=>setOpen(v=>!v)} actions={<button className="admin-primary-btn" onClick={save}><span className="material-icons" style={{fontSize:18}}>save</span> Save footer</button>} />
      <PageMotion className="admin-content">
        {toast && <div className="admin-alert success">{toast}</div>}

        <div style={{ display:'grid', gridTemplateColumns:'1.1fr .9fr', gap:16, marginBottom:16 }}>
          <div className="admin-card">
            <div className="admin-card-header"><h2>Brand & bottom bar</h2></div>
            <form onSubmit={save} className="admin-card-body">
              <div style={{ display:'grid', gap:12 }}>
                <div className="admin-field"><label>Logo</label>
                  <div style={{ display:'flex', gap:10, alignItems:'center' }}>
                    <div style={{ width:64, height:40, border:'1px solid #e6e8ec', borderRadius:8, overflow:'hidden', display:'grid', placeItems:'center', background:'#fcfcfd' }}>{page.logo ? <img src={page.logo} alt="" style={{width:'100%',height:'100%',objectFit:'contain'}}/> : <span className="material-icons" style={{color:'#9aa1b1'}}>image</span>}</div>
                    <label className="admin-btn" style={{ cursor:'pointer' }}>Upload<input type="file" accept="image/*" style={{display:'none'}} onChange={e=>{ const f=e.target.files?.[0]; if(f) setPage({...page, logo: URL.createObjectURL(f)})}} /></label>
                    {page.logo && <button type="button" className="admin-btn" onClick={()=>setPage({...page, logo:null})}>Remove</button>}
                  </div>
                </div>
                <div className="admin-field"><label>Description</label><textarea value={page.description} onChange={e=>setPage({...page, description:e.target.value})} /></div>
                <div className="admin-field"><label>Bottom bar text</label><input value={page.bottom_text} onChange={e=>setPage({...page, bottom_text:e.target.value})} placeholder="© 2026 J & J …" /></div>
                <div className="admin-field"><label>Active</label><select value={String(page.is_active)} onChange={e=>setPage({...page, is_active:e.target.value==='true'})}><option value="true">Active</option><option value="false">Hidden</option></select></div>
                <div className="admin-form-actions"><button className="admin-btn primary" type="submit">Save brand</button><a href="/api/cms/footer/" target="_blank" rel="noreferrer" className="admin-btn" style={{ textDecoration:'none' }}>View JSON</a></div>
              </div>
            </form>
          </div>

          <div className="admin-card">
            <div className="admin-card-header"><h2>Contact details</h2><p>Shown in footer columns</p></div>
            <form onSubmit={save} className="admin-card-body">
              <div className="admin-form-grid">
                <div className="admin-field"><label>Contact title</label><input value={page.contact_title} onChange={e=>setPage({...page, contact_title:e.target.value})} /></div>
                <div className="admin-field"><label>Quick links title</label><input value={page.quick_links_title} onChange={e=>setPage({...page, quick_links_title:e.target.value})} /></div>
                <div className="admin-field"><label>Phone</label><input value={page.phone} onChange={e=>setPage({...page, phone:e.target.value})} /></div>
                <div className="admin-field"><label>Email</label><input value={page.email} onChange={e=>setPage({...page, email:e.target.value})} /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Address</label><textarea value={page.address} onChange={e=>setPage({...page, address:e.target.value})} /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Hours</label><input value={page.hours} onChange={e=>setPage({...page, hours:e.target.value})} /></div>
                <div className="admin-field"><label>Socials title</label><input value={page.social_links_title} onChange={e=>setPage({...page, social_links_title:e.target.value})} /></div>
              </div>
              <div className="admin-form-actions"><button className="admin-btn primary" type="submit">Save contact</button></div>
            </form>
          </div>
        </div>

        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
          <div className="admin-card">
            <div className="admin-card-header"><div><h2>Quick links ({links.length})</h2><p>Footer navigation</p></div><button className="admin-primary-btn" onClick={()=>setLinkForm({ title:'', url:'', order: links.length, is_active:true })}><span className="material-icons" style={{fontSize:18}}>add</span> Add link</button></div>
            {linkForm && (
              <form onSubmit={saveLink} className="admin-card-body" style={{ borderBottom:'1px solid #e6e8ec' }}>
                <div className="admin-form-grid">
                  <div className="admin-field"><label>Title</label><input required value={linkForm.title} onChange={e=>setLinkForm({...linkForm, title:e.target.value})} /></div>
                  <div className="admin-field"><label>Order</label><input type="number" value={linkForm.order} onChange={e=>setLinkForm({...linkForm, order:Number(e.target.value)})} /></div>
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>URL</label><input required value={linkForm.url} onChange={e=>setLinkForm({...linkForm, url:e.target.value})} placeholder="/about or https://..." /></div>
                  <div className="admin-field"><label>Active</label><select value={String(linkForm.is_active)} onChange={e=>setLinkForm({...linkForm, is_active:e.target.value==='true'})}><option value="true">Active</option><option value="false">Hidden</option></select></div>
                </div>
                <div className="admin-form-actions"><button type="button" className="admin-btn" onClick={()=>setLinkForm(null)}>Cancel</button><button className="admin-btn primary" type="submit">Save</button></div>
              </form>
            )}
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Title</th><th>URL</th><th>Order</th><th>Status</th><th></th></tr></thead>
                <tbody>
                  {links.sort((a,b)=>a.order-b.order).map(l=>(
                    <tr key={l.id}><td style={{ fontWeight:600 }}>{l.title}</td><td style={{ fontSize:12 }}>{l.url}</td><td>{l.order}</td><td>{l.is_active ? <span className="admin-badge success">Active</span> : <span className="admin-badge neutral">Hidden</span>}</td><td><div className="admin-actions-row"><button className="admin-btn-sm" onClick={()=>setLinkForm(l)}>Edit</button><button className="admin-btn-sm danger" onClick={()=>setLinks(s=> s.filter(x=>x.id!==l.id))}>Delete</button></div></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="admin-card">
            <div className="admin-card-header"><div><h2>Social links ({socials.length})</h2><p>Icons in footer</p></div><button className="admin-primary-btn" onClick={()=>setSocialForm({ name:'', url:'', icon:null, material_icon:'share', order: socials.length, is_active:true })}><span className="material-icons" style={{fontSize:18}}>add</span> Add social</button></div>
            {socialForm && (
              <form onSubmit={saveSocial} className="admin-card-body" style={{ borderBottom:'1px solid #e6e8ec' }}>
                <div className="admin-form-grid">
                  <div className="admin-field"><label>Name</label><input required value={socialForm.name} onChange={e=>setSocialForm({...socialForm, name:e.target.value})} placeholder="Facebook" /></div>
                  <div className="admin-field"><label>Material icon</label><input value={socialForm.material_icon} onChange={e=>setSocialForm({...socialForm, material_icon:e.target.value})} placeholder="facebook" /></div>
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>URL</label><input required value={socialForm.url} onChange={e=>setSocialForm({...socialForm, url:e.target.value})} placeholder="https://..." /></div>
                  <div className="admin-field"><label>Order</label><input type="number" value={socialForm.order} onChange={e=>setSocialForm({...socialForm, order:Number(e.target.value)})} /></div>
                  <div className="admin-field"><label>Active</label><select value={String(socialForm.is_active)} onChange={e=>setSocialForm({...socialForm, is_active:e.target.value==='true'})}><option value="true">Active</option><option value="false">Hidden</option></select></div>
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Icon image (optional)</label>
                    <div style={{ display:'flex', gap:8, alignItems:'center' }}>
                      <div style={{ width:40, height:40, borderRadius:8, border:'1px solid #e6e8ec', display:'grid', placeItems:'center', background:'#fcfcfd', overflow:'hidden' }}>{socialForm.icon ? <img src={socialForm.icon} alt="" style={{width:'100%',height:'100%',objectFit:'contain'}}/> : <span className="material-icons" style={{ color:'#f99652' }}>{socialForm.material_icon}</span>}</div>
                      <label className="admin-btn" style={{ cursor:'pointer' }}>Upload<input type="file" accept="image/*" style={{display:'none'}} onChange={e=>{ const f=e.target.files?.[0]; if(f) setSocialForm({...socialForm, icon: URL.createObjectURL(f)})}} /></label>
                    </div>
                  </div>
                </div>
                <div className="admin-form-actions"><button type="button" className="admin-btn" onClick={()=>setSocialForm(null)}>Cancel</button><button className="admin-btn primary" type="submit">Save</button></div>
              </form>
            )}
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Icon</th><th>Name</th><th>Order</th><th>Status</th><th></th></tr></thead>
                <tbody>
                  {socials.sort((a,b)=>a.order-b.order).map(s=>(
                    <tr key={s.id}><td>{s.icon ? <img src={s.icon} alt="" style={{ width:24, height:24, objectFit:'contain', borderRadius:6, border:'1px solid #e6e8ec' }}/> : <span className="material-icons" style={{ color:'#f99652', fontSize:20 }}>{s.material_icon}</span>}</td><td><strong>{s.name}</strong><div style={{fontSize:11,color:'#6b7280'}}>{s.url}</div></td><td>{s.order}</td><td>{s.is_active ? <span className="admin-badge success">Active</span> : <span className="admin-badge neutral">Hidden</span>}</td><td><div className="admin-actions-row"><button className="admin-btn-sm" onClick={()=>setSocialForm(s)}>Edit</button><button className="admin-btn-sm danger" onClick={()=>setSocials(l=> l.filter(x=>x.id!==s.id))}>Delete</button></div></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </PageMotion>
    </>
  )
}