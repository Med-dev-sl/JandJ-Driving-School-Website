import { motion, AnimatePresence } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Topbar from '../components/Topbar'
import { Donut, BarSimple } from '../components/Charts'
import { PageMotion } from '../components/Motion'
import { Badge } from '../components/DataTable'
import { safeGet } from '../api/client'

export default function Testimonials() {
  const { setOpen } = useOutletContext()
  const [section, setSection] = useState({ label:'STUDENT SUCCESS', title:'Stories from Our Graduates', description:'Hear from students who passed with confidence.', is_active:true })
  const [items, setItems] = useState([
    { id:1, name:'Fatmata Sesay', program:'Comprehensive Mastery Graduate', quote:'The instructors were patient and built my confidence from zero. I passed first time!', initials:'FS', rating:5, order:0, is_active:true, photo:null },
    { id:2, name:'Alusine Kamara', program:'Foundations Program', quote:'Door-to-door pickup made it so convenient. Best decision!', initials:'AK', rating:5, order:1, is_active:true, photo:null },
  ])
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ name:'', program:'', quote:'', order:0, is_active:true, photo:null })
  const [showForm, setShowForm] = useState(false)
  const [toast, setToast] = useState('')

  useEffect(()=>{
    safeGet('/api/cms/testimonials/', null).then(d=>{
      if(d){ setSection(s=>({ ...s, label:d.label||s.label, title:d.title||s.title, description:d.description||s.description })); if(d.items?.length) setItems(d.items.map((t,i)=>({ id:t.id||i, name:t.name, program:t.program, quote:t.quote, photo:t.photo, initials:t.initials||t.name?.slice(0,2).toUpperCase(), rating:t.rating||5, order:t.order||i, is_active:t.is_active!==false })))}
    })
  },[])

  const flash = (msg)=>{ setToast(msg); setTimeout(()=>setToast(''),2200) }

  const onSaveSection = (e)=>{
    e.preventDefault()
    // TODO: PUT /api/cms/testimonials/section/  or Django admin API
    flash('Testimonials header saved (demo). Wire to PUT /api/cms/testimonials/')
  }

  const openAdd = ()=>{ setEditing(null); setForm({ name:'', program:'', quote:'', order: items.length, is_active:true, photo:null }); setShowForm(true)}
  const openEdit = (it)=>{ setEditing(it); setForm({ name:it.name, program:it.program, quote:it.quote, order:it.order, is_active:it.is_active, photo:it.photo }); setShowForm(true)}
  const onSaveItem = (e)=>{
    e.preventDefault()
    if(!form.name || !form.quote) return flash('Name and quote are required')
    if(editing){
      setItems(list=> list.map(x=> x.id===editing.id ? { ...x, ...form } : x))
      flash('Testimonial updated')
    } else {
      setItems(list=> [{ id: Date.now(), ...form, initials: form.name.split(' ').map(p=>p[0]).join('').slice(0,2).toUpperCase(), rating:5 }, ...list])
      flash('Testimonial added')
    }
    setShowForm(false)
  }
  const toggleActive = (id)=> setItems(l=> l.map(x=> x.id===id ? { ...x, is_active: !x.is_active } : x))
  const removeItem = (id)=> { if(confirm('Delete this testimonial?')) setItems(l=> l.filter(x=>x.id!==id)) }

  return (
    <>
      <Topbar title="Testimonials" subtitle={`${items.length} stories • Manage Student Success section`} onMenu={()=>setOpen(v=>!v)} actions={<button className="admin-primary-btn" onClick={openAdd}><span className="material-icons" style={{fontSize:18}}>add</span> Add Story</button>} />
      <PageMotion className="admin-content">
        {toast && <div className="admin-alert success">{toast}</div>}
        <div className="admin-chart-grid cols-2" style={{marginBottom:14}}>
          <motion.div className="admin-card admin-card--glass" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.06}}>
            <div className="admin-card-header"><h2>Active vs Hidden</h2><p>{items.filter(i=>i.is_active).length} active • {items.filter(i=>!i.is_active).length} hidden</p></div>
            <div className="admin-card-body"><div className="admin-chart-wrap sm"><Donut data={[{name:'Active', value: items.filter(i=>i.is_active).length || 1},{name:'Hidden', value: items.filter(i=>!i.is_active).length || 0}]} /></div></div>
          </motion.div>
          <motion.div className="admin-card admin-card--glass" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.10}}>
            <div className="admin-card-header"><h2>Programs</h2><p>Badge spread</p></div>
            <div className="admin-card-body"><div className="admin-chart-wrap sm"><BarSimple data={Object.entries(items.reduce((a,c)=>{a[c.program||'Other']=(a[c.program||'Other']||0)+1;return a},{})).map(([name,value])=>({name: name.slice(0,14), value}))} color="#7c3aed" /></div></div>
          </motion.div>
        </div>

        <div className="admin-card" style={{ marginBottom:16 }}>
          <div className="admin-card-header"><h2>Section header</h2><p>cms.TestimonialSection • Controls the heading above the cards</p></div>
          <form onSubmit={onSaveSection} className="admin-card-body">
            <div className="admin-form-grid">
              <div className="admin-field"><label>Eyebrow label</label><input value={section.label} onChange={e=>setSection({...section, label:e.target.value})} placeholder="STUDENT SUCCESS" /></div>
              <div className="admin-field"><label>Title</label><input value={section.title} onChange={e=>setSection({...section, title:e.target.value})} placeholder="Stories from Our Graduates" /></div>
              <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Description</label><textarea value={section.description} onChange={e=>setSection({...section, description:e.target.value})} placeholder="Intro text above cards" /></div>
              <div className="admin-field"><label>Visible</label><select value={String(section.is_active)} onChange={e=>setSection({...section, is_active:e.target.value==='true'})}><option value="true">Visible</option><option value="false">Hidden</option></select></div>
            </div>
            <div className="admin-form-actions"><button className="admin-btn primary" type="submit">Save header</button><a href="/api/cms/testimonials/" target="_blank" rel="noreferrer" className="admin-btn" style={{ textDecoration:'none' }}>View JSON</a></div>
          </form>
        </div>

        {showForm && (
          <div className="admin-card" style={{ marginBottom:16 }}>
            <div className="admin-card-header"><h2>{editing ? 'Edit story' : 'New story'}</h2><button className="admin-btn" onClick={()=>setShowForm(false)}>Close</button></div>
            <form onSubmit={onSaveItem} className="admin-card-body">
              <div className="admin-form-grid">
                <div className="admin-field"><label>Student name</label><input required value={form.name} onChange={e=>setForm({...form, name:e.target.value})} placeholder="Fatmata Sesay" /></div>
                <div className="admin-field"><label>Program badge</label><input value={form.program} onChange={e=>setForm({...form, program:e.target.value})} placeholder="Comprehensive Mastery Graduate" /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Quote</label><textarea required value={form.quote} onChange={e=>setForm({...form, quote:e.target.value})} placeholder="Student testimonial…" /></div>
                <div className="admin-field"><label>Order</label><input type="number" value={form.order} onChange={e=>setForm({...form, order: Number(e.target.value)})} /></div>
                <div className="admin-field"><label>Active</label><select value={String(form.is_active)} onChange={e=>setForm({...form, is_active:e.target.value==='true'})}><option value="true">Active</option><option value="false">Hidden</option></select></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Photo</label>
                  <div style={{ display:'flex', gap:10, alignItems:'center' }}>
                    <div style={{ width:56, height:56, borderRadius:'50%', background:'#f2f3f5', border:'1px solid #e6e8ec', display:'grid', placeItems:'center', overflow:'hidden' }}>
                      {form.photo ? <img src={form.photo} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : <span style={{ fontWeight:800 }}>{(form.name||'??').slice(0,1).toUpperCase()}</span>}
                    </div>
                    <label className="admin-btn" style={{ cursor:'pointer' }}>Upload
                      <input type="file" accept="image/*" style={{ display:'none' }} onChange={e=>{
                        const f=e.target.files?.[0]; if(!f) return; const url=URL.createObjectURL(f); setForm({...form, photo:url})
                      }} />
                    </label>
                    {form.photo && <button type="button" className="admin-btn" onClick={()=>setForm({...form, photo:null})}>Remove</button>}
                  </div>
                </div>
              </div>
              <div className="admin-form-actions"><button type="button" className="admin-btn" onClick={()=>setShowForm(false)}>Cancel</button><button className="admin-btn primary" type="submit">{editing ? 'Update' : 'Add'} story</button></div>
            </form>
          </div>
        )}

        <div className="admin-card">
          <div className="admin-card-header"><h2>Stories ({items.length})</h2><p>Drag order field to reorder • is_active controls visibility</p></div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Student</th><th>Quote</th><th>Order</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {items.sort((a,b)=>a.order-b.order).map(it=>(
                  <tr key={it.id}>
                    <td>
                      <div style={{ display:'flex', gap:10, alignItems:'center' }}>
                        <div style={{ width:34, height:34, borderRadius:'50%', background:'#fff2e8', border:'1px solid #ffd7b8', display:'grid', placeItems:'center', fontWeight:800, fontSize:12, overflow:'hidden' }}>
                          {it.photo ? <img src={it.photo} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : it.initials}
                        </div>
                        <div><div style={{ fontWeight:700, fontSize:13 }}>{it.name}</div><div style={{ fontSize:11, color:'#6b7280' }}>{it.program || '—'}</div></div>
                      </div>
                    </td>
                    <td style={{ maxWidth:380 }}><div style={{ fontSize:12, color:'#344054', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }} title={it.quote}>{it.quote}</div></td>
                    <td><input type="number" value={it.order} onChange={e=> setItems(l=> l.map(x=> x.id===it.id ? { ...x, order: Number(e.target.value)} : x))} style={{ width:60, padding:'6px 8px', border:'1px solid #e6e8ec', borderRadius:8 }} /></td>
                    <td><button onClick={()=>toggleActive(it.id)}><Badge tone={it.is_active ? 'success' : 'neutral'}>{it.is_active ? 'Active' : 'Hidden'}</Badge></button></td>
                    <td><div className="admin-actions-row"><button className="admin-btn-sm" onClick={()=>openEdit(it)}>Edit</button><button className="admin-btn-sm danger" onClick={()=>removeItem(it.id)}>Delete</button></div></td>
                  </tr>
                ))}
                {!items.length && <tr><td colSpan={5} style={{ textAlign:'center', padding:24, color:'#6b7280' }}>No stories yet</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </PageMotion>
    </>
  )
}