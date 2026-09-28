import { useEffect, useMemo, useRef, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import QRCode from 'qrcode'
import html2canvas from 'html2canvas'
import Topbar from '../components/Topbar'
import { Badge } from '../components/DataTable'
import { api, safeGet } from '../api/client'
import { PageMotion } from '../components/Motion'
import FeedbackModal from '../components/FeedbackModal'
import AdminModal from '../components/AdminModal'
import logo from '../../assets/logo.jpeg'
import '../components/IDCards.css'

const VERIFY_BASE = 'https://www.jandjdrivingschool.org/verify'

function fullName(s){ return `${s.other_names || ''} ${s.surname || ''}`.trim() || '—' }
function fmtDate(iso){
  if(!iso) return '—'
  const d = new Date(iso.length <= 10 ? iso + 'T12:00:00' : iso)
  return isNaN(d) ? iso : d.toLocaleDateString('en-GB',{ day:'2-digit', month:'short', year:'numeric' })
}
function validThru(){
  const d = new Date(); d.setFullYear(d.getFullYear() + 1)
  return `${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`
}
const ISSUED = new Date().toLocaleDateString('en-GB',{ day:'2-digit', month:'short', year:'numeric' })

function IDFront({ s, photo }){
  const province = s.birth_region || s.province || ''
  return (
    <div className="idcard">
      <img className="idf-mark" src={logo} alt="" aria-hidden="true" />
      <div className="idf-sheen" aria-hidden="true" />
      <div className="idf-head">
        <img className="idf-logo" src={logo} alt="" />
        <div className="idf-brand"><b>J &amp; J DRIVING SCHOOL</b><span>STUDENT IDENTITY CARD</span></div>
        <div className="idf-chip">J&amp;J</div>
      </div>
      <div className="idf-rule" />
      <div className="idf-guillo" aria-hidden="true" />
      <div className="idf-lbody">
        <div className="idf-photocol">
          {photo
            ? <img className="idf-photo" src={photo} alt="" />
            : <div className="idf-photo-ph">{(fullName(s)[0] || 'J').toUpperCase()}</div>}
        </div>
        <div className="idf-fields">
          <div className="idf-label">FULL NAME</div>
          <div className="idf-value name">{fullName(s).toUpperCase().slice(0, 32)}</div>
          <div className="idf-label">STUDENT ID NO</div>
          <div className="idf-value idno">{s.application_number || '—'}</div>
          <div className="idf-minirow">
            <div className="m"><div className="idf-label">DATE OF BIRTH</div><div className="idf-value">{fmtDate(s.date_of_birth || s.dob)}</div></div>
            <div className="m"><div className="idf-label">PHONE</div><div className="idf-value">{s.phone_numbers || s.phone || '—'}</div></div>
          </div>
        </div>
      </div>
      <div className="idf-grid">
        <div className="span2"><div className="idf-label">PROGRAMME</div><div className="idf-value prog">{(s.training_type || '—').toUpperCase().slice(0, 44)}</div></div>
        <div><div className="idf-label">PROVINCE</div><div className="idf-value">{(province || '—').toUpperCase().slice(0, 20)}</div></div>
        <div><div className="idf-label">VALID THRU</div><div className="idf-value">{validThru()}</div></div>
      </div>
      <div className="idf-holo" />
      <div className="idf-foot">68 Sombo Street, Kenema, Eastern Region • info@jandjdrivingschool.org</div>
    </div>
  )
}

function IDBack({ s, qr }){
  const province = s.birth_region || s.province || ''
  return (
    <div className="idcard">
      <img className="idf-mark" src={logo} alt="" aria-hidden="true" />
      <div className="idf-sheen" aria-hidden="true" />
      <div className="idb-mag" />
      <div className="idb-goldrule" aria-hidden="true" />
      <div className="idb-lbody">
        <div className="idb-left">
          <div className="idb-title">TERMS OF USE</div>
          <div className="idb-terms">
            This card remains the property of J &amp; J Driving School and must be presented
            on request. If found, please return to 68 Sombo Street, Kenema, Eastern Region.
          </div>
          <div className="idb-contact">
            <div className="span2"><div className="idf-label">EMAIL</div><div className="idf-value">{(s.email || '—').slice(0, 44)}</div></div>
            <div className="span2"><div className="idf-label">ADDRESS</div><div className="idf-value">{(s.address || '—').slice(0, 64)}</div></div>
            <div><div className="idf-label">PHONE</div><div className="idf-value">{s.phone_numbers || s.phone || '—'}</div></div>
            <div><div className="idf-label">PROVINCE</div><div className="idf-value">{(province || '—').toUpperCase().slice(0, 20)}</div></div>
          </div>
          <div className="idb-signrow">
            <div className="m"><div className="idf-label">ISSUED</div><div className="idf-value">{ISSUED}</div></div>
            <div className="m"><div className="idf-signline" /><div className="idf-signcap">HOLDER'S SIGNATURE</div></div>
            <div className="m"><div className="idf-signline" /><div className="idf-signcap">PROPRIETOR</div></div>
          </div>
        </div>
        <div className="idb-right">
          {qr
            ? <img className="idb-qr" src={qr} alt="" />
            : <div className="idb-qr" style={{display:'grid',placeItems:'center',color:'#9aa1b1',fontSize:'3mm'}}>QR</div>}
          <div className="idb-qrmeta">
            <b>SCAN TO VERIFY</b>
            <code>{VERIFY_BASE}/{s.application_number || s.id}</code>
            <div style={{marginTop:'1mm'}}>ID: {s.application_number || '—'}</div>
          </div>
        </div>
      </div>
      <div className="idb-foot">68 Sombo Street, Kenema, Eastern Region • Drive with confidence</div>
    </div>
  )
}

export default function IDCards(){
  const { setOpen } = useOutletContext()
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [statusFilter, setStatusFilter] = useState('approved')
  const [selectedIds, setSelectedIds] = useState([])
  const [photos, setPhotos] = useState({})
  const [qrs, setQrs] = useState({})
  const [exporting, setExporting] = useState(false)
  const [progress, setProgress] = useState({ done:0, total:0 })
  const [feedback, setFeedback] = useState({ open:false, type:'success', title:'', message:'' })
  const [confirmPrint, setConfirmPrint] = useState(false)
  const captureRef = useRef(null)

  useEffect(()=>{
    let alive = true
    setLoading(true)
    const params = new URLSearchParams()
    if(statusFilter !== 'all') params.append('status', statusFilter)
    if(q) params.append('q', q)
    const qs = params.toString()
    api.get(`/api/admin/cms/students/${qs ? `?${qs}` : ''}`)
      .then(d=>{ if(alive && d?.ok) setStudents(d.items || []) })
      .catch(()=>{ if(alive) safeGet('/api/cms/programs/', null).then(()=>{}) })
      .finally(()=>{ if(alive) setLoading(false) })
    return ()=>{ alive = false }
  }, [statusFilter])

  useEffect(()=>{
    const t = setTimeout(()=>{
      const params = new URLSearchParams()
      if(statusFilter !== 'all') params.append('status', statusFilter)
      if(q) params.append('q', q)
      api.get(`/api/admin/cms/students/?${params.toString()}`).then(d=>{ if(d?.ok) setStudents(d.items || []) }).catch(()=>{})
    }, 350)
    return ()=> clearTimeout(t)
  }, [q])

  const selected = useMemo(()=> students.filter(s=> selectedIds.includes(s.id)), [students, selectedIds])

  // Prefetch QR codes + photo dataURLs for selected students (PDF-safe)
  useEffect(()=>{
    let alive = true
    selected.forEach(s=>{
      if(!qrs[s.id]){
        QRCode.toDataURL(`${VERIFY_BASE}/${s.application_number || s.id}`, { width:220, margin:1, color:{ dark:'#0f1115', light:'#ffffff' } })
          .then(url=>{ if(alive) setQrs(m=> ({ ...m, [s.id]: m[s.id] || url })) })
          .catch(()=>{})
      }
      const src = s.passport_photo || s.photo || s.image
      if(src && !photos[s.id]){
        fetch(src).then(r=>{ if(!r.ok) throw new Error('img'); return r.blob() })
          .then(b=> new Promise((res,rej)=>{ const fr=new FileReader(); fr.onload=()=>res(fr.result); fr.onerror=rej; fr.readAsDataURL(b) }))
          .then(url=>{ if(alive) setPhotos(m=> ({ ...m, [s.id]: m[s.id] || url })) })
          .catch(()=>{})
      }
    })
    return ()=>{ alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedIds.join(',')])

  const toggle = (id)=> setSelectedIds(ids=> ids.includes(id) ? ids.filter(x=> x!==id) : [...ids, id])
  const selectAllVisible = ()=> setSelectedIds(filtered.map(s=> s.id))
  const clearAll = ()=> setSelectedIds([])

  const filtered = useMemo(()=> students.filter(s=>{
    if(!q) return true
    const hay = `${s.application_number||''} ${s.surname||''} ${s.other_names||''}`.toLowerCase()
    return hay.includes(q.toLowerCase())
  }), [students, q])

  const doPrint = ()=>{
    if(!selected.length){
      setFeedback({ open:true, type:'error', title:'Nothing selected', message:'Select at least one student to print ID cards.' })
      return
    }
    setConfirmPrint(false)
    setTimeout(()=> window.print(), 150)
  }

  const captureSide = async (node)=>{
    await document.fonts.ready
    const scale = 1013 / node.offsetWidth
    const canvas = await html2canvas(node, { scale, useCORS:true, backgroundColor:'#ffffff', logging:false })
    return canvas.toDataURL('image/png')
  }

  const doExportPDF = async ()=>{
    if(!selected.length){
      setFeedback({ open:true, type:'error', title:'Nothing selected', message:'Select at least one student to export.' })
      return
    }
    setExporting(true)
    setProgress({ done:0, total:selected.length * 2 })
    try{
      const { jsPDF } = await import('jspdf')
      const pdf = new jsPDF({ unit:'mm', format:[85.6, 54], orientation:'landscape', compress:true })
      let first = true
      let done = 0
      for(const s of selected){
        for(const side of ['front','back']){
          const node = captureRef.current?.querySelector(`[data-capture="${s.id}-${side}"]`)
          if(!node) throw new Error(`Render failed for ${s.application_number} (${side})`)
          await new Promise(r=> setTimeout(r, 80))
          let img
          try{
            img = await captureSide(node)
          }catch(e){
            throw new Error(`Could not render ${s.application_number} (${side}). Try Print instead — it does not need image CORS.`)
          }
          if(!first) pdf.addPage([85.6, 54], 'landscape')
          first = false
          pdf.addImage(img, 'PNG', 0, 0, 85.6, 54)
          done += 1
          setProgress({ done, total:selected.length * 2 })
        }
      }
      const stamp = new Date().toISOString().slice(0,10)
      pdf.save(selected.length === 1
        ? `J-J-ID-${selected[0].application_number || selected[0].id}.pdf`
        : `J-J-ID-cards-${selected.length}-${stamp}.pdf`)
      setFeedback({ open:true, type:'success', title:'PDF exported', message:`${selected.length} card${selected.length>1?'s':''} exported at 300 DPI (1013×638 px, 85.6×54 mm).` })
    }catch(err){
      setFeedback({ open:true, type:'error', title:'Export failed', message: err.message || 'PDF export failed. Use Print instead.' })
    }finally{
      setExporting(false)
      setProgress({ done:0, total:0 })
    }
  }

  return (
    <>
      <Topbar
        title="Student ID Cards"
        subtitle={`${selected.length} selected • CR80 3.375″×2.125″ (85.6×54 mm) • 300 DPI PDF or direct print`}
        onMenu={()=> setOpen(v=>!v)}
        actions={<>
          <motion.button whileTap={{scale:0.96}} className="admin-btn" onClick={()=> setConfirmPrint(true)} disabled={!selected.length || exporting}>Print</motion.button>
          <motion.button whileTap={{scale:0.96}} className="admin-primary-btn" onClick={doExportPDF} disabled={!selected.length || exporting}>
            <span className="material-icons" style={{fontSize:18}}>picture_as_pdf</span> {exporting ? `Exporting ${progress.done}/${progress.total}…` : 'Export PDF'}
          </motion.button>
        </>}
      />
      <PageMotion className="admin-content">
        {exporting && (
          <div className="admin-card" style={{marginBottom:14}}>
            <div className="admin-card-body">
              <div style={{fontSize:12, fontWeight:700, marginBottom:6}}>Rendering {progress.done}/{progress.total} sides…</div>
              <div style={{height:8, background:'#f2f3f5', border:'1px solid #ffd7b8', overflow:'hidden'}}>
                <div style={{width:`${progress.total ? Math.round(progress.done/progress.total*100) : 0}%`, height:'100%', background:'#f99652', transition:'width .2s'}} />
              </div>
            </div>
          </div>
        )}

        <div className="admin-card no-print" style={{marginBottom:14}}>
          <div className="admin-card-body" style={{display:'flex', gap:10, flexWrap:'wrap', alignItems:'center'}}>
            <label className="admin-search" style={{minWidth:240}}><span className="material-icons" style={{fontSize:18, color:'#9aa1b1'}}>search</span><input placeholder="Search name or ID…" value={q} onChange={e=>setQ(e.target.value)} /></label>
            <select className="admin-filter" value={statusFilter} onChange={e=>{ setStatusFilter(e.target.value); setSelectedIds([]) }}>
              <option value="approved">Approved only</option>
              <option value="submitted">Submitted</option>
              <option value="all">All statuses</option>
            </select>
            <button className="admin-btn" onClick={selectAllVisible}>Select visible</button>
            <button className="admin-btn" onClick={clearAll}>Clear</button>
            <span style={{marginLeft:'auto', fontSize:12, color:'#6b7280'}}>{students.length} students • QR verify + photo prefetch for print/PDF</span>
          </div>
        </div>

        <div className="admin-card no-print" style={{marginBottom:14}}>
          <div className="admin-card-header"><div><h2>Students — tabular</h2><p>Tick to add to the print / PDF batch • photo renders on the card</p></div></div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th></th><th>Preview</th><th>Student</th><th>ID No</th><th>Programme</th><th>Status</th></tr></thead>
              <tbody>
                {loading && <tr><td colSpan={6} style={{textAlign:'center', padding:22, color:'#6b7280'}}>Loading students…</td></tr>}
                {!loading && filtered.map((s,i)=>(
                  <motion.tr key={s.id} initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{delay:0.05+i*0.015}}>
                    <td><input type="checkbox" checked={selectedIds.includes(s.id)} onChange={()=>toggle(s.id)} aria-label={`Select ${fullName(s)}`} /></td>
                    <td>
                      <div style={{width:40, height:40, borderRadius:0, overflow:'hidden', border:'1.5px solid #f99652', background:'#fff', display:'grid', placeItems:'center'}}>
                        {(photos[s.id] || s.passport_photo || s.photo || s.image)
                          ? <img src={photos[s.id] || s.passport_photo || s.photo || s.image} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}} />
                          : <span className="material-icons" style={{fontSize:20, color:'#cbd0d8'}}>account_circle</span>}
                      </div>
                    </td>
                    <td><div style={{fontWeight:700}}>{fullName(s)}</div><div style={{fontSize:11, color:'#6b7280'}}>{s.phone_numbers || s.phone || ''}</div></td>
                    <td style={{fontFamily:'monospace', fontSize:12}}>{s.application_number}</td>
                    <td style={{fontSize:12}}>{s.training_type}</td>
                    <td><Badge tone={s.status==='approved'?'success': s.status==='rejected'?'danger':'warning'}>{s.status}</Badge></td>
                  </motion.tr>
                ))}
                {!loading && !filtered.length && <tr><td colSpan={6} style={{textAlign:'center', padding:22, color:'#6b7280'}}>No students found</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── Screen preview ── */}
        <div className="admin-card no-print" style={{marginBottom:14}}>
          <div className="admin-card-header"><div><h2>Card preview — front &amp; back</h2><p>J&amp;J brand • exact CR80 ratio • photos + QR render here as on print/PDF</p></div></div>
          <div className="admin-card-body">
            {!selected.length && <div style={{padding:20, textAlign:'center', color:'#6b7280', fontSize:13}}>Select students above to preview their ID cards.</div>}
            <div className="idcard-grid">
              {selected.map(s=>(
                <motion.div key={s.id} initial={{opacity:0, scale:0.97}} animate={{opacity:1, scale:1}} style={{border:'1px solid #e6e8ec', borderRadius:10, overflow:'hidden', background:'#fcfcfd'}}>
                  <div style={{display:'flex', alignItems:'center', gap:8, padding:'8px 12px', borderBottom:'1px solid #e6e8ec', background:'#fff'}}>
                    <span className="material-icons" style={{fontSize:16, color:'#f99652'}}>badge</span>
                    <strong style={{fontSize:12}}>{s.application_number}</strong>
                    <span style={{fontSize:11, color:'#6b7280'}}>{`${s.other_names || ''} ${s.surname || ''}`.trim() || '—'}</span>
                  </div>
                  <div style={{display:'flex', gap:0, flexWrap:'wrap', alignItems:'stretch'}}>
                    <div style={{padding:12, borderRight:'1px dashed #e6e8ec'}}>
                      <div style={{fontSize:11, fontWeight:800, color:'#964905', background:'#fff2e8', border:'1px solid #ffd7b8', display:'inline-block', padding:'2px 8px', marginBottom:6}}>FRONT</div>
                      <div className="idcard-zoom-land"><IDFront s={s} photo={photos[s.id] || s.passport_photo || s.photo || s.image} /></div>
                    </div>
                    <div style={{padding:12}}>
                      <div style={{fontSize:11, fontWeight:800, color:'#0f5132', background:'#e8f5ee', border:'1px solid #c6e9d6', display:'inline-block', padding:'2px 8px', marginBottom:6}}>BACK</div>
                      <div className="idcard-zoom-land"><IDBack s={s} qr={qrs[s.id]} /></div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Hidden capture stage (zoom 1 → exact 1013px wide render) ── */}
        <div className="idcard-capture" ref={captureRef} aria-hidden="true">
          {selected.map(s=>(
            <div key={s.id}>
              <div data-capture={`${s.id}-front`}><IDFront s={s} photo={photos[s.id] || s.passport_photo || s.photo || s.image} /></div>
              <div data-capture={`${s.id}-back`}><IDBack s={s} qr={qrs[s.id]} /></div>
            </div>
          ))}
        </div>

        {/* ── Print area (print CSS only) ── */}
        <div className="idcard-print-area">
          {selected.map((s, i)=>(
            <div key={s.id}>
              <div className="idcard-page"><IDFront s={s} photo={photos[s.id] || s.passport_photo || s.photo || s.image} /></div>
              <div className="idcard-page" style={i === selected.length - 1 ? {pageBreakAfter:'auto'} : undefined}><IDBack s={s} qr={qrs[s.id]} /></div>
            </div>
          ))}
        </div>

        <AdminModal open={confirmPrint} onClose={()=>setConfirmPrint(false)} title="Print ID cards" subtitle={`${selected.length} card${selected.length>1?'s':''} • front + back per student • CR80 page size`}>
          <p style={{fontSize:13, color:'#475467'}}>Each card prints at exactly <strong>85.6 × 54 mm landscape</strong> (front then back). In the print dialog choose <strong>no margins</strong> and enable <strong>background graphics</strong> for brand colors. Or use <strong>Save as PDF</strong>.</p>
          <div style={{display:'flex', gap:8, justifyContent:'flex-end', marginTop:12}}>
            <button className="admin-btn" style={{borderRadius:0}} onClick={()=>setConfirmPrint(false)}>Cancel</button>
            <button className="admin-btn primary" style={{borderRadius:0}} onClick={doPrint}>Print now</button>
          </div>
        </AdminModal>

        <FeedbackModal open={feedback.open} type={feedback.type} title={feedback.title} message={feedback.message} onClose={()=>setFeedback({...feedback, open:false})} />
      </PageMotion>
    </>
  )
}
