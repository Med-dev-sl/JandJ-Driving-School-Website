import { motion, AnimatePresence } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Topbar from '../components/Topbar'
import { Donut, BarSimple } from '../components/Charts'
import { PageMotion } from '../components/Motion'
import { api, safeGet, uploadWithProgress } from '../api/client'
import AdminModal from '../components/AdminModal'
import FeedbackModal from '../components/FeedbackModal'

export default function Languages(){
  const { setOpen } = useOutletContext()
  const [languages, setLanguages] = useState([
    { code:'en', name:'English', native_name:'English', flag:'🇬🇧', is_active:true, is_default:true, direction:'ltr', order:0 },
    { code:'fr', name:'French', native_name:'Français', flag:'🇫🇷', is_active:true, is_default:false, direction:'ltr', order:1 },
    { code:'ar', name:'Arabic', native_name:'العربية', flag:'🇸🇦', is_active:false, is_default:false, direction:'rtl', order:2 },
  ])
  const [translations, setTranslations] = useState([
    { id:1, language:'en', namespace:'header', key:'nav.about', value:'About', is_auto:false },
    { id:2, language:'fr', namespace:'header', key:'nav.about', value:'À propos', is_auto:false },
    { id:3, language:'en', namespace:'hero', key:'title', value:'Welcome to J & J Driving School', is_auto:false },
    { id:4, language:'fr', namespace:'hero', key:'title', value:'Bienvenue chez J & J', is_auto:true },
  ])
  const [filterLang, setFilterLang] = useState('all')
  const [filterNs, setFilterNs] = useState('all')
  const [q, setQ] = useState('')
  const [langForm, setLangForm] = useState(null)
  const [transForm, setTransForm] = useState(null)
  const [toast, setToast] = useState('')
  const [toastTone, setToastTone] = useState('success')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [progress, setProgress] = useState(0)
  const [feedback, setFeedback] = useState({ open:false, type:'success', title:'', message:'' })
  const [confirmLang, setConfirmLang] = useState(null)
  const [confirmTrans, setConfirmTrans] = useState(null)

  const flash=(m, tone='success')=>{ setToast(m); setToastTone(tone); setTimeout(()=>setToast(''), 2800)}

  // ── load helpers with admin → public fallback ──
  const loadLanguages = async ()=>{
    try{
      const data = await api.get('/api/admin/cms/languages/')
      if(data?.ok && Array.isArray(data.items)){
        setLanguages(data.items.map((l,i)=>({ code:l.code, name:l.name, native_name:l.native_name, flag:l.flag, is_active: l.is_active!==false, is_default: !!l.is_default, direction:l.direction||'ltr', order:l.order??i })))
        return
      }
      if(Array.isArray(data?.items)){
        setLanguages(data.items.map((l,i)=>({ code:l.code, name:l.name, native_name:l.native_name, flag:l.flag, is_active: l.is_active!==false, is_default: !!l.is_default, direction:l.direction||'ltr', order:l.order??i })))
        return
      }
    }catch(e){
      if(e.status && ![401,403,404].includes(e.status)) console.warn('[Languages] admin languages load', e.message)
    }
    const d = await safeGet('/api/cms/languages/', null)
    if(d?.languages) setLanguages(d.languages.map((l,i)=>({ code:l.code, name:l.name, native_name:l.native_name, flag:l.flag, is_active: l.is_active!==false, is_default: !!l.is_default, direction:l.direction||'ltr', order:l.order??i })))
  }

  const loadTranslations = async ()=>{
    try{
      const data = await api.get('/api/admin/cms/translations/')
      if(data?.ok && Array.isArray(data.items)){
        setTranslations(data.items)
        return
      }
      if(Array.isArray(data?.items)){
        setTranslations(data.items)
        return
      }
    }catch(e){
      if(e.status && ![401,403,404].includes(e.status)) console.warn('[Languages] admin translations load', e.message)
    }
    const d = await safeGet('/api/cms/translations/?lang=en', null)
    if(d?.translations){
      const flat=[]
      let id=100
      Object.entries(d.translations).forEach(([ns, dict])=>{
        Object.entries(dict).forEach(([k,v])=> flat.push({ id:id++, language: d.lang || 'en', namespace: ns, key:k, value:v, is_auto:false }))
      })
      if(flat.length) setTranslations(t=> {
        const nonEn = t.filter(x=> x.language!=='en')
        return [...flat, ...nonEn]
      })
    }
  }

  useEffect(()=>{
    let cancelled=false
    setLoading(true)
    Promise.all([loadLanguages(), loadTranslations()]).finally(()=>{
      if(!cancelled) setLoading(false)
    })
    return ()=>{ cancelled=true }
  },[])

  const filteredTrans = translations.filter(t=>{
    if(filterLang!=='all' && t.language!==filterLang) return false
    if(filterNs!=='all' && t.namespace!==filterNs) return false
    if(q && !(t.key+t.value+t.namespace).toLowerCase().includes(q.toLowerCase())) return false
    return true
  })
  const namespaces=[...new Set(translations.map(t=>t.namespace))]

  const saveLang= async (e)=>{
    e.preventDefault()
    if(!langForm.code || !langForm.name){
      setFeedback({ open:true, type:'error', title:'Validation', message:'Code and name required' })
      return flash('Code and name required','error')
    }
    const isEdit = !!langForm._edit
    if(!isEdit && languages.find(x=>x.code===langForm.code)) {
      setFeedback({ open:true, type:'error', title:'Validation', message:'Code already exists' })
      return flash('Code already exists','error')
    }
    setSaving(true); setProgress(0)
    try{
      const payload = {
        code: langForm.code,
        name: langForm.name,
        native_name: langForm.native_name || '',
        flag: langForm.flag || '',
        is_active: !!langForm.is_active,
        is_default: !!langForm.is_default,
        direction: langForm.direction || 'ltr',
        order: Number(langForm.order) || 0,
      }
      if(isEdit){
        await api.put(`/api/admin/cms/languages/${langForm._edit}/`, payload)
        flash('Language updated — live on frontend')
        setFeedback({ open:true, type:'success', title:'Language updated', message:'Language updated — live on frontend' })
      } else {
        await api.post('/api/admin/cms/languages/', payload)
        flash('Language added — live on frontend')
        setFeedback({ open:true, type:'success', title:'Language added', message:'Language added — live on frontend' })
      }
      await loadLanguages()
      setLangForm(null)
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){
        if(isEdit){
          setLanguages(l=> l.map(x=> x.code===langForm._edit ? { ...x, ...langForm, code: langForm._edit } : x))
        } else {
          setLanguages(l=> [{ ...langForm, code: langForm.code }, ...l])
        }
        flash('Saved locally (demo) — login as staff at /login/ to persist','warning')
        setFeedback({ open:true, type:'error', title:'Not staff — demo save', message:'Saved locally (demo) — login as staff at /login/ to persist' })
        setLangForm(null)
      } else {
        flash(err.message || 'Save failed','error')
        setFeedback({ open:true, type:'error', title:'Save failed', message: err.message || 'Save failed' })
      }
    }finally{ setSaving(false); setProgress(0) }
  }
  const saveTrans= async (e)=>{
    e.preventDefault()
    if(!transForm.key || !transForm.value){
      setFeedback({ open:true, type:'error', title:'Validation', message:'Key and value required' })
      return flash('Key and value required','error')
    }
    setSaving(true); setProgress(0)
    try{
      const payload = {
        language: transForm.language,
        namespace: transForm.namespace || 'common',
        key: transForm.key,
        value: transForm.value,
        is_auto: !!transForm.is_auto,
      }
      if(transForm.id){
        await api.put(`/api/admin/cms/translations/${transForm.id}/`, payload)
        flash('Translation updated — live on frontend')
        setFeedback({ open:true, type:'success', title:'Translation updated', message:'Translation updated — live on frontend' })
      } else {
        await api.post('/api/admin/cms/translations/', payload)
        flash('Translation added — live on frontend')
        setFeedback({ open:true, type:'success', title:'Translation added', message:'Translation added — live on frontend' })
      }
      await loadTranslations()
      setTransForm(null)
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){
        if(transForm.id){
          setTranslations(l=> l.map(x=> x.id===transForm.id ? { ...transForm } : x))
        } else {
          setTranslations(l=> [{ id:Date.now(), ...transForm }, ...l])
        }
        flash('Saved locally (demo) — login as staff to persist','warning')
        setFeedback({ open:true, type:'error', title:'Not staff — demo save', message:'Saved locally (demo) — login as staff at /login/ to persist' })
        setTransForm(null)
      } else {
        flash(err.message || 'Save failed','error')
        setFeedback({ open:true, type:'error', title:'Save failed', message: err.message || 'Save failed' })
      }
    }finally{ setSaving(false); setProgress(0) }
  }

  const deleteLang = async ()=>{
    if(!confirmLang) return
    const code = confirmLang
    setSaving(true)
    try{
      await api.del(`/api/admin/cms/languages/${code}/`)
      flash('Language deleted — live')
      setFeedback({ open:true, type:'success', title:'Deleted', message:'Language deleted — live' })
      await loadLanguages()
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){
        setLanguages(s=> s.filter(x=>x.code!==code))
        flash('Deleted locally (demo) — login as staff to persist','warning')
        setFeedback({ open:true, type:'error', title:'Deleted locally', message:'Deleted locally (demo) — login as staff to persist' })
      } else {
        flash(err.message || 'Delete failed','error')
        setFeedback({ open:true, type:'error', title:'Delete failed', message: err.message || 'Delete failed' })
      }
    }finally{ setSaving(false); setConfirmLang(null) }
  }

  const deleteTrans = async ()=>{
    if(!confirmTrans) return
    const id = confirmTrans
    setSaving(true)
    try{
      await api.del(`/api/admin/cms/translations/${id}/`)
      flash('Translation deleted — live')
      setFeedback({ open:true, type:'success', title:'Deleted', message:'Translation deleted — live' })
      await loadTranslations()
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){
        setTranslations(l=> l.filter(x=>x.id!==id))
        flash('Deleted locally (demo) — login as staff to persist','warning')
        setFeedback({ open:true, type:'error', title:'Deleted locally', message:'Deleted locally (demo) — login as staff to persist' })
      } else {
        flash(err.message || 'Delete failed','error')
        setFeedback({ open:true, type:'error', title:'Delete failed', message: err.message || 'Delete failed' })
      }
    }finally{ setSaving(false); setConfirmTrans(null) }
  }

  return (
    <>
      <Topbar title="Languages" subtitle={`${languages.length} languages • ${translations.length} keys`} onMenu={()=>setOpen(v=>!v)} actions={<motion.button whileHover={{scale:1.03}} whileTap={{scale:0.97}} className="admin-primary-btn" style={{borderRadius:0, border:'1.5px solid #f99652'}} onClick={()=>setTransForm({ language:'en', namespace:'common', key:'', value:'', is_auto:false })}><span className="material-icons" style={{fontSize:18}}>add</span> Add translation</motion.button>} />
      <PageMotion className="admin-content">
        {toast && <div className={`admin-alert ${toastTone==='error'?'error': toastTone==='warning'?'warning':'success'}`}>{toast}</div>}
        {loading && <div style={{ fontSize:13, color:'#6b7280', marginBottom:10 }}>Loading live content…</div>}
        {saving && progress>0 && (
          <div style={{ marginBottom:12 }}>
            <div style={{ height:6, background:'#f2f3f5', borderRadius:0, overflow:'hidden', border:'1px solid #ffd7b8' }}><div style={{ width:`${progress}%`, height:'100%', background:'#f99652', transition:'width 0.2s' }} /></div>
            <small style={{fontSize:11, color:'#6b7280'}}>{progress}% uploading…</small>
          </div>
        )}

        {/* Charts row — keep motion/Charts UI */}
        <div className="admin-chart-grid cols-2" style={{marginBottom:14}}>
          <motion.div className="admin-card admin-card--glass" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.06}} style={{ borderRadius:0, border:'1.5px solid #e6e8ec' }}>
            <div className="admin-card-header"><h2>Languages mix</h2><p>Active vs hidden</p></div>
            <div className="admin-card-body"><div className="admin-chart-wrap sm"><Donut data={[{name:'Active', value: languages.filter(l=>l.is_active).length || 1},{name:'Hidden', value: languages.filter(l=>!l.is_active).length || 0}]} /></div></div>
          </motion.div>
          <motion.div className="admin-card admin-card--glass" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.10}} style={{ borderRadius:0, border:'1.5px solid #e6e8ec' }}>
            <div className="admin-card-header"><h2>Translations by language</h2><p>Keys per language</p></div>
            <div className="admin-card-body"><div className="admin-chart-wrap sm"><BarSimple data={Object.entries(translations.reduce((a,c)=>{a[c.language]=(a[c.language]||0)+1;return a},{})).map(([name,value])=>({name, value}))} color="#7c3aed" /></div></div>
          </motion.div>
        </div>

        <motion.div className="admin-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.12}} style={{ marginBottom:16, borderRadius:0, border:'1.5px solid #e6e8ec' }}>
          <div className="admin-card-header"><div><h2>Languages</h2><p>Tabular • Preview column with flag emoji • cms.Language • POST/PUT/DELETE /api/admin/cms/languages/&lt;code&gt;/</p></div><motion.button whileHover={{scale:1.03}} whileTap={{scale:0.97}} className="admin-primary-btn" style={{borderRadius:0, border:'1.5px solid #f99652'}} onClick={()=>setLangForm({ code:'', name:'', native_name:'', flag:'', is_active:true, is_default:false, direction:'ltr', order: languages.length })}><span className="material-icons" style={{fontSize:18}}>language</span> Add language</motion.button></div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Flag</th><th>Code</th><th>Name</th><th>Direction</th><th>Default</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {[...languages].sort((a,b)=>a.order-b.order).map((l,idx)=>(
                  <motion.tr key={l.code} initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{delay:0.14+idx*0.02}} whileHover={{ backgroundColor:'#fdfdfd' }}><td><div style={{ width:40, height:40, borderRadius:0, border:'1.5px solid #f99652', display:'grid', placeItems:'center', background:'#fff', fontSize:18 }}>{l.flag || '🏳️'}</div></td><td style={{ fontFamily:'monospace', fontWeight:700 }}>{l.code}</td><td><strong>{l.name}</strong><div style={{fontSize:11,color:'#6b7280'}}>{l.native_name}</div></td><td>{l.direction.toUpperCase()}</td><td>{l.is_default ? <span className="admin-badge success">Default</span> : <span className="admin-badge neutral">—</span>}</td><td>{l.is_active ? <span className="admin-badge success">Active</span> : <span className="admin-badge neutral">Hidden</span>}</td><td><div className="admin-actions-row"><motion.button whileTap={{scale:0.94}} className="admin-btn-sm" style={{borderRadius:0, border:'1.5px solid #e6e8ec'}} onClick={()=>setLangForm({...l, _edit:l.code})}>Edit</motion.button><motion.button whileTap={{scale:0.94}} className="admin-btn-sm danger" style={{borderRadius:0}} onClick={()=>setConfirmLang(l.code)} disabled={saving}>Delete</motion.button></div></td></motion.tr>
                ))}
                {!languages.length && !loading && <tr><td colSpan={7} style={{ textAlign:'center', padding:20, color:'#6b7280' }}>No languages yet</td></tr>}
              </tbody>
            </table>
          </div>
        </motion.div>

        <motion.div className="admin-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.14}} style={{ borderRadius:0, border:'1.5px solid #e6e8ec' }}>
          <div className="admin-card-header">
            <div><h2>Translations ({filteredTrans.length})</h2><p>Tabular • cms.Translation • namespace.key → value • POST/PUT/DELETE /api/admin/cms/translations/&lt;id&gt;/</p></div>
            <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
              <select className="admin-filter" style={{borderRadius:0}} value={filterLang} onChange={e=>setFilterLang(e.target.value)}><option value="all">All languages</option>{languages.map(l=> <option key={l.code} value={l.code}>{l.code}</option>)}</select>
              <select className="admin-filter" style={{borderRadius:0}} value={filterNs} onChange={e=>setFilterNs(e.target.value)}><option value="all">All namespaces</option>{namespaces.map(ns=> <option key={ns} value={ns}>{ns}</option>)}</select>
              <label className="admin-search" style={{ minWidth:200, borderRadius:0 }}><span className="material-icons" style={{fontSize:18,color:'#9aa1b1'}}>search</span><input placeholder="Search key/value…" value={q} onChange={e=>setQ(e.target.value)} style={{borderRadius:0}} /></label>
            </div>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Lang</th><th>Namespace.key</th><th>Value</th><th>Auto</th><th></th></tr></thead>
              <tbody>
                {filteredTrans.slice(0,100).map((t,idx)=>(
                  <motion.tr key={t.id} initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{delay:0.16+idx*0.01}} whileHover={{ backgroundColor:'#fdfdfd' }}><td><span className="admin-badge neutral">{t.language}</span></td><td style={{ fontFamily:'monospace', fontSize:12 }}><strong>{t.namespace}</strong>.{t.key}</td><td style={{ maxWidth:380, fontSize:12, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }} title={t.value}>{t.value}</td><td>{t.is_auto ? <span className="admin-badge warning">Auto</span> : <span className="admin-badge neutral">Manual</span>}</td><td><div className="admin-actions-row"><motion.button whileTap={{scale:0.94}} className="admin-btn-sm" style={{borderRadius:0, border:'1.5px solid #e6e8ec'}} onClick={()=>setTransForm(t)}>Edit</motion.button><motion.button whileTap={{scale:0.94}} className="admin-btn-sm danger" style={{borderRadius:0}} onClick={()=>setConfirmTrans(t.id)} disabled={saving}>Delete</motion.button></div></td></motion.tr>
                ))}
                {!filteredTrans.length && <tr><td colSpan={5} style={{ textAlign:'center', padding:20, color:'#6b7280' }}>No translations match filters</td></tr>}
              </tbody>
            </table>
          </div>
          <div style={{ padding:10, fontSize:11, color:'#9aa1b1', textAlign:'right' }}>Showing {Math.min(100, filteredTrans.length)} of {filteredTrans.length} • Use filters to narrow</div>
        </motion.div>

        {/* Language Popup Modal — AdminModal pattern */}
        <AdminModal open={!!langForm} onClose={()=>setLangForm(null)} title={langForm?._edit ? 'Edit Language' : 'New Language'} subtitle="Tabular • Preview column with flag • POST/PUT/DELETE /api/admin/cms/languages/<code>/">
          {langForm && (
            <form onSubmit={saveLang}>
              <div className="admin-form-grid">
                <div className="admin-field"><label>Code</label><input required value={langForm.code} onChange={e=>setLangForm({...langForm, code:e.target.value.toLowerCase()})} placeholder="en" disabled={!!langForm._edit} style={{borderRadius:0, border:'1.5px solid #f99652'}} /></div>
                <div className="admin-field"><label>Flag emoji — preview</label><div style={{ display:'flex', gap:8, alignItems:'center' }}><div style={{ width:40, height:40, borderRadius:0, border:'1.5px solid #f99652', display:'grid', placeItems:'center', background:'#fff', fontSize:18 }}>{langForm.flag || '🏳️'}</div><input value={langForm.flag} onChange={e=>setLangForm({...langForm, flag:e.target.value})} placeholder="🇬🇧" style={{flex:1, borderRadius:0}} /></div></div>
                <div className="admin-field"><label>Name (English)</label><input required value={langForm.name} onChange={e=>setLangForm({...langForm, name:e.target.value})} style={{borderRadius:0}} /></div>
                <div className="admin-field"><label>Native name</label><input value={langForm.native_name} onChange={e=>setLangForm({...langForm, native_name:e.target.value})} style={{borderRadius:0}} /></div>
                <div className="admin-field"><label>Direction</label><select value={langForm.direction} onChange={e=>setLangForm({...langForm, direction:e.target.value})} style={{borderRadius:0}}><option value="ltr">LTR</option><option value="rtl">RTL</option></select></div>
                <div className="admin-field"><label>Order</label><input type="number" value={langForm.order} onChange={e=>setLangForm({...langForm, order:Number(e.target.value)})} style={{borderRadius:0}} /></div>
                <div className="admin-field"><label>Active</label><select value={String(langForm.is_active)} onChange={e=>setLangForm({...langForm, is_active:e.target.value==='true'})} style={{borderRadius:0}}><option value="true">Active</option><option value="false">Hidden</option></select></div>
                <div className="admin-field"><label>Default</label><select value={String(langForm.is_default)} onChange={e=>setLangForm({...langForm, is_default:e.target.value==='true'})} style={{borderRadius:0}}><option value="true">Default</option><option value="false">Not default</option></select></div>
              </div>
              <div className="admin-form-actions" style={{ marginTop:12 }}><button type="button" className="admin-btn" onClick={()=>setLangForm(null)} disabled={saving} style={{borderRadius:0, border:'1.5px solid #e6e8ec'}}>Cancel</button><button className="admin-btn primary" type="submit" disabled={saving} style={{borderRadius:0, border:'1.5px solid #f99652'}}>{saving?'Saving…': (langForm._edit ? 'Update' : 'Save')}</button></div>
            </form>
          )}
        </AdminModal>

        {/* Translation Popup Modal — AdminModal pattern */}
        <AdminModal open={!!transForm} onClose={()=>setTransForm(null)} title={transForm?.id ? 'Edit Translation' : 'New Translation'} subtitle="Tabular • POST/PUT/DELETE /api/admin/cms/translations/<id>/">
          {transForm && (
            <form onSubmit={saveTrans}>
              <div className="admin-form-grid">
                <div className="admin-field"><label>Language</label><select value={transForm.language} onChange={e=>setTransForm({...transForm, language:e.target.value})} style={{borderRadius:0}}>{languages.map(l=> <option key={l.code} value={l.code}>{l.code}</option>)}</select></div>
                <div className="admin-field"><label>Namespace</label><input required value={transForm.namespace} onChange={e=>setTransForm({...transForm, namespace:e.target.value})} placeholder="common" style={{borderRadius:0, border:'1.5px solid #e6e8ec'}} /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Key</label><input required value={transForm.key} onChange={e=>setTransForm({...transForm, key:e.target.value})} placeholder="nav.about" style={{borderRadius:0, border:'1.5px solid #f99652'}} /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Value</label><textarea required value={transForm.value} onChange={e=>setTransForm({...transForm, value:e.target.value})} style={{borderRadius:0}} /></div>
                <div className="admin-field"><label>Auto-translated</label><select value={String(transForm.is_auto)} onChange={e=>setTransForm({...transForm, is_auto:e.target.value==='true'})} style={{borderRadius:0}}><option value="true">Yes</option><option value="false">No</option></select></div>
              </div>
              <div className="admin-form-actions" style={{ marginTop:12 }}><button type="button" className="admin-btn" onClick={()=>setTransForm(null)} disabled={saving} style={{borderRadius:0, border:'1.5px solid #e6e8ec'}}>Cancel</button><button className="admin-btn primary" type="submit" disabled={saving} style={{borderRadius:0, border:'1.5px solid #f99652'}}>{saving ? 'Saving…' : (transForm.id ? 'Update' : 'Add')} translation</button></div>
            </form>
          )}
        </AdminModal>

        {/* Delete confirms — AdminModal not confirm() */}
        <AdminModal open={!!confirmLang} onClose={()=>setConfirmLang(null)} title="Confirm delete" subtitle="DELETE /api/admin/cms/languages/<code>/ — removes from live frontend">
          <p style={{fontSize:13, color:'#475467'}}>Are you sure you want to delete language “{confirmLang}”? This cannot be undone.</p>
          <div style={{display:'flex', gap:8, justifyContent:'flex-end', marginTop:12}}>
            <button className="admin-btn" style={{borderRadius:0, border:'1.5px solid #e6e8ec'}} onClick={()=>setConfirmLang(null)}>Cancel</button>
            <button className="admin-btn primary" style={{borderRadius:0, background:'#b42318', borderColor:'#b42318'}} onClick={deleteLang} disabled={saving}>{saving ? 'Deleting…' : 'Yes, delete'}</button>
          </div>
        </AdminModal>
        <AdminModal open={!!confirmTrans} onClose={()=>setConfirmTrans(null)} title="Confirm delete" subtitle="DELETE /api/admin/cms/translations/<id>/ — removes from live frontend">
          <p style={{fontSize:13, color:'#475467'}}>Are you sure you want to delete this translation? This cannot be undone.</p>
          <div style={{display:'flex', gap:8, justifyContent:'flex-end', marginTop:12}}>
            <button className="admin-btn" style={{borderRadius:0, border:'1.5px solid #e6e8ec'}} onClick={()=>setConfirmTrans(null)}>Cancel</button>
            <button className="admin-btn primary" style={{borderRadius:0, background:'#b42318', borderColor:'#b42318'}} onClick={deleteTrans} disabled={saving}>{saving ? 'Deleting…' : 'Yes, delete'}</button>
          </div>
        </AdminModal>

        <FeedbackModal open={feedback.open} type={feedback.type} title={feedback.title} message={feedback.message} onClose={()=>setFeedback({...feedback, open:false})} />
      </PageMotion>
    </>
  )
}
