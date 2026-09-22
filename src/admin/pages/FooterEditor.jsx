import { motion, AnimatePresence } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Topbar from '../components/Topbar'
import { PageMotion } from '../components/Motion'
import { api, safeGet } from '../api/client'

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
  const [toastTone, setToastTone] = useState('success')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [logoFile, setLogoFile] = useState(null)
  const [socialIconFile, setSocialIconFile] = useState(null)

  const flash = (m, tone='success')=>{ setToast(m); setToastTone(tone); setTimeout(()=>setToast(''),3000)}

  // ── loaders ──
  const loadFooter = async ()=>{
    try{
      const data = await api.get('/api/admin/cms/footer/')
      const f = data?.footer || data
      if(f && (f.description !== undefined || f.phone !== undefined)){
        setPage(p=>({ ...p, description: f.description ?? p.description, logo: f.logo ?? p.logo, contact_title: f.contact_title ?? p.contact_title, phone: f.phone ?? p.phone, email: f.email ?? p.email, address: f.address ?? p.address, hours: f.hours ?? p.hours, quick_links_title: f.quick_links_title ?? p.quick_links_title, social_links_title: f.social_links_title ?? p.social_links_title, bottom_text: f.bottom_text ?? p.bottom_text, is_active: f.is_active ?? p.is_active }))
        return
      }
    }catch(e){ if(e.status && ![401,403,404].includes(e.status)) console.warn('[Footer] admin load', e.message)}
    const d = await safeGet('/api/cms/footer/', null)
    if(!d) return
    setPage(p=>({ ...p, description: d.description||p.description, logo: d.logo||p.logo, contact_title: d.contact?.title||p.contact_title, phone: d.contact?.phone||p.phone, email: d.contact?.email||p.email, address: d.contact?.address||p.address, hours: d.contact?.hours||p.hours, quick_links_title: d.quick_links?.title||p.quick_links_title, social_links_title: d.socials?.title||p.social_links_title, bottom_text: d.bottom_text||p.bottom_text }))
    if(d.quick_links?.items) setLinks(d.quick_links.items.map((l,i)=>({ id:l.id||i, title:l.title, url:l.url, order:l.order??i, is_active: l.is_active!==false })))
    if(d.socials?.items) setSocials(d.socials.items.map((s,i)=>({ id:s.id||i, name:s.name, url:s.url, icon:s.icon, material_icon:s.material_icon||'share', order:s.order??i, is_active: s.is_active!==false })))
  }
  const loadLinks = async ()=>{
    try{
      const data = await api.get('/api/admin/cms/footer/links/')
      if(Array.isArray(data?.items)) setLinks(data.items.map(l=>({ id:l.id, title:l.title, url:l.url, order:l.order??0, is_active: l.is_active!==false })))
    }catch(e){ if(e.status && ![401,403,404,400].includes(e.status)) console.warn('[Footer] links load', e.message)}
  }
  const loadSocials = async ()=>{
    try{
      const data = await api.get('/api/admin/cms/footer/socials/')
      if(Array.isArray(data?.items)) setSocials(data.items.map(s=>({ id:s.id, name:s.name, url:s.url, icon:s.icon, material_icon:s.material_icon||'share', order:s.order??0, is_active: s.is_active!==false })))
    }catch(e){ if(e.status && ![401,403,404,400].includes(e.status)) console.warn('[Footer] socials load', e.message)}
  }

  useEffect(()=>{
    let cancelled=false
    setLoading(true)
    Promise.all([loadFooter(), loadLinks(), loadSocials()]).finally(()=>{ if(!cancelled) setLoading(false)})
    return()=>{ cancelled=true }
  },[])

  const saveFooter = async (e)=>{
    e?.preventDefault()
    setSaving(true)
    try{
      if(logoFile){
        const fd = new FormData()
        fd.append('description', page.description||'')
        fd.append('contact_title', page.contact_title||'')
        fd.append('phone', page.phone||'')
        fd.append('email', page.email||'')
        fd.append('address', page.address||'')
        fd.append('hours', page.hours||'')
        fd.append('quick_links_title', page.quick_links_title||'')
        fd.append('social_links_title', page.social_links_title||'')
        fd.append('bottom_text', page.bottom_text||'')
        fd.append('is_active', String(page.is_active))
        fd.append('logo', logoFile)
        await api.post('/api/admin/cms/footer/', fd, { isForm:true })
      }else{
        const payload = { description: page.description, contact_title: page.contact_title, phone: page.phone, email: page.email, address: page.address, hours: page.hours, quick_links_title: page.quick_links_title, social_links_title: page.social_links_title, bottom_text: page.bottom_text, is_active: page.is_active }
        await api.post('/api/admin/cms/footer/', payload)
      }
      flash('Footer saved — live on frontend')
      setLogoFile(null)
      await loadFooter()
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      flash(isAuth ? 'Not staff — login at /login/ to persist (demo fallback)' : (err.message||'Save failed'), isAuth ? 'warning':'error')
    }finally{ setSaving(false)}
  }

  const saveLink = async (e)=>{
    e.preventDefault()
    if(!linkForm.title || !linkForm.url) return flash('Title and URL required','error')
    setSaving(true)
    try{
      const payload = { title: linkForm.title, url: linkForm.url, order: Number(linkForm.order)||0, is_active: !!linkForm.is_active }
      if(linkForm.id){
        await api.put(`/api/admin/cms/footer/links/${linkForm.id}/`, payload)
        flash('Link updated — live')
      }else{
        try{ await api.post('/api/admin/cms/footer/links/', payload) }
        catch(err){
          if(err.data?.error?.includes('Create footer first')){
            await api.post('/api/admin/cms/footer/', { description: page.description||'Footer' })
            await api.post('/api/admin/cms/footer/links/', payload)
          } else throw err
        }
        flash('Link added — live')
      }
      await loadLinks()
      setLinkForm(null)
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){
        if(linkForm.id){ setLinks(l=> l.map(x=> x.id===linkForm.id ? { ...linkForm } : x)); flash('Link updated (demo)','warning')}
        else { setLinks(l=> [{ id:Date.now(), ...linkForm }, ...l]); flash('Link added (demo)','warning')}
        setLinkForm(null)
      } else flash(err.message||'Save failed','error')
    }finally{ setSaving(false)}
  }
  const deleteLink = async (id)=>{
    if(!confirm('Delete this link?')) return
    setSaving(true)
    try{
      await api.del(`/api/admin/cms/footer/links/${id}/`)
      flash('Link deleted — live')
      await loadLinks()
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){ setLinks(s=> s.filter(x=>x.id!==id)); flash('Deleted locally (demo) — login as staff to persist','warning')}
      else flash(err.message||'Delete failed','error')
    }finally{ setSaving(false)}
  }

  const saveSocial = async (e)=>{
    e.preventDefault()
    if(!socialForm.name || !socialForm.url) return flash('Name and URL required','error')
    setSaving(true)
    try{
      const hasFile = !!socialIconFile
      if(hasFile){
        const fd = new FormData()
        fd.append('name', socialForm.name||'')
        fd.append('url', socialForm.url||'')
        fd.append('material_icon', socialForm.material_icon||'share')
        fd.append('order', String(Number(socialForm.order)||0))
        fd.append('is_active', String(!!socialForm.is_active))
        fd.append('icon', socialIconFile)
        if(socialForm.id){
          await api.put(`/api/admin/cms/footer/socials/${socialForm.id}/`, fd, { isForm:true })
          flash('Social updated — live')
        }else{
          try{ await api.post('/api/admin/cms/footer/socials/', fd, { isForm:true }) }
          catch(err){
            if(err.data?.error?.includes('Create footer first')){
              await api.post('/api/admin/cms/footer/', { description: page.description||'Footer' })
              await api.post('/api/admin/cms/footer/socials/', fd, { isForm:true })
            } else throw err
          }
          flash('Social added — live')
        }
      }else{
        const payload = { name: socialForm.name, url: socialForm.url, material_icon: socialForm.material_icon||'share', order: Number(socialForm.order)||0, is_active: !!socialForm.is_active }
        if(socialForm.id){
          await api.put(`/api/admin/cms/footer/socials/${socialForm.id}/`, payload)
          flash('Social updated — live')
        }else{
          try{ await api.post('/api/admin/cms/footer/socials/', payload) }
          catch(err){
            if(err.data?.error?.includes('Create footer first')){
              await api.post('/api/admin/cms/footer/', { description: page.description||'Footer' })
              await api.post('/api/admin/cms/footer/socials/', payload)
            } else throw err
          }
          flash('Social added — live')
        }
      }
      await loadSocials()
      setSocialForm(null); setSocialIconFile(null)
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){
        if(socialForm.id){ setSocials(l=> l.map(x=> x.id===socialForm.id ? { ...socialForm } : x)); flash('Social updated (demo)','warning')}
        else { setSocials(l=> [{ id:Date.now(), ...socialForm }, ...l]); flash('Social added (demo)','warning')}
        setSocialForm(null); setSocialIconFile(null)
      } else flash(err.message||'Save failed','error')
    }finally{ setSaving(false)}
  }
  const deleteSocial = async (id)=>{
    if(!confirm('Delete this social?')) return
    setSaving(true)
    try{
      await api.del(`/api/admin/cms/footer/socials/${id}/`)
      flash('Social deleted — live')
      await loadSocials()
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){ setSocials(l=>l.filter(x=>x.id!==id)); flash('Deleted locally (demo) — login as staff to persist','warning')}
      else flash(err.message||'Delete failed','error')
    }finally{ setSaving(false)}
  }

  return (
    <>
      <Topbar title="Footer & Socials" subtitle="Manage site-wide footer, quick links and social icons" onMenu={()=>setOpen(v=>!v)} actions={<button className="admin-primary-btn" onClick={saveFooter} disabled={saving||loading} style={{opacity: saving||loading?0.7:1}}><span className="material-icons" style={{fontSize:18}}>{saving?'hourglass_empty':'save'}</span> {saving?'Saving…':'Save footer'}</button>} />
      <PageMotion className="admin-content">
        {toast && <div className={`admin-alert ${toastTone==='error'?'error': toastTone==='warning'?'warning':'success'}`}>{toast}</div>}
        {loading && <div style={{ fontSize:13, color:'#6b7280', marginBottom:10 }}>Loading live content…</div>}

        <div style={{ display:'grid', gridTemplateColumns:'1.1fr .9fr', gap:16, marginBottom:16 }}>
          <div className="admin-card">
            <div className="admin-card-header"><h2>Brand & bottom bar</h2><p>POST /api/admin/cms/footer/ with logo</p></div>
            <form onSubmit={saveFooter} className="admin-card-body">
              <div style={{ display:'grid', gap:12 }}>
                <div className="admin-field"><label>Logo</label>
                  <div style={{ display:'flex', gap:10, alignItems:'center', flexWrap:'wrap' }}>
                    <div style={{ width:64, height:40, border:'1px solid #e6e8ec', borderRadius:8, overflow:'hidden', display:'grid', placeItems:'center', background:'#fcfcfd' }}>{page.logo ? <img src={page.logo} alt="" style={{width:'100%',height:'100%',objectFit:'contain'}}/> : <span className="material-icons" style={{color:'#9aa1b1'}}>image</span>}</div>
                    <label className="admin-btn" style={{ cursor:'pointer' }}>Upload<input type="file" accept="image/*" style={{display:'none'}} onChange={e=>{ const f=e.target.files?.[0]; if(f){ setLogoFile(f); setPage({...page, logo: URL.createObjectURL(f)})}}} /></label>
                    {logoFile && <span style={{ fontSize:11, color:'#0f62fe' }}>{logoFile.name} → logo</span>}
                    {page.logo && <button type="button" className="admin-btn" onClick={()=>{ setLogoFile(null); setPage({...page, logo:null})}}>Remove</button>}
                  </div>
                  {logoFile && <small style={{ fontSize:11, color:'#6b7280', marginTop:4, display:'block' }}>Will upload as <code>logo</code> via FormData</small>}
                </div>
                <div className="admin-field"><label>Description</label><textarea value={page.description} onChange={e=>setPage({...page, description:e.target.value})} /></div>
                <div className="admin-field"><label>Bottom bar text</label><input value={page.bottom_text} onChange={e=>setPage({...page, bottom_text:e.target.value})} placeholder="© 2026 J & J …" /></div>
                <div className="admin-field"><label>Active</label><select value={String(page.is_active)} onChange={e=>setPage({...page, is_active:e.target.value==='true'})}><option value="true">Active</option><option value="false">Hidden</option></select></div>
                <div className="admin-form-actions"><button className="admin-btn primary" type="submit" disabled={saving}>{saving?'Saving…':'Save brand'}</button><a href="/api/cms/footer/" target="_blank" rel="noreferrer" className="admin-btn" style={{ textDecoration:'none' }}>View JSON</a></div>
              </div>
            </form>
          </div>

          <div className="admin-card">
            <div className="admin-card-header"><h2>Contact details</h2><p>Shown in footer columns</p></div>
            <form onSubmit={saveFooter} className="admin-card-body">
              <div className="admin-form-grid">
                <div className="admin-field"><label>Contact title</label><input value={page.contact_title} onChange={e=>setPage({...page, contact_title:e.target.value})} /></div>
                <div className="admin-field"><label>Quick links title</label><input value={page.quick_links_title} onChange={e=>setPage({...page, quick_links_title:e.target.value})} /></div>
                <div className="admin-field"><label>Phone</label><input value={page.phone} onChange={e=>setPage({...page, phone:e.target.value})} /></div>
                <div className="admin-field"><label>Email</label><input value={page.email} onChange={e=>setPage({...page, email:e.target.value})} /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Address</label><textarea value={page.address} onChange={e=>setPage({...page, address:e.target.value})} /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Hours</label><input value={page.hours} onChange={e=>setPage({...page, hours:e.target.value})} /></div>
                <div className="admin-field"><label>Socials title</label><input value={page.social_links_title} onChange={e=>setPage({...page, social_links_title:e.target.value})} /></div>
              </div>
              <div className="admin-form-actions"><button className="admin-btn primary" type="submit" disabled={saving}>{saving?'Saving…':'Save contact'}</button></div>
            </form>
          </div>
        </div>

        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
          <div className="admin-card">
            <div className="admin-card-header"><div><h2>Quick links ({links.length})</h2><p>Footer navigation • /api/admin/cms/footer/links/</p></div><button className="admin-primary-btn" onClick={()=>setLinkForm({ title:'', url:'', order: links.length, is_active:true })}><span className="material-icons" style={{fontSize:18}}>add</span> Add link</button></div>
            {linkForm && (
              <form onSubmit={saveLink} className="admin-card-body" style={{ borderBottom:'1px solid #e6e8ec' }}>
                <div className="admin-form-grid">
                  <div className="admin-field"><label>Title</label><input required value={linkForm.title} onChange={e=>setLinkForm({...linkForm, title:e.target.value})} /></div>
                  <div className="admin-field"><label>Order</label><input type="number" value={linkForm.order} onChange={e=>setLinkForm({...linkForm, order:Number(e.target.value)})} /></div>
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>URL</label><input required value={linkForm.url} onChange={e=>setLinkForm({...linkForm, url:e.target.value})} placeholder="/about or https://..." /></div>
                  <div className="admin-field"><label>Active</label><select value={String(linkForm.is_active)} onChange={e=>setLinkForm({...linkForm, is_active:e.target.value==='true'})}><option value="true">Active</option><option value="false">Hidden</option></select></div>
                </div>
                <div className="admin-form-actions"><button type="button" className="admin-btn" onClick={()=>setLinkForm(null)} disabled={saving}>Cancel</button><button className="admin-btn primary" type="submit" disabled={saving}>{saving?'Saving…':'Save'}</button></div>
              </form>
            )}
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Title</th><th>URL</th><th>Order</th><th>Status</th><th></th></tr></thead>
                <tbody>
                  {links.sort((a,b)=>a.order-b.order).map(l=>(
                    <tr key={l.id}><td style={{ fontWeight:600 }}>{l.title}</td><td style={{ fontSize:12 }}>{l.url}</td><td>{l.order}</td><td>{l.is_active ? <span className="admin-badge success">Active</span> : <span className="admin-badge neutral">Hidden</span>}</td><td><div className="admin-actions-row"><button className="admin-btn-sm" onClick={()=>setLinkForm(l)}>Edit</button><button className="admin-btn-sm danger" onClick={()=>deleteLink(l.id)} disabled={saving}>Delete</button></div></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="admin-card">
            <div className="admin-card-header"><div><h2>Social links ({socials.length})</h2><p>Icons in footer • /api/admin/cms/footer/socials/ with icon</p></div><button className="admin-primary-btn" onClick={()=>{ setSocialIconFile(null); setSocialForm({ name:'', url:'', icon:null, material_icon:'share', order: socials.length, is_active:true })}}><span className="material-icons" style={{fontSize:18}}>add</span> Add social</button></div>
            {socialForm && (
              <form onSubmit={saveSocial} className="admin-card-body" style={{ borderBottom:'1px solid #e6e8ec' }}>
                <div className="admin-form-grid">
                  <div className="admin-field"><label>Name</label><input required value={socialForm.name} onChange={e=>setSocialForm({...socialForm, name:e.target.value})} placeholder="Facebook" /></div>
                  <div className="admin-field"><label>Material icon</label><input value={socialForm.material_icon} onChange={e=>setSocialForm({...socialForm, material_icon:e.target.value})} placeholder="facebook" /></div>
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>URL</label><input required value={socialForm.url} onChange={e=>setSocialForm({...socialForm, url:e.target.value})} placeholder="https://..." /></div>
                  <div className="admin-field"><label>Order</label><input type="number" value={socialForm.order} onChange={e=>setSocialForm({...socialForm, order:Number(e.target.value)})} /></div>
                  <div className="admin-field"><label>Active</label><select value={String(socialForm.is_active)} onChange={e=>setSocialForm({...socialForm, is_active:e.target.value==='true'})}><option value="true">Active</option><option value="false">Hidden</option></select></div>
                  <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Icon image (optional)</label>
                    <div style={{ display:'flex', gap:8, alignItems:'center', flexWrap:'wrap' }}>
                      <div style={{ width:40, height:40, borderRadius:8, border:'1px solid #e6e8ec', display:'grid', placeItems:'center', background:'#fcfcfd', overflow:'hidden' }}>{socialForm.icon ? <img src={socialForm.icon} alt="" style={{width:'100%',height:'100%',objectFit:'contain'}}/> : <span className="material-icons" style={{ color:'#f99652' }}>{socialForm.material_icon}</span>}</div>
                      <label className="admin-btn" style={{ cursor:'pointer' }}>Upload<input type="file" accept="image/*" style={{display:'none'}} onChange={e=>{ const f=e.target.files?.[0]; if(f){ setSocialIconFile(f); setSocialForm({...socialForm, icon: URL.createObjectURL(f)})}}} /></label>
                      {socialIconFile && <span style={{ fontSize:11, color:'#0f62fe' }}>{socialIconFile.name} → icon</span>}
                    </div>
                    {socialIconFile && <small style={{ fontSize:11, color:'#6b7280', marginTop:4, display:'block' }}>Will upload as <code>icon</code> via FormData</small>}
                  </div>
                </div>
                <div className="admin-form-actions"><button type="button" className="admin-btn" onClick={()=>{ setSocialForm(null); setSocialIconFile(null)}} disabled={saving}>Cancel</button><button className="admin-btn primary" type="submit" disabled={saving}>{saving?'Saving…':'Save'}</button></div>
              </form>
            )}
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Icon</th><th>Name</th><th>Order</th><th>Status</th><th></th></tr></thead>
                <tbody>
                  {socials.sort((a,b)=>a.order-b.order).map(s=>(
                    <tr key={s.id}><td>{s.icon ? <img src={s.icon} alt="" style={{ width:24, height:24, objectFit:'contain', borderRadius:6, border:'1px solid #e6e8ec' }}/> : <span className="material-icons" style={{ color:'#f99652', fontSize:20 }}>{s.material_icon}</span>}</td><td><strong>{s.name}</strong><div style={{fontSize:11,color:'#6b7280'}}>{s.url}</div></td><td>{s.order}</td><td>{s.is_active ? <span className="admin-badge success">Active</span> : <span className="admin-badge neutral">Hidden</span>}</td><td><div className="admin-actions-row"><button className="admin-btn-sm" onClick={()=>{ setSocialIconFile(null); setSocialForm(s)}}>Edit</button><button className="admin-btn-sm danger" onClick={()=>deleteSocial(s.id)} disabled={saving}>Delete</button></div></td></tr>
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
