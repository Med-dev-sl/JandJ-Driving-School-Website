import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { uploadWithProgress } from '../api/client'

const API_BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

const FALLBACK_COUNTRIES = [
  { name: 'Sierra Leone', iso2: 'SL', flag: '🇸🇱', calling_code: '+232', national_digits: 8 },
  { name: 'United Kingdom', iso2: 'GB', flag: '🇬🇧', calling_code: '+44', national_digits: 10 },
  { name: 'United States', iso2: 'US', flag: '🇺🇸', calling_code: '+1', national_digits: 10 },
  { name: 'Guinea', iso2: 'GN', flag: '🇬🇳', calling_code: '+224', national_digits: 8 },
  { name: 'Liberia', iso2: 'LR', flag: '🇱🇷', calling_code: '+231', national_digits: 8 },
  { name: 'Ghana', iso2: 'GH', flag: '🇬🇭', calling_code: '+233', national_digits: 9 },
  { name: 'Nigeria', iso2: 'NG', flag: '🇳🇬', calling_code: '+234', national_digits: 10 },
  { name: 'Gambia', iso2: 'GM', flag: '🇬🇲', calling_code: '+220', national_digits: 7 },
]
const FALLBACK_COURSES = [
  { title: 'Beginner Driver Course', duration: '6 lessons', price: '999.00', tag: 'beginner' },
  { title: 'Refresher Course', duration: '3 lessons', price: '500.00', tag: 'refresher' },
  { title: 'Comprehensive Program', duration: '10 lessons', price: '1500.00', tag: 'popular' },
  { title: 'Intensive Crash Course', duration: '2 weeks', price: '3000.00', tag: 'intensive' },
]

/* Searchable country combobox — type to filter instead of scrolling */
function SearchableCountry({ countries = [], value = '', onChange, placeholder = 'Type to search country…' }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const selected = countries.find(c => c.name === value)
  const q = query.trim().toLowerCase()
  const results = countries.filter(c =>
    !q || c.name.toLowerCase().includes(q) || (c.iso2 || '').toLowerCase() === q || String(c.calling_code || '').replace('+', '') === q.replace('+', '')
  ).slice(0, 60)

  return (
    <div style={{ position: 'relative' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, border: '1px solid var(--admin-border, #e6e8ec)', borderRadius: 8, background: '#fff', padding: '0 10px' }}>
        <span className="material-icons" style={{ fontSize: 17, color: '#9aa1b1' }}>search</span>
        <input
          value={open ? query : (selected ? `${selected.flag || ''} ${selected.name}` : '')}
          onChange={e => { setQuery(e.target.value); setOpen(true) }}
          onFocus={() => { setOpen(true); setQuery('') }}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={e => {
            if (e.key === 'Enter') { e.preventDefault(); if (results[0]) { onChange(results[0].name); setOpen(false); setQuery('') } }
            if (e.key === 'Escape') setOpen(false)
          }}
          placeholder={placeholder}
          autoComplete="off"
          style={{ flex: 1, border: 'none', outline: 'none', padding: '9px 0', fontSize: 13, background: 'transparent', fontFamily: 'inherit' }}
        />
        <span className="material-icons" style={{ fontSize: 17, color: '#9aa1b1' }}>expand_more</span>
      </div>
      {open && (
        <div style={{ position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, zIndex: 50, maxHeight: 250, overflowY: 'auto', background: '#fff', border: '1.5px solid #f99652', borderRadius: 8, boxShadow: '0 14px 34px rgba(16,24,40,.16)' }}>
          {!results.length && <div style={{ padding: '10px 12px', fontSize: 12, color: '#6b7280' }}>No country matches “{query}”.</div>}
          {results.map(c => (
            <button
              key={c.iso2 || c.name}
              type="button"
              onMouseDown={e => { e.preventDefault(); onChange(c.name); setOpen(false); setQuery('') }}
              style={{ display: 'flex', gap: 8, alignItems: 'center', width: '100%', textAlign: 'left', padding: '8px 12px', border: 'none', borderBottom: '1px solid #f2f3f5', background: c.name === value ? '#fff7ed' : '#fff', cursor: 'pointer', fontSize: 13, fontFamily: 'inherit' }}
            >
              <span style={{ fontSize: 15 }}>{c.flag || '🏳️'}</span>
              <span style={{ flex: 1, fontWeight: c.name === value ? 700 : 500 }}>{c.name}</span>
              {c.calling_code && <span style={{ fontSize: 11, color: '#9aa1b1' }}>+{String(c.calling_code).replace('+', '')}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function RegistrationForm({ onCancel, onCreated }) {
  const [countries, setCountries] = useState(FALLBACK_COUNTRIES)
  const [courses, setCourses] = useState(FALLBACK_COURSES)
  const [regionsData, setRegionsData] = useState([])
  const [citiesData, setCitiesData] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(null)
  const [error, setError] = useState('')
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)
  const [step, setStep] = useState(1)
  const [progress, setProgress] = useState(0)

  const [formData, setFormData] = useState({
    surname:'', other_names:'', gender:'', date_of_birth:'', nationality:'', birth_region:'', birth_city:'',
    marital_status:'', address:'', phone_numbers:'', occupation:'',
    eye_problem:false, mental_illness:false, severe_illness:false, temperament:'', health_explanation:'',
    invited_to_police:false, arrested_by_police:false, detained:false, charged_with_offence:false, jailed:false,
    driven_before:false, vehicle_class:'', ready_to_start:false, accepts_other_class:false,
    training_type:'', training_duration:'', cost:'', applicant_choice:'',
  })
  const [errors, setErrors] = useState({})

  useEffect(()=>{
    const load= async ()=>{
      try{
        const [cRes, coRes, rRes, ciRes]= await Promise.all([
          fetch(`${API_BASE}/api/cms/countries/`).catch(()=>null),
          fetch(`${API_BASE}/api/cms/programs/`).catch(()=>null),
          fetch(`${API_BASE}/api/cms/regions/`).catch(()=>null),
          fetch(`${API_BASE}/api/cms/cities/`).catch(()=>null),
        ])
        if(cRes?.ok){ const j=await cRes.json(); if(j.countries?.length) setCountries(j.countries) }
        if(coRes?.ok){ const j=await coRes.json(); if(j.programs?.length) setCourses(j.programs) }
        if(rRes?.ok){ const j=await rRes.json(); setRegionsData(j.regions||[]) }
        if(ciRes?.ok){ const j=await ciRes.json(); setCitiesData(j.cities||[]) }
      }catch{}
    }
    load()
  },[])

  // cascade clear
  useEffect(()=>{ setFormData(p=>({ ...p, birth_region:'', birth_city:'' })) }, [formData.nationality])
  useEffect(()=>{ setFormData(p=>({ ...p, birth_city:'' })) }, [formData.birth_region])

  const filteredRegions = regionsData.filter(r=> r.country===formData.nationality)
  const filteredCities = citiesData.filter(c=> c.country===formData.nationality && (formData.birth_region ? c.region===formData.birth_region : true))
  const country = countries.find(c=> c.name===formData.nationality)
  const selectedCourse = courses.find(c=> c.title===formData.training_type)

  const handleChange=(name,value)=>{
    setFormData(p=>({ ...p, [name]:value }))
    if(errors[name]) setErrors(p=>{ const n={...p}; delete n[name]; return n })
  }
  const handleCheck=(name)=> setFormData(p=>({ ...p, [name]:!p[name]}))

  const handleFile=(e)=>{
    const file=e.target.files?.[0]
    if(!file) return
    const okType=/image\/(jpeg|png|webp|gif)/.test(file.type)
    const okSize=file.size<=5*1024*1024
    if(!okType || !okSize){
      setErrors(p=>({ ...p, passport_photo: !okType ? 'Invalid photo type. Use JPG, PNG, WEBP, GIF.' : 'Photo too large. Max 5 MB.' }))
      return
    }
    setPhotoFile(file); setPhotoPreview(URL.createObjectURL(file))
    if(errors.passport_photo) setErrors(p=>{ const n={...p}; delete n.passport_photo; return n })
  }

  const validateStep=(s)=>{
    const map={
      1:['surname','other_names','gender','date_of_birth','nationality','marital_status','address','phone_numbers','occupation'],
      2:['temperament'],
      3:['training_type','training_duration','cost'],
    }
    const fields=map[s]||[]
    let ok=true; const ne={}
    fields.forEach(f=>{
      if(!formData[f]){ ne[f]='This field is required'; ok=false }
    })
    if(s===1 && formData.phone_numbers && country){
      const digits=formData.phone_numbers.replace(/\D/g,'')
      const cc=(country.calling_code||'').replace(/\D/g,'')
      const local= cc && digits.startsWith(cc) ? digits.slice(cc.length): digits
      const expected=country.national_digits
      if(local.length!==expected && digits.length!==cc.length+expected){
        ne.phone_numbers=`Phone must have ${expected} local digits (${country.calling_code} + ${expected} digits)`
        ok=false
      }
    }
    if(s===3 && !photoFile){
      ne.passport_photo='Passport photo is required'
      ok=false
    }
    setErrors(ne)
    return ok
  }

  const next=()=>{ if(validateStep(step)) setStep(s=> Math.min(4,s+1)) }
  const prev=()=> setStep(s=> Math.max(1,s-1))

  const submit= async (e)=>{
    e.preventDefault()
    if(!validateStep(1) || !validateStep(2) || !validateStep(3)) { setStep(1); return }
    if(!photoFile){ setErrors(p=>({ ...p, passport_photo:'Passport photo is required' })); setStep(1); return }
    setSubmitting(true); setError(''); setProgress(0)
    const fd=new FormData()
    Object.entries(formData).forEach(([k,v])=>{
      if(v!=='' && v!==null && v!==undefined){
        if(typeof v==='boolean') fd.append(k, v?'on':'')
        else fd.append(k, v)
      }
    })
    if(photoFile) fd.append('passport_photo', photoFile)
    // also append as 'image' alias for some backends
    // if(photoFile) fd.append('image', photoFile)
    const tryUpload = async (path)=>{
      return await uploadWithProgress(path, fd, setProgress, 'POST')
    }
    try{
      let data
      try{
        data = await tryUpload('/api/cms/register/')
      }catch(firstErr){
        // fallback to admin endpoint
        if(firstErr?.status===404 || firstErr?.status===405){
          data = await tryUpload('/api/admin/cms/students/')
        } else throw firstErr
      }
      // data may be { ok:true, application_number, id } or similar
      if(data && data.ok===false){
        if(data.errors) setErrors(data.errors)
        setError(data.error || data.non_field?.[0] || 'Submission failed. Check fields.')
        const firstKey=Object.keys(data.errors||{})[0]
        if(firstKey){
          const m1=['surname','other_names','gender','date_of_birth','nationality','birth_region','birth_city','marital_status','address','phone_numbers','occupation'].includes(firstKey)
          const m2=['eye_problem','mental_illness','severe_illness','temperament','health_explanation','invited_to_police','arrested_by_police','detained','charged_with_offence','jailed'].includes(firstKey)
          const m3=['driven_before','vehicle_class','ready_to_start','accepts_other_class'].includes(firstKey)
          if(m1) setStep(1); else if(m2) setStep(2); else if(m3) setStep(3); else setStep(4)
        }
        return
      }
      const out = data || {}
      setSuccess(out.ok ? out : { ...out, ok:true, application_number: out.application_number || 'OK' })
      onCreated?.({
        id: out.id || Date.now(),
        application_number: out.application_number || `JJ-${Math.random().toString(36).slice(2,8).toUpperCase()}`,
        surname: formData.surname,
        other_names: formData.other_names,
        phone: formData.phone_numbers,
        training_type: formData.training_type,
        training_duration: formData.training_duration,
        cost: formData.cost,
        status: 'submitted',
        created_at: new Date().toISOString().slice(0,10),
        gender: formData.gender,
        dob: formData.date_of_birth,
        passport_photo: photoPreview,
        photo: photoPreview,
        image: photoPreview,
      }, out)
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      const isNotFound = err?.status===404
      // demo fallback: create locally but surface feedback via onCreated with flag
      const fallbackRow = {
        id: Date.now(),
        application_number: `JJ-${Math.random().toString(36).slice(2,8).toUpperCase()}`,
        surname: formData.surname,
        other_names: formData.other_names,
        phone: formData.phone_numbers,
        training_type: formData.training_type,
        training_duration: formData.training_duration,
        cost: formData.cost,
        status: 'submitted',
        created_at: new Date().toISOString().slice(0,10),
        gender: formData.gender,
        dob: formData.date_of_birth,
        passport_photo: photoPreview,
        photo: photoPreview,
        image: photoPreview,
      }
      if(isAuth || isNotFound){
        onCreated?.(fallbackRow, { ok:false, demo:true, error: err.message })
      } else {
        // Check if backend returned field errors in err.data
        const d = err?.data || {}
        if(d.errors){
          setErrors(d.errors)
          setError(d.error || 'Submission failed. Check fields.')
          const firstKey=Object.keys(d.errors)[0]
          if(firstKey){
            const m1=['surname','other_names','gender','date_of_birth','nationality','birth_region','birth_city','marital_status','address','phone_numbers','occupation'].includes(firstKey)
            const m2=['eye_problem','mental_illness','severe_illness','temperament','health_explanation','invited_to_police','arrested_by_police','detained','charged_with_offence','jailed'].includes(firstKey)
            const m3=['driven_before','vehicle_class','ready_to_start','accepts_other_class'].includes(firstKey)
            if(m1) setStep(1); else if(m2) setStep(2); else if(m3) setStep(3); else setStep(4)
          }
          return
        }
        // otherwise fallback create locally
        onCreated?.(fallbackRow, { ok:false, demo:true, error: err.message })
        setSuccess({ application_number: fallbackRow.application_number, ok:true, demo:true })
        setError('')
      }
      // If demo fallback via auth, still show success locally but let parent handle FeedbackModal
      if(isAuth || isNotFound){
        setSuccess({ application_number: fallbackRow.application_number, ok:true, demo:true })
        setError('')
      } else if(!err?.data?.errors){
        setSuccess({ application_number: fallbackRow.application_number, ok:true, demo:true })
        setError('')
      }
    }finally{ setSubmitting(false); setProgress(0) }
  }

  if(success){
    return (
      <motion.div className="admin-card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} style={{ marginBottom:14 }}>
        <div className="admin-card-body" style={{ textAlign:'center', padding:24 }}>
          <div style={{ width:56, height:56, borderRadius:'50%', background:'#e8f5ee', color:'#0f5132', display:'grid', placeItems:'center', margin:'0 auto 12px', fontSize:28 }}>✓</div>
          <h3 style={{ margin:'0 0 6px', fontFamily:'Fraunces, serif' }}>Application submitted</h3>
          <p style={{ color:'#6b7280', fontSize:13, margin:'0 0 6px' }}>Reference: <code style={{ fontSize:12 }}>{success.application_number}</code></p>
          <p style={{ color:'#6b7280', fontSize:12 }}>The student now appears in the registrations table below.</p>
          <div style={{ display:'flex', gap:8, justifyContent:'center', marginTop:14 }}>
            <button className="admin-btn primary" onClick={()=>{ setSuccess(null); setStep(1); setPhotoFile(null); setPhotoPreview(null); setFormData({ surname:'', other_names:'', gender:'', date_of_birth:'', nationality:'', birth_region:'', birth_city:'', marital_status:'', address:'', phone_numbers:'', occupation:'', eye_problem:false, mental_illness:false, severe_illness:false, temperament:'', health_explanation:'', invited_to_police:false, arrested_by_police:false, detained:false, charged_with_offence:false, jailed:false, driven_before:false, vehicle_class:'', ready_to_start:false, accepts_other_class:false, training_type:'', training_duration:'', cost:'', applicant_choice:''}); setErrors({}) }}>Register another</button>
            <button className="admin-btn" onClick={onCancel}>Close</button>
          </div>
        </div>
      </motion.div>
    )
  }

  const Field=({ name,label,type='text',required,options,span2, error, placeholder, hint })=>(
    <div className={`admin-field${span2?'':''}`} style={span2?{gridColumn:'1 / -1'}:{}}>
      <label>{label}{required && <span style={{color:'#b42318'}}>*</span>}</label>
      {type==='select' ? (
        <select value={formData[name]} onChange={e=>handleChange(name,e.target.value)} aria-invalid={!!error}>
          <option value="">Select</option>
          {options?.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      ) : type==='country' ? (
        <SearchableCountry
          countries={countries}
          value={formData[name]}
          onChange={v=>handleChange(name,v)}
          placeholder={placeholder || 'Type to search country…'}
        />
      ) : type==='textarea' ? (
        <textarea value={formData[name]} onChange={e=>handleChange(name,e.target.value)} rows={2} placeholder={placeholder} />
      ) : type==='date' ? (
        <input type="date" value={formData[name]} onChange={e=>handleChange(name,e.target.value)} />
      ) : (
        <input type={type} value={formData[name]} onChange={e=>handleChange(name,e.target.value)} placeholder={placeholder} inputMode={type==='tel'?'tel':undefined} />
      )}
      {hint && <small style={{ fontSize:11, color:'#6b7280' }}>{hint}</small>}
      {error && <small style={{ color:'#b42318', fontSize:11 }}>{error}</small>}
    </div>
  )

  return (
    <motion.div className="admin-card" initial={{opacity:0,y:10,scale:0.98}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0}} transition={{duration:0.26, ease:[0.2,0.8,0.2,1]}} style={{ marginBottom:14, borderColor:'#f99652' }}>
      <div className="admin-card-header">
        <div>
          <h2>New student registration</h2>
          <p>Config.StudentApplication • 4 steps • mirrors the public form but for staff</p>
        </div>
        <div style={{ display:'flex', gap:8 }}>
          <span className="admin-badge violet">Step {step} / 4</span>
          <button className="admin-btn" onClick={onCancel}>Close</button>
        </div>
      </div>

      {/* step indicator */}
      <div style={{ display:'flex', gap:8, padding:'12px 16px', borderBottom:'1px solid #e6e8ec', background:'#fcfcfd', flexWrap:'wrap' }}>
        {[
          { n:1, label:'Personal' },
          { n:2, label:'Health & Character' },
          { n:3, label:'Experience' },
          { n:4, label:'Training' },
        ].map(s=>(
          <button key={s.n} onClick={()=> setStep(s.n)} className={step===s.n ? 'admin-btn primary' : step>s.n ? 'admin-btn' : 'admin-btn'} style={{ opacity: step>=s.n ? 1 : 0.6, fontSize:12, padding:'6px 10px', borderRadius:999 }}>
            {s.n}. {s.label} {step>s.n && '✓'}
          </button>
        ))}
        <span style={{ marginLeft:'auto', fontSize:11, color:'#9aa1b1', alignSelf:'center' }}>{country ? `${country.flag} ${country.name} • ${country.calling_code}` : 'Select nationality for phone rules'}</span>
      </div>

      <form onSubmit={submit} noValidate className="admin-card-body">
        {error && <div className="admin-alert error">{error}</div>}

        {/* Step 1: Personal */}
        {step===1 && (
          <div style={{ display:'grid', gap:16 }}>
            {/* Photo */}
            <div style={{ display:'grid', gridTemplateColumns:'140px 1fr', gap:16, padding:14, border:'1px dashed #d9dce1', borderRadius:12, background:'#fcfcfd' }}>
              <div style={{ width:130, height:130, borderRadius:12, overflow:'hidden', border:'1px solid #e6e8ec', background:'#fff', display:'grid', placeItems:'center' }}>
                {photoPreview ? <img src={photoPreview} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : <span className="material-icons" style={{fontSize:36,color:'#9aa1b1'}}>add_a_photo</span>}
              </div>
              <div>
                <h4 style={{ margin:'0 0 6px', fontSize:13 }}>Passport photo *</h4>
                <p style={{ margin:'0 0 8px', fontSize:11, color:'#6b7280' }}>Clear passport-size face photo. JPG/PNG/WEBP ≤ 5 MB. Required to submit.</p>
                <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
                  <label className="admin-btn primary" style={{ cursor:'pointer' }}>Choose photo<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleFile} style={{display:'none'}} /></label>
                  {photoPreview && <button type="button" className="admin-btn" onClick={()=>{ setPhotoFile(null); setPhotoPreview(null)}}>Remove</button>}
                </div>
                {errors.passport_photo && <div style={{ color:'#b42318', fontSize:11, marginTop:6 }}>{errors.passport_photo}</div>}
                {photoFile && <div style={{ fontSize:11, color:'#6b7280', marginTop:6 }}>Selected: {photoFile.name}</div>}
                {(submitting && progress>0) && (
                  <div style={{ marginTop:8 }}>
                    <div style={{ height:6, background:'#f2f3f5', borderRadius:0, overflow:'hidden', border:'1px solid #ffd7b8' }}><div style={{ width:`${progress}%`, height:'100%', background:'#f99652', transition:'width 0.2s' }} /></div>
                    <small style={{fontSize:11, color:'#6b7280'}}>{progress}% uploading passport photo…</small>
                  </div>
                )}
                {!submitting && photoPreview && <small style={{fontSize:11, color:'#0f62fe', display:'block', marginTop:4}}>Preview via URL.createObjectURL — renders in tabular preview column</small>}
              </div>
            </div>

            <div className="admin-form-grid">
              <Field name="surname" label="Surname" required error={errors.surname} />
              <Field name="other_names" label="Other names" required error={errors.other_names} />
              <Field name="gender" label="Gender" type="select" required error={errors.gender} options={[{value:'male',label:'Male'},{value:'female',label:'Female'},{value:'other',label:'Other'}]} />
              <Field name="date_of_birth" label="Date of birth" type="date" required error={errors.date_of_birth} />
              <Field name="nationality" label="Nationality" type="country" required error={errors.nationality} placeholder="Type to search country…" />
              <Field name="marital_status" label="Marital status" type="select" required error={errors.marital_status} options={[{value:'Single',label:'Single'},{value:'Married',label:'Married'},{value:'Separated',label:'Separated'},{value:'Divorced',label:'Divorced'},{value:'Widowed',label:'Widowed'}]} />
            </div>
            <div style={{ height:1, background:'#f2f3f5' }} />
            <div className="admin-form-grid">
              <Field name="birth_region" label="Place of birth — Region" type="select" error={errors.birth_region} options={filteredRegions.map(r=>({value:r.name,label:r.name}))} />
              <Field name="birth_city" label="City of birth" type="select" error={errors.birth_city} options={filteredCities.map(c=>({value:c.name,label:c.name}))} />
            </div>
            <div className="admin-form-grid">
              <Field name="address" label="Residential address" type="textarea" required error={errors.address} span2 />
              <Field name="phone_numbers" label="Phone numbers" required error={errors.phone_numbers} placeholder="e.g. 076 123 456" hint={country ? `${country.flag} ${country.calling_code} • ${country.national_digits} local digits` : 'Select nationality first'} />
              <Field name="occupation" label="Occupation" required error={errors.occupation} />
            </div>
          </div>
        )}

        {step===2 && (
          <div style={{ display:'grid', gap:16 }}>
            <div style={{ display:'grid', gap:8 }}>
              <strong style={{ fontSize:13 }}>Health declarations</strong>
              {[
                ['eye_problem','Problems with eyesight'],
                ['mental_illness','Mental illness'],
                ['severe_illness','Severe physical illness'],
              ].map(([k,label])=>(
                <label key={k} style={{ display:'flex', gap:8, alignItems:'center', padding:'8px 10px', border:'1px solid #e6e8ec', borderRadius:10, background: formData[k]?'#fff7ed':'#fff' }}>
                  <input type="checkbox" checked={formData[k]} onChange={()=>handleCheck(k)} /> <span style={{ fontSize:13 }}>{label}</span>
                </label>
              ))}
            </div>
            <div style={{ display:'grid', gap:8 }}>
              <strong style={{ fontSize:13 }}>Character declarations</strong>
              {[
                ['invited_to_police','Ever invited to a police station'],
                ['arrested_by_police','Ever arrested by the police'],
                ['detained','Ever detained'],
                ['charged_with_offence','Ever charged with an offence'],
                ['jailed','Ever imprisoned'],
              ].map(([k,label])=>(
                <label key={k} style={{ display:'flex', gap:8, alignItems:'center', padding:'8px 10px', border:'1px solid #e6e8ec', borderRadius:10, background: formData[k]?'#fff7ed':'#fff' }}>
                  <input type="checkbox" checked={formData[k]} onChange={()=>handleCheck(k)} /> <span style={{ fontSize:13 }}>{label}</span>
                </label>
              ))}
            </div>
            <div className="admin-form-grid">
              <Field name="temperament" label="Temperament" required error={errors.temperament} placeholder="e.g. Calm, patient" />
              <Field name="health_explanation" label="Health explanation (if any yes)" type="textarea" error={errors.health_explanation} span2 />
            </div>
          </div>
        )}

        {step===3 && (
          <div style={{ display:'grid', gap:16 }}>
            <label style={{ display:'flex', gap:8, alignItems:'center', padding:'10px 12px', border:'1px solid #e6e8ec', borderRadius:10, background: formData.driven_before?'#fff7ed':'#fff' }}>
              <input type="checkbox" checked={formData.driven_before} onChange={()=>handleCheck('driven_before')} /> <span style={{ fontWeight:600, fontSize:13 }}>Has driven a vehicle before</span>
            </label>
            <div className="admin-form-grid">
              <Field name="vehicle_class" label="Vehicle class" type="select" error={errors.vehicle_class} options={[{value:'A',label:'A — Motorcycle'},{value:'B',label:'B — Car/Light Van'},{value:'C',label:'C — Medium Goods'},{value:'D',label:'D — Bus'},{value:'E',label:'E — Articulated'},{value:'F',label:'F — Tractor'}]} />
              <div />
              <label style={{ display:'flex', gap:8, alignItems:'center', padding:'10px 12px', border:'1px solid #e6e8ec', borderRadius:10 }}>
                <input type="checkbox" checked={formData.ready_to_start} onChange={()=>handleCheck('ready_to_start')} /> <span style={{ fontSize:13 }}>Ready to start now</span>
              </label>
              <label style={{ display:'flex', gap:8, alignItems:'center', padding:'10px 12px', border:'1px solid #e6e8ec', borderRadius:10 }}>
                <input type="checkbox" checked={formData.accepts_other_class} onChange={()=>handleCheck('accepts_other_class')} /> <span style={{ fontSize:13 }}>Accepts other vehicle classes</span>
              </label>
            </div>
          </div>
        )}

        {step===4 && (
          <div style={{ display:'grid', gap:16 }}>
            <div className="admin-form-grid">
              <Field name="training_type" label="Training type" type="select" required error={errors.training_type} options={courses.map(c=>({value:c.title,label:c.title}))} />
              <Field name="training_duration" label="Duration" type="select" required error={errors.training_duration} options={[...new Set(courses.map(c=>c.duration).filter(Boolean))].map(d=>({value:d,label:d}))} />
              <Field name="cost" label="Cost (SLe)" type="select" required error={errors.cost} options={[...new Set(courses.map(c=>c.price).filter(Boolean))].map(p=>({value:p,label:`SLe ${p}`}))} />
              <Field name="applicant_choice" label="Applicant choice" error={errors.applicant_choice} placeholder="Optional" />
            </div>
            {selectedCourse && <div style={{ padding:10, borderRadius:10, background:'#fcfcfd', border:'1px solid #e6e8ec', fontSize:12, color:'#6b7280' }}>Selected: <strong>{selectedCourse.title}</strong> — {selectedCourse.duration} • SLe {selectedCourse.price} {selectedCourse.tag && <span className="admin-badge neutral" style={{ marginLeft:6 }}>{selectedCourse.tag}</span>}</div>}
          </div>
        )}

        {submitting && progress>0 && step!==1 && (
          <div style={{ marginTop:12 }}>
            <div style={{ height:6, background:'#f2f3f5', borderRadius:0, overflow:'hidden', border:'1px solid #ffd7b8' }}><div style={{ width:`${progress}%`, height:'100%', background:'#f99652', transition:'width 0.2s' }} /></div>
            <small style={{fontSize:11, color:'#6b7280'}}>{progress}% uploading… FormData to POST /api/cms/register/ (or /api/admin/cms/students/)</small>
          </div>
        )}
        <div className="admin-form-actions" style={{ justifyContent:'space-between', marginTop:18 }}>
          <button type="button" className="admin-btn" onClick={prev} disabled={step===1} style={{ opacity: step===1?0.5:1, borderRadius:0, border:'1.5px solid #e6e8ec' }}>Back</button>
          <div style={{ display:'flex', gap:8 }}>
            <span style={{ fontSize:11, color:'#9aa1b1', alignSelf:'center' }}>Step {step} / 4</span>
            {step<4 ? <button type="button" className="admin-btn primary" onClick={next} style={{borderRadius:0, border:'1.5px solid #f99652'}}>Continue <span className="material-icons" style={{fontSize:16}}>arrow_forward</span></button> : <button type="submit" className="admin-btn primary" disabled={submitting} style={{borderRadius:0, border:'1.5px solid #f99652'}}>{submitting? `Submitting ${progress}%…`:'Submit application'} <span className="material-icons" style={{fontSize:16}}>check_circle</span></button>}
          </div>
        </div>
      </form>
    </motion.div>
  )
}
