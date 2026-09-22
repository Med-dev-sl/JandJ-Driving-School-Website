import { motion, AnimatePresence } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Topbar from '../components/Topbar'
import { Donut, BarSimple } from '../components/Charts'
import { PageMotion } from '../components/Motion'
import { api, safeGet } from '../api/client'

export default function StatisticsPage() {
  const { setOpen } = useOutletContext()
  const [form, setForm] = useState({ first_time_pass_rate:98, years_experience:15, confident_drivers:5000, average_rating:5.0 })
  const [toast, setToast] = useState('')
  const [toastTone, setToastTone] = useState('success')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  const flash = (msg, tone='success')=>{ setToast(msg); setToastTone(tone); setTimeout(()=>setToast(''), 3000) }

  const loadStats = async () => {
    try{
      const data = await api.get('/api/admin/cms/statistics/')
      const item = data?.item
      if(item){
        setForm({ first_time_pass_rate: Number(item.first_time_pass_rate ?? 98), years_experience: Number(item.years_experience ?? 15), confident_drivers: Number(item.confident_drivers ?? 5000), average_rating: Number(item.average_rating ?? 5.0) })
        return true
      }
    }catch(e){
      if(e.status && ![401,403,404].includes(e.status)) console.warn('[Statistics] admin statistics load', e.message)
    }
    // fallback to public
    const d = await safeGet('/api/cms/statistics/', null)
    if(d) setForm({ first_time_pass_rate: d.first_time_pass_rate ?? 98, years_experience: d.years_experience ?? 15, confident_drivers: d.confident_drivers ?? 5000, average_rating: d.average_rating ?? 5.0 })
    return false
  }

  useEffect(()=>{
    let cancelled=false
    setLoading(true)
    loadStats().finally(()=>{ if(!cancelled) setLoading(false) })
    return()=>{ cancelled=true }
  },[])

  const onSave = async (e)=>{
    e.preventDefault()
    setSaving(true)
    try{
      const payload = {
        first_time_pass_rate: Number(form.first_time_pass_rate),
        years_experience: Number(form.years_experience),
        confident_drivers: Number(form.confident_drivers),
        average_rating: Number(form.average_rating),
      }
      await api.post('/api/admin/cms/statistics/', payload)
      flash('Statistics saved — live on frontend')
      await loadStats()
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth){
        flash('Saved locally (demo) — login as staff at /login/ to persist to production','warning')
      } else {
        flash(err.message || 'Save failed','error')
      }
    }finally{ setSaving(false) }
  }

  return (
    <>
      <Topbar title="Statistics" subtitle="Edit the numbers shown on the homepage" onMenu={()=>setOpen(v=>!v)} />
      <PageMotion className="admin-content">
        {toast && <div className={`admin-alert ${toastTone==='error'?'error': toastTone==='warning'?'warning':'success'}`} style={{ marginBottom:14 }}>{toast}</div>}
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
        <div className="admin-card">
          <div className="admin-card-header"><h2>Homepage Stats</h2><p>cms.Statistic • Displayed in Statistics section • POST /api/admin/cms/statistics/</p></div>
          <form onSubmit={onSave} className="admin-card-body">
            <div className="admin-form-grid">
              <div className="admin-field"><label>First-time pass rate (%)</label><input type="number" min="0" max="100" value={form.first_time_pass_rate} onChange={e=>setForm({...form, first_time_pass_rate: Number(e.target.value)})} /></div>
              <div className="admin-field"><label>Years experience</label><input type="number" min="0" value={form.years_experience} onChange={e=>setForm({...form, years_experience: Number(e.target.value)})} /></div>
              <div className="admin-field"><label>Confident drivers</label><input type="number" min="0" value={form.confident_drivers} onChange={e=>setForm({...form, confident_drivers: Number(e.target.value)})} /><span style={{ fontSize:11, color:'#6b7280' }}>Displays as {form.confident_drivers >= 1000 ? `${Math.floor(form.confident_drivers/1000)}k+` : form.confident_drivers}</span></div>
              <div className="admin-field"><label>Average rating</label><input type="number" step="0.1" min="0" max="5" value={form.average_rating} onChange={e=>setForm({...form, average_rating: Number(e.target.value)})} /></div>
            </div>
            <div className="admin-form-actions">
              <a href="/django-admin/cms/statistic/" className="admin-btn" style={{ textDecoration:'none' }}>Open Django</a>
              <a href="/api/cms/statistics/" target="_blank" rel="noreferrer" className="admin-btn" style={{ textDecoration:'none' }}>View JSON</a>
              <button className="admin-btn primary" type="submit" disabled={saving || loading}>{saving ? 'Saving…' : 'Save changes'}</button>
            </div>
          </form>
        </div>
      </PageMotion>
    </>
  )
}
