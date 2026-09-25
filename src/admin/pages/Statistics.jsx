import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Topbar from '../components/Topbar'
import { Donut, BarSimple } from '../components/Charts'
import { PageMotion } from '../components/Motion'
import { api, safeGet } from '../api/client'
import AdminModal from '../components/AdminModal'
import FeedbackModal from '../components/FeedbackModal'

export default function StatisticsPage() {
  const { setOpen } = useOutletContext()
  const [form, setForm] = useState({ first_time_pass_rate:98, years_experience:15, confident_drivers:5000, average_rating:5.0 })
  const [draft, setDraft] = useState({ first_time_pass_rate:98, years_experience:15, confident_drivers:5000, average_rating:5.0 })
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [feedback, setFeedback] = useState({ open:false, type:'success', title:'', message:'' })

  const loadStats = async () => {
    try{
      const data = await api.get('/api/admin/cms/statistics/')
      const item = data?.item
      if(item){
        const next = { first_time_pass_rate: Number(item.first_time_pass_rate ?? 98), years_experience: Number(item.years_experience ?? 15), confident_drivers: Number(item.confident_drivers ?? 5000), average_rating: Number(item.average_rating ?? 5.0) }
        setForm(next)
        setDraft(next)
        return true
      }
    }catch(e){
      if(e.status && ![401,403,404].includes(e.status)) console.warn('[Statistics] admin statistics load', e.message)
    }
    const d = await safeGet('/api/cms/statistics/', null)
    if(d){
      const next = { first_time_pass_rate: d.first_time_pass_rate ?? 98, years_experience: d.years_experience ?? 15, confident_drivers: d.confident_drivers ?? 5000, average_rating: d.average_rating ?? 5.0 }
      setForm(next)
      setDraft(next)
    }
    return false
  }

  useEffect(()=>{
    let cancelled=false
    setLoading(true)
    loadStats().finally(()=>{ if(!cancelled) setLoading(false) })
    return()=>{ cancelled=true }
  },[])

  const openEdit = ()=>{
    setDraft({ ...form })
    setShowForm(true)
  }

  const onSave = async (e)=>{
    e.preventDefault()
    setSaving(true)
    try{
      const payload = {
        first_time_pass_rate: Number(draft.first_time_pass_rate),
        years_experience: Number(draft.years_experience),
        confident_drivers: Number(draft.confident_drivers),
        average_rating: Number(draft.average_rating),
      }
      await api.post('/api/admin/cms/statistics/', payload)
      await loadStats()
      setShowForm(false)
      setFeedback({ open:true, type:'success', title:'Statistics saved', message:'Statistics saved — live on frontend' })
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){
        setFeedback({ open:true, type:'error', title:'Not staff', message:'Not staff — login at /login/ to persist (demo fallback). No change saved.' })
      } else {
        setFeedback({ open:true, type:'error', title:'Save failed', message: err.message || 'Save failed' })
      }
    }finally{ setSaving(false) }
  }

  return (
    <>
      <Topbar title="Statistics" subtitle="Edit the numbers shown on the homepage" onMenu={()=>setOpen(v=>!v)} actions={<motion.button whileHover={{scale:1.03}} whileTap={{scale:0.97}} className="admin-primary-btn" onClick={openEdit} style={{borderRadius:0, border:'1.5px solid #f99652'}}><span className="material-icons" style={{fontSize:18}}>edit</span> Edit Statistics</motion.button>} />
      <PageMotion className="admin-content">
        {loading && <div style={{ fontSize:13, color:'#6b7280', marginBottom:10 }}>Loading live content…</div>}
        <div className="admin-chart-grid cols-2" style={{marginBottom:14}}>
          <motion.div className="admin-card admin-card--glass" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.06}}>
            <div className="admin-card-header"><h2>Pass rate gauge</h2><p>{form.first_time_pass_rate}% first-time</p></div>
            <div className="admin-card-body"><div className="admin-chart-wrap sm"><Donut data={[{name:'Pass', value: form.first_time_pass_rate},{name:'Other', value: 100-form.first_time_pass_rate}]} /></div></div>
          </motion.div>
          <motion.div className="admin-card admin-card--glass" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.10}}>
            <div className="admin-card-header"><h2>Impact</h2><p>{form.confident_drivers} drivers • {form.years_experience} yrs • {form.average_rating}★</p></div>
            <div className="admin-card-body"><div className="admin-chart-wrap sm"><BarSimple data={[{name:'Drivers', value: Math.round(form.confident_drivers/100)},{name:'Years', value: form.years_experience*10},{name:'Rating', value: form.average_rating*20}]} color="#0f5132" /></div></div>
          </motion.div>
        </div>

        <motion.div className="admin-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.12}} style={{borderRadius:0, border:'1.5px solid #e6e8ec'}}>
          <div className="admin-card-header">
            <div><h2>Homepage Stats</h2><p>cms.Statistic • Displayed in Statistics section • POST /api/admin/cms/statistics/ via api.post</p></div>
            <motion.button whileTap={{scale:0.96}} className="admin-btn primary" onClick={openEdit} style={{borderRadius:0, border:'1.5px solid #f99652'}}>Edit</motion.button>
          </div>
          <div className="admin-card-body">
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(160px, 1fr))', gap:12 }}>
              <div style={{ border:'1.5px solid #e6e8ec', borderRadius:0, padding:14, background:'#fcfcfd' }}>
                <div style={{ fontSize:11, letterSpacing:'0.08em', color:'#6b7280', fontWeight:700 }}>FIRST-TIME PASS RATE</div>
                <div style={{ fontSize:28, fontWeight:800 }}>{form.first_time_pass_rate}%</div>
              </div>
              <div style={{ border:'1.5px solid #e6e8ec', borderRadius:0, padding:14, background:'#fcfcfd' }}>
                <div style={{ fontSize:11, letterSpacing:'0.08em', color:'#6b7280', fontWeight:700 }}>YEARS EXPERIENCE</div>
                <div style={{ fontSize:28, fontWeight:800 }}>{form.years_experience}</div>
              </div>
              <div style={{ border:'1.5px solid #e6e8ec', borderRadius:0, padding:14, background:'#fcfcfd' }}>
                <div style={{ fontSize:11, letterSpacing:'0.08em', color:'#6b7280', fontWeight:700 }}>CONFIDENT DRIVERS</div>
                <div style={{ fontSize:28, fontWeight:800 }}>{form.confident_drivers >= 1000 ? `${Math.floor(form.confident_drivers/1000)}k+` : form.confident_drivers}</div>
                <div style={{ fontSize:11, color:'#6b7280' }}>{form.confident_drivers.toLocaleString()}</div>
              </div>
              <div style={{ border:'1.5px solid #e6e8ec', borderRadius:0, padding:14, background:'#fcfcfd' }}>
                <div style={{ fontSize:11, letterSpacing:'0.08em', color:'#6b7280', fontWeight:700 }}>AVERAGE RATING</div>
                <div style={{ fontSize:28, fontWeight:800 }}>{form.average_rating}★</div>
              </div>
            </div>
            <div style={{ display:'flex', gap:8, marginTop:12, flexWrap:'wrap' }}>
              <a href="/django-admin/cms/statistic/" className="admin-btn" style={{ textDecoration:'none', borderRadius:0, border:'1.5px solid #e6e8ec' }}>Open Django</a>
              <a href="/api/cms/statistics/" target="_blank" rel="noreferrer" className="admin-btn" style={{ textDecoration:'none', borderRadius:0, border:'1.5px solid #e6e8ec' }}>View JSON</a>
            </div>
          </div>
        </motion.div>

        {/* Add/Edit modal — no inline form remains visible */}
        <AdminModal open={showForm} onClose={()=>setShowForm(false)} title="Edit Statistics" subtitle="cms.Statistic • POST /api/admin/cms/statistics/ via api.post • Straight corners & orange outline">
          <form onSubmit={onSave}>
            <div className="admin-form-grid">
              <div className="admin-field"><label>First-time pass rate (%)</label><input type="number" min="0" max="100" value={draft.first_time_pass_rate} onChange={e=>setDraft({...draft, first_time_pass_rate: Number(e.target.value)})} style={{borderRadius:0, border:'1.5px solid #f99652'}} /></div>
              <div className="admin-field"><label>Years experience</label><input type="number" min="0" value={draft.years_experience} onChange={e=>setDraft({...draft, years_experience: Number(e.target.value)})} style={{borderRadius:0}} /></div>
              <div className="admin-field"><label>Confident drivers</label><input type="number" min="0" value={draft.confident_drivers} onChange={e=>setDraft({...draft, confident_drivers: Number(e.target.value)})} style={{borderRadius:0}} /><span style={{ fontSize:11, color:'#6b7280' }}>Displays as {draft.confident_drivers >= 1000 ? `${Math.floor(draft.confident_drivers/1000)}k+` : draft.confident_drivers}</span></div>
              <div className="admin-field"><label>Average rating</label><input type="number" step="0.1" min="0" max="5" value={draft.average_rating} onChange={e=>setDraft({...draft, average_rating: Number(e.target.value)})} style={{borderRadius:0}} /></div>
            </div>
            <div className="admin-form-actions" style={{ marginTop:12 }}>
              <button type="button" className="admin-btn" onClick={()=>setShowForm(false)} disabled={saving} style={{borderRadius:0, border:'1.5px solid #e6e8ec'}}>Cancel</button>
              <button className="admin-btn primary" type="submit" disabled={saving} style={{borderRadius:0, border:'1.5px solid #f99652'}}>{saving ? 'Saving…' : 'Save changes'}</button>
            </div>
          </form>
        </AdminModal>

        <FeedbackModal open={feedback.open} type={feedback.type} title={feedback.title} message={feedback.message} onClose={()=>setFeedback({...feedback, open:false})} />
      </PageMotion>
    </>
  )
}
