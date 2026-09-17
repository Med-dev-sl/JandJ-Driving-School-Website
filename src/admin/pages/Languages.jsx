import { motion, AnimatePresence } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Topbar from '../components/Topbar'
import { Donut, BarSimple } from '../components/Charts'
import { PageMotion } from '../components/Motion'
import { safeGet } from '../api/client'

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

  useEffect(()=>{
    safeGet('/api/cms/languages/', null).then(d=>{
      if(d?.languages) setLanguages(d.languages.map((l,i)=>({ code:l.code, name:l.name, native_name:l.native_name, flag:l.flag, is_active: l.is_active!==false, is_default: l.is_default||false, direction:l.direction||'ltr', order:l.order??i })))
    })
    safeGet('/api/cms/translations/?lang=en', null).then(d=>{
      if(d?.translations){
        const flat=[]
        let id=100
        Object.entries(d.translations).forEach(([ns, dict])=>{
          Object.entries(dict).forEach(([k,v])=> flat.push({ id:id++, language: d.lang, namespace: ns, key:k, value:v, is_auto:false }))
        })
        if(flat.length) setTranslations(t=> [...flat, ...t.filter(x=> x.language!=='en')])
      }
    })
  },[])

  const flash=(m)=>{ setToast(m); setTimeout(()=>setToast(''),2200)}
  const filteredTrans = translations.filter(t=>{
    if(filterLang!=='all' && t.language!==filterLang) return false
    if(filterNs!=='all' && t.namespace!==filterNs) return false
    if(q && !(t.key+t.value+t.namespace).toLowerCase().includes(q.toLowerCase())) return false
    return true
  })
  const namespaces=[...new Set(translations.map(t=>t.namespace))]

  const saveLang=(e)=>{
    e.preventDefault()
    if(!langForm.code || !langForm.name) return flash('Code and name required')
    if(langForm._edit){
      setLanguages(l=> l.map(x=> x.code===langForm._edit ? { ...x, ...langForm } : x)); flash('Language updated')
    } else {
      if(languages.find(x=>x.code===langForm.code)) return flash('Code already exists')
      setLanguages(l=> [{ ...langForm }, ...l]); flash('Language added')
    }
    setLangForm(null)
  }
  const saveTrans=(e)=>{
    e.preventDefault()
    if(!transForm.key || !transForm.value) return flash('Key and value required')
    if(transForm.id){
      setTranslations(l=> l.map(x=> x.id===transForm.id ? { ...transForm } : x)); flash('Translation updated')
    } else {
      setTranslations(l=> [{ id:Date.now(), ...transForm }, ...l]); flash('Translation added')
    }
    setTransForm(null)
  }

  return (
    <>
      <Topbar title="Languages" subtitle={`${languages.length} languages • ${translations.length} keys`} onMenu={()=>setOpen(v=>!v)} actions={<button className="admin-primary-btn" onClick={()=>setTransForm({ language:'en', namespace:'common', key:'', value:'', is_auto:false })}><span className="material-icons" style={{fontSize:18}}>add</span> Add translation</button>} />
      <PageMotion className="admin-content">
        {toast && <div className="admin-alert success">{toast}</div>}

        <div className="admin-card" style={{ marginBottom:16 }}>
          <div className="admin-card-header"><div><h2>Languages</h2><p>cms.Language • BCP-47 codes, flags & direction</p></div><button className="admin-primary-btn" onClick={()=>setLangForm({ code:'', name:'', native_name:'', flag:'', is_active:true, is_default:false, direction:'ltr', order: languages.length })}><span className="material-icons" style={{fontSize:18}}>language</span> Add language</button></div>
          {langForm && (
            <form onSubmit={saveLang} className="admin-card-body" style={{ borderBottom:'1px solid #e6e8ec' }}>
              <div className="admin-form-grid">
                <div className="admin-field"><label>Code</label><input required value={langForm.code} onChange={e=>setLangForm({...langForm, code:e.target.value.toLowerCase()})} placeholder="en" disabled={!!langForm._edit} /></div>
                <div className="admin-field"><label>Flag emoji</label><input value={langForm.flag} onChange={e=>setLangForm({...langForm, flag:e.target.value})} placeholder="🇬🇧" /></div>
                <div className="admin-field"><label>Name (English)</label><input required value={langForm.name} onChange={e=>setLangForm({...langForm, name:e.target.value})} /></div>
                <div className="admin-field"><label>Native name</label><input value={langForm.native_name} onChange={e=>setLangForm({...langForm, native_name:e.target.value})} /></div>
                <div className="admin-field"><label>Direction</label><select value={langForm.direction} onChange={e=>setLangForm({...langForm, direction:e.target.value})}><option value="ltr">LTR</option><option value="rtl">RTL</option></select></div>
                <div className="admin-field"><label>Order</label><input type="number" value={langForm.order} onChange={e=>setLangForm({...langForm, order:Number(e.target.value)})} /></div>
                <div className="admin-field"><label>Active</label><select value={String(langForm.is_active)} onChange={e=>setLangForm({...langForm, is_active:e.target.value==='true'})}><option value="true">Active</option><option value="false">Hidden</option></select></div>
                <div className="admin-field"><label>Default</label><select value={String(langForm.is_default)} onChange={e=>setLangForm({...langForm, is_default:e.target.value==='true'})}><option value="true">Default</option><option value="false">Not default</option></select></div>
              </div>
              <div className="admin-form-actions"><button type="button" className="admin-btn" onClick={()=>setLangForm(null)}>Cancel</button><button className="admin-btn primary" type="submit">Save</button></div>
            </form>
          )}
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Flag</th><th>Code</th><th>Name</th><th>Direction</th><th>Default</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {languages.sort((a,b)=>a.order-b.order).map(l=>(
                  <tr key={l.code}><td style={{ fontSize:18 }}>{l.flag}</td><td style={{ fontFamily:'monospace', fontWeight:700 }}>{l.code}</td><td><strong>{l.name}</strong><div style={{fontSize:11,color:'#6b7280'}}>{l.native_name}</div></td><td>{l.direction.toUpperCase()}</td><td>{l.is_default ? <span className="admin-badge success">Default</span> : <span className="admin-badge neutral">—</span>}</td><td>{l.is_active ? <span className="admin-badge success">Active</span> : <span className="admin-badge neutral">Hidden</span>}</td><td><div className="admin-actions-row"><button className="admin-btn-sm" onClick={()=>setLangForm({...l, _edit:l.code})}>Edit</button><button className="admin-btn-sm danger" onClick={()=>setLanguages(s=> s.filter(x=>x.code!==l.code))}>Delete</button></div></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="admin-card">
          <div className="admin-card-header">
            <div><h2>Translations ({filteredTrans.length})</h2><p>cms.Translation • namespace.key → value</p></div>
            <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
              <select className="admin-filter" value={filterLang} onChange={e=>setFilterLang(e.target.value)}><option value="all">All languages</option>{languages.map(l=> <option key={l.code} value={l.code}>{l.code}</option>)}</select>
              <select className="admin-filter" value={filterNs} onChange={e=>setFilterNs(e.target.value)}><option value="all">All namespaces</option>{namespaces.map(ns=> <option key={ns} value={ns}>{ns}</option>)}</select>
              <label className="admin-search" style={{ minWidth:200 }}><span className="material-icons" style={{fontSize:18,color:'#9aa1b1'}}>search</span><input placeholder="Search key/value…" value={q} onChange={e=>setQ(e.target.value)} /></label>
            </div>
          </div>

          {transForm && (
            <form onSubmit={saveTrans} className="admin-card-body" style={{ borderBottom:'1px solid #e6e8ec' }}>
              <div className="admin-form-grid">
                <div className="admin-field"><label>Language</label><select value={transForm.language} onChange={e=>setTransForm({...transForm, language:e.target.value})}>{languages.map(l=> <option key={l.code} value={l.code}>{l.code}</option>)}</select></div>
                <div className="admin-field"><label>Namespace</label><input required value={transForm.namespace} onChange={e=>setTransForm({...transForm, namespace:e.target.value})} placeholder="common" /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Key</label><input required value={transForm.key} onChange={e=>setTransForm({...transForm, key:e.target.value})} placeholder="nav.about" /></div>
                <div className="admin-field" style={{ gridColumn:'1 / -1' }}><label>Value</label><textarea required value={transForm.value} onChange={e=>setTransForm({...transForm, value:e.target.value})} /></div>
                <div className="admin-field"><label>Auto-translated</label><select value={String(transForm.is_auto)} onChange={e=>setTransForm({...transForm, is_auto:e.target.value==='true'})}><option value="true">Yes</option><option value="false">No</option></select></div>
              </div>
              <div className="admin-form-actions"><button type="button" className="admin-btn" onClick={()=>setTransForm(null)}>Cancel</button><button className="admin-btn primary" type="submit">{transForm.id ? 'Update' : 'Add'} translation</button></div>
            </form>
          )}

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Lang</th><th>Namespace.key</th><th>Value</th><th>Auto</th><th></th></tr></thead>
              <tbody>
                {filteredTrans.slice(0,100).map(t=>(
                  <tr key={t.id}><td><span className="admin-badge neutral">{t.language}</span></td><td style={{ fontFamily:'monospace', fontSize:12 }}><strong>{t.namespace}</strong>.{t.key}</td><td style={{ maxWidth:380, fontSize:12, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }} title={t.value}>{t.value}</td><td>{t.is_auto ? <span className="admin-badge warning">Auto</span> : <span className="admin-badge neutral">Manual</span>}</td><td><div className="admin-actions-row"><button className="admin-btn-sm" onClick={()=>setTransForm(t)}>Edit</button><button className="admin-btn-sm danger" onClick={()=>setTranslations(l=> l.filter(x=>x.id!==t.id))}>Delete</button></div></td></tr>
                ))}
                {!filteredTrans.length && <tr><td colSpan={5} style={{ textAlign:'center', padding:20, color:'#6b7280' }}>No translations match filters</td></tr>}
              </tbody>
            </table>
          </div>
          <div style={{ padding:10, fontSize:11, color:'#9aa1b1', textAlign:'right' }}>Showing {Math.min(100, filteredTrans.length)} of {filteredTrans.length} • Use filters to narrow</div>
        </div>
      </PageMotion>
    </>
  )
}