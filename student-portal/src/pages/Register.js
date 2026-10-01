import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import CountrySelect from '../components/CountrySelect';

const API = process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000';

export default function Register(){
  const nav = useNavigate();
  // Require validated portal token
  useEffect(()=>{
    if(!localStorage.getItem('portal_token')){
      nav('/', { replace: true });
    }
  }, [nav]);

  const [countries,setCountries]=useState([]);
  const [courses,setCourses]=useState([]);
  const [regionsData,setRegionsData]=useState([]);
  const [citiesData,setCitiesData]=useState([]);
  const [payMethods,setPayMethods]=useState([]);
  const [payChoice,setPayChoice]=useState(''); // 'now' | 'later'
  const [pay,setPay]=useState({ method:'', payer_phone:'', amount:'', reference:'' });
  const [proofFile,setProofFile]=useState(null);
  const [proofPreview,setProofPreview]=useState(null);
  const [step,setStep]=useState(1);
  const [submitting,setSubmitting]=useState(false);
  const [success,setSuccess]=useState(null);
  const [error,setError]=useState('');
  const [photoFile,setPhotoFile]=useState(null);
  const [photoPreview,setPhotoPreview]=useState(null);
  const [form,setForm]=useState({
    username:'', password:'', confirm_password:'', email:'',
    surname:'', other_names:'', gender:'', date_of_birth:'', nationality:'', birth_region:'', birth_city:'',
    marital_status:'', address:'', phone_numbers:'', occupation:'',
    eye_problem:false, mental_illness:false, severe_illness:false, temperament:'', health_explanation:'',
    invited_to_police:false, arrested_by_police:false, detained:false, charged_with_offence:false, jailed:false,
    driven_before:false, vehicle_class:'', ready_to_start:false, accepts_other_class:false,
    training_type:'', training_duration:'', cost:'', applicant_choice:''
  });
  const [errors,setErrors]=useState({});
  const [otpSent,setOtpSent]=useState(false);
  const [otpCode,setOtpCode]=useState('');
  const [otpLoading,setOtpLoading]=useState(false);
  const [otpError,setOtpError]=useState('');
  const [otpVerified,setOtpVerified]=useState(false);
  const [verifiedEmail,setVerifiedEmail]=useState('');
  const [resendIn,setResendIn]=useState(0);

  // Pre-select program from ?program=... (linked from main site course cards)
  useEffect(()=>{
    const params=new URLSearchParams(window.location.search);
    const prog=params.get('program');
    if(prog) setForm(p=> ({...p, training_type: prog}));
  },[]);

  useEffect(()=>{
    Promise.all([
      fetch(`${API}/api/cms/countries/`).then(r=>r.json()).catch(()=>({})),
      fetch(`${API}/api/cms/programs/`).then(r=>r.json()).catch(()=>({})),
      fetch(`${API}/api/cms/regions/`).then(r=>r.json()).catch(()=>({})),
      fetch(`${API}/api/cms/cities/`).then(r=>r.json()).catch(()=>({})),
      fetch(`${API}/api/cms/payment-methods/`).then(r=>r.json()).catch(()=>({})),
    ]).then(([c, p, r, ci, pm])=>{
      setCountries(c.countries||[]);
      setCourses(p.programs||[]);
      setRegionsData(r.regions||[]);
      setCitiesData(ci.cities||[]);
      setPayMethods(pm.methods||[]);
    });
  },[]);

  const filteredRegions = regionsData.filter(r=> r.country===form.nationality);
  const filteredCities = citiesData.filter(c=> c.country===form.nationality && (form.birth_region? c.region===form.birth_region : true));

  useEffect(()=>{
    if(!form.training_type || !courses.length) return;
    const c=courses.find(x=> x.title===form.training_type);
    if(c){
      setForm(p=> ({...p, training_duration: p.training_duration || c.duration || '', cost: p.cost || c.price || ''}));
    }
  },[form.training_type, courses]);

  // Prefill payment amount with the course cost (once per cost — student may edit it for a partial payment)
  const prefilledCost = useRef(null);
  useEffect(()=>{
    if(step===4 && form.cost && prefilledCost.current !== String(form.cost)){
      prefilledCost.current = String(form.cost);
      setPay(p=> ({...p, amount: String(form.cost)}));
    }
  },[step, form.cost]);

  const handleChange=(k,v)=>{ setForm(p=>({...p,[k]:v})); if(errors[k]) setErrors(p=>{const n={...p}; delete n[k]; return n}) };

  // Changing email after verification invalidates it
  useEffect(()=>{ if(otpVerified && form.email !== verifiedEmail){ setOtpVerified(false); setOtpSent(false); setOtpCode(''); setOtpError(''); } },[form.email, otpVerified, verifiedEmail]);
  // Resend countdown
  useEffect(()=>{ if(resendIn <= 0) return; const t=setTimeout(()=> setResendIn(s=> s-1), 1000); return ()=> clearTimeout(t); },[resendIn]);

  const requestOtp=async ()=>{
    setOtpLoading(true); setOtpError('');
    try{
      const res=await fetch(`${API}/api/cms/otp/request/`,{method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({email:form.email})});
      const data=await res.json().catch(()=> ({}));
      if(!res.ok||!data.ok) throw new Error(data.error||'Could not send code.');
      setOtpSent(true); setOtpCode(''); setResendIn(60);
    }catch(err){ setOtpError(err.message||'Could not send code.'); }
    finally{ setOtpLoading(false) }
  };

  const verifyOtp=async ()=>{
    if(!otpCode.trim()){ setOtpError('Enter the 6-digit code.'); return; }
    setOtpLoading(true); setOtpError('');
    try{
      const res=await fetch(`${API}/api/cms/otp/verify/`,{method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({email:form.email, code:otpCode.trim()})});
      const data=await res.json().catch(()=> ({}));
      if(!res.ok||!data.ok) throw new Error(data.error||'Verification failed.');
      setOtpVerified(true); setVerifiedEmail(form.email); setStep(2);
    }catch(err){ setOtpError(err.message||'Verification failed.'); }
    finally{ setOtpLoading(false) }
  };

  const handleContinue1=()=>{ if(!validate(1)) return; if(otpVerified && verifiedEmail===form.email){ setStep(2); } else { requestOtp(); } };
  const handleCheck=(k)=> setForm(p=>({...p,[k]:!p[k]}));
  const handleFile=(e)=>{
    const f=e.target.files?.[0]; if(!f) return;
    if(!/image\/(jpeg|png|webp|gif)/.test(f.type) || f.size>5*1024*1024){ setErrors(p=>({...p, passport_photo: 'Invalid photo — JPG/PNG/WEBP ≤5MB'})); return; }
    setPhotoFile(f); setPhotoPreview(URL.createObjectURL(f));
  };

  const handleProof=(e)=>{
    const f=e.target.files?.[0]; if(!f) return;
    if(!/image\/(jpeg|png|webp|gif)/.test(f.type) || f.size>5*1024*1024){ setErrors(p=>({...p, payment_proof: 'Invalid proof — JPG/PNG/WEBP ≤5MB'})); return; }
    setProofFile(f); setProofPreview(URL.createObjectURL(f));
    setErrors(p=>{const n={...p}; delete n.payment_proof; return n});
  };

  const validatePayment=()=>{
    const ne={};
    if(payChoice!=='now') return ne;
    if(!pay.method) ne.payment_method='Select a payment method';
    if(!pay.payer_phone.trim()) ne.payment_payer_phone='Enter the number you are paying with';
    const amt=parseFloat(pay.amount);
    if(!pay.amount || isNaN(amt) || amt<=0) ne.payment_amount='Enter the amount paid';
    if(!proofFile) ne.payment_proof='Proof of payment is required';
    return ne;
  };

  const validate=(s)=>{
    const map={1:['username','password','confirm_password','surname','other_names','gender','date_of_birth','nationality','address','phone_numbers','email'], 2:['temperament'], 3:['training_type','training_duration','cost']};
    let ok=true; const ne={};
    (map[s]||[]).forEach(k=>{
      if(!form[k]){ ne[k]='Required'; ok=false; }
    });
    if(s===1 && form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)){ ne.email='Invalid email'; ok=false; }
    if(s===1 && form.password!==form.confirm_password){ ne.confirm_password='Passwords do not match'; ok=false; }
    if(s===1 && form.password && form.password.length<8){ ne.password='Min 8 characters'; ok=false; }
    if(s===1 && !photoFile){ ne.passport_photo='Passport photo required'; ok=false; }
    setErrors(ne); return ok;
  };

  const submit=async e=>{
    e.preventDefault();
    if(!validate(1) || !validate(2) || !validate(3)){ setStep(1); return; }
    // final check all steps
    for(let s=1;s<=3;s++) if(!validate(s)){ setStep(s); return; }
    if(!payChoice){ setStep(4); setError('Choose whether you are paying now or will pay later.'); return; }
    const payErrs=validatePayment();
    if(Object.keys(payErrs).length){ setErrors(payErrs); setStep(4); setError(''); return; }
    setSubmitting(true); setError('');
    const fd=new FormData();
    Object.entries(form).forEach(([k,v])=>{
      if(v===''||v===null||v===undefined) return;
      if(typeof v==='boolean') fd.append(k, v?'on':'');
      else fd.append(k, v);
    });
    // Include portal token so backend can mark it used
    const portalToken = localStorage.getItem('portal_token');
    if (portalToken) fd.append('portal_token', portalToken);
    if(photoFile) fd.append('passport_photo', photoFile);
    if(payChoice==='now'){
      fd.append('payment_method', pay.method);
      fd.append('payment_payer_phone', pay.payer_phone.trim());
      fd.append('payment_amount', pay.amount);
      if(pay.reference.trim()) fd.append('payment_reference', pay.reference.trim());
      if(proofFile) fd.append('payment_proof', proofFile);
    }
    try{
      const res=await fetch(`${API}/api/cms/register/`,{method:'POST', body:fd});
      const data=await res.json();
      if(!res.ok||!data.ok){
        const emailErr = data.errors && data.errors.email && data.errors.email[0];
        if(emailErr){ setOtpVerified(false); setOtpSent(false); setStep(1); setError(emailErr); return; }
        throw new Error(JSON.stringify(data.errors||data));
      }
      setSuccess(data);
    }catch(err){
      setError('Failed to submit — '+ (err.message||'try again'));
    }finally{ setSubmitting(false) }
  };

  const esc=(v)=> String(v ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const printRegistration=()=> window.print();
  const downloadRegistration=()=>{
    const rows=[
      ['Reference', success.application_number], ['Student', `${form.surname}, ${form.other_names}`],
      ['Username', form.username], ['Email', form.email], ['Phone', form.phone_numbers],
      ['Gender', form.gender], ['Date of birth', form.date_of_birth], ['Nationality', form.nationality],
      ['Address', form.address], ['Training', form.training_type], ['Duration', form.training_duration],
      ['Cost', form.cost ? `SLe ${form.cost}` : ''],
      ['Payment', success.payment ? `SLe ${success.payment.amount} — ${success.payment.method} (pending verification)` : 'Pay later'],
      ['Submitted', new Date().toLocaleString()],
    ];
    const html=`<!doctype html><html><head><meta charset="utf-8"><title>Registration ${esc(success.application_number)}</title><style>body{font-family:Arial,sans-serif;max-width:640px;margin:32px auto;padding:0 16px;color:#181a1f}h1{font-size:22px;border-bottom:3px solid #f99652;padding-bottom:8px}table{width:100%;border-collapse:collapse;margin-top:16px}td{border:1px solid #e6e8ec;padding:8px 10px;font-size:13px}td:first-child{font-weight:700;background:#fcfcfd;width:180px}</style></head><body><h1>J &amp; J Driving School — Registration</h1><table>${rows.map(([k,v])=>`<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table></body></html>`;
    const blob=new Blob([html],{type:'text/html;charset=utf-8'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    a.href=url; a.download=`JJ-registration-${success.application_number || 'summary'}.html`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=> URL.revokeObjectURL(url), 2000);
  };

  if(success){
    return (
      <div className="print-summary" style={{maxWidth:560, margin:'40px auto', background:'#fff', border:'2px solid #f99652', borderRadius:0, padding:24, textAlign:'center'}}>
        <div style={{width:56,height:56, borderRadius:0, background:'#e8f5ee', color:'#0f5132', display:'grid', placeItems:'center', margin:'0 auto 12px', fontSize:28}}>✓</div>
        <h2 style={{fontFamily:'Fraunces,serif', margin:'0 0 6px'}}>Application submitted!</h2>
        <p>Reference: <code>{success.application_number}</code></p>
        {success.payment && (
          <div style={{background:'#e8f5ee', border:'1px solid #c6e9d6', color:'#0f5132', padding:10, fontSize:13, textAlign:'left', marginBottom:8}}>
            Payment of <strong>SLe {success.payment.amount}</strong> via <strong>{success.payment.method}</strong> recorded — pending verification by the school. Your balance (if any) will show in your student portal.
          </div>
        )}
        {success.payment_error && (
          <div style={{background:'#fef3f2', border:'1px solid #fecdc9', color:'#b42318', padding:10, fontSize:12, textAlign:'left', marginBottom:8}}>
            Note: {success.payment_error} — contact the office if you already paid.
          </div>
        )}
        <p style={{color:'#6b7280', fontSize:13}}>Your account <strong>{form.username}</strong> has been created and is pending review. Once approved you can <a href="/login" style={{color:'#f99652', fontWeight:700}}>login here</a> with the same username and password.</p>
        <div className="no-print" style={{display:'flex', gap:8, justifyContent:'center', flexWrap:'wrap', marginTop:12}}>
          <button className="btn primary" onClick={printRegistration}>Print registration</button>
          <button className="btn" onClick={downloadRegistration}>Download</button>
          <button className="btn" onClick={()=> window.location.reload()}>Register another</button>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      style={{maxWidth:760, margin:'0 auto'}}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
    >
      <div style={{textAlign:'center', marginBottom:16}}>
        <h1 style={{fontFamily:'Fraunces,serif', fontSize:28, margin:'0 0 6px'}}>Student Registration</h1>
        <p style={{color:'#6b7280', margin:0}}>Create your account and apply for a driving program. Already have an account? <a href="/login" style={{color:'#f99652', fontWeight:700}}>Login here</a></p>
        <div style={{display:'flex', gap:8, justifyContent:'center', flexWrap:'wrap', marginTop:12}}>
          <span style={{padding:'6px 10px', borderRadius:0, background: step===1?'#f99652':'#fff', color: step===1?'#fff':'#6b7280', border:'1.5px solid #f99652', fontSize:12, fontWeight:700}}>1. Account & Personal</span>
          <span style={{padding:'6px 10px', borderRadius:0, background: step===2?'#f99652':'#fff', color: step===2?'#fff':'#6b7280', border:'1.5px solid #f99652', fontSize:12, fontWeight:700}}>2. Health</span>
          <span style={{padding:'6px 10px', borderRadius:0, background: step===3?'#f99652':'#fff', color: step===3?'#fff':'#6b7280', border:'1.5px solid #f99652', fontSize:12, fontWeight:700}}>3. Training</span>
          <span style={{padding:'6px 10px', borderRadius:0, background: step===4?'#f99652':'#fff', color: step===4?'#fff':'#6b7280', border:'1.5px solid #f99652', fontSize:12, fontWeight:700}}>4. Payment</span>
        </div>
      </div>

      {error && <div style={{background:'#fef3f2', border:'1px solid #fecdc9', color:'#b42318', padding:10, marginBottom:12, fontSize:12}}>{error}</div>}

      <form onSubmit={submit} noValidate>
      <AnimatePresence mode="wait">
        {step===1 && (
          <motion.div key="reg-step-1" className="card" initial={{opacity:0,x:24}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-24}} transition={{duration:0.28, ease:[0.2,0.8,0.2,1]}}>
            <h3 style={{margin:'0 0 8px'}}>Account</h3>
            <div className="form-grid">
              <label style={{display:'grid', gap:4, fontSize:12, fontWeight:700, textAlign:'left'}}>Username*<input value={form.username} onChange={e=>handleChange('username',e.target.value)} placeholder="jandj_student01" style={{padding:'10px 12px', border:'1.5px solid #f99652', borderRadius:0}} />{errors.username && <small style={{color:'#b42318'}}>{errors.username}</small>}</label>
              <label style={{display:'grid', gap:4, fontSize:12, fontWeight:700, textAlign:'left'}}>Phone*<input value={form.phone_numbers} onChange={e=>handleChange('phone_numbers',e.target.value)} placeholder="+232 76 ..." style={{padding:'10px 12px', border:'1.5px solid #f99652', borderRadius:0}} />{errors.phone_numbers && <small style={{color:'#b42318'}}>{errors.phone_numbers}</small>}</label>
              <label style={{display:'grid', gap:4, fontSize:12, fontWeight:700, textAlign:'left'}}>Password*<input type="password" value={form.password} onChange={e=>handleChange('password',e.target.value)} placeholder="Min 8 chars" style={{padding:'10px 12px', border:'1.5px solid #f99652', borderRadius:0}} />{errors.password && <small style={{color:'#b42318'}}>{errors.password}</small>}</label>
              <label style={{display:'grid', gap:4, fontSize:12, fontWeight:700, textAlign:'left'}}>Confirm Password*<input type="password" value={form.confirm_password} onChange={e=>handleChange('confirm_password',e.target.value)} placeholder="Repeat" style={{padding:'10px 12px', border:'1.5px solid #f99652', borderRadius:0}} />{errors.confirm_password && <small style={{color:'#b42318'}}>{errors.confirm_password}</small>}</label>
            </div>
            <div style={{height:1, background:'#f2f3f5', margin:'16px 0'}} />
            <h3 style={{margin:'0 0 8px'}}>Personal — Passport photo*</h3>
            <div className="form-grid photo-grid" style={{padding:14, border:'1.5px dashed #f99652', borderRadius:0, background:'#fcfcfd'}}>
              <div style={{width:130,height:130, border:'1.5px solid #f99652', borderRadius:0, overflow:'hidden', background:'#fff', display:'grid', placeItems:'center'}}>{photoPreview ? <img src={photoPreview} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : <span style={{fontSize:12,color:'#9aa1b1'}}>No photo</span>}</div>
              <div><p style={{fontSize:11,color:'#6b7280', margin:'0 0 8px'}}>Clear passport-size face photo. JPG/PNG/WEBP ≤5MB. Required.</p><label className="btn primary" style={{cursor:'pointer', borderRadius:0}}>Choose photo<input type="file" accept="image/*" onChange={handleFile} style={{display:'none'}} /></label>{errors.passport_photo && <div style={{color:'#b42318', fontSize:11, marginTop:6}}>{errors.passport_photo}</div>}</div>
            </div>
            <div className="form-grid" style={{marginTop:12}}>
              <label style={{display:'grid', gap:4, fontSize:12, fontWeight:700, textAlign:'left'}}>Surname*<input value={form.surname} onChange={e=>handleChange('surname',e.target.value)} style={{padding:'10px 12px', border:'1.5px solid #f99652', borderRadius:0}} />{errors.surname && <small style={{color:'#b42318'}}>{errors.surname}</small>}</label>
              <label style={{display:'grid', gap:4, fontSize:12, fontWeight:700, textAlign:'left'}}>Other names*<input value={form.other_names} onChange={e=>handleChange('other_names',e.target.value)} style={{padding:'10px 12px', border:'1.5px solid #f99652', borderRadius:0}} />{errors.other_names && <small style={{color:'#b42318'}}>{errors.other_names}</small>}</label>
              <label style={{display:'grid', gap:4, fontSize:12, fontWeight:700, textAlign:'left'}}>Gender*<select value={form.gender} onChange={e=>handleChange('gender',e.target.value)} style={{padding:'10px 12px', border:'1.5px solid #f99652', borderRadius:0}}><option value="">Select</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select>{errors.gender && <small style={{color:'#b42318'}}>{errors.gender}</small>}</label>
              <label style={{display:'grid', gap:4, fontSize:12, fontWeight:700, textAlign:'left'}}>Date of birth*<input type="date" value={form.date_of_birth} onChange={e=>handleChange('date_of_birth',e.target.value)} style={{padding:'10px 12px', border:'1.5px solid #f99652', borderRadius:0}} />{errors.date_of_birth && <small style={{color:'#b42318'}}>{errors.date_of_birth}</small>}</label>
              <label style={{display:'grid', gap:4, fontSize:12, fontWeight:700, textAlign:'left'}}>Nationality*
                <CountrySelect countries={countries} value={form.nationality} onChange={v=>handleChange('nationality',v)} invalid={!!errors.nationality} />
                {errors.nationality && <small style={{color:'#b42318'}}>{errors.nationality}</small>}
              </label>
              <label style={{display:'grid', gap:4, fontSize:12, fontWeight:700, textAlign:'left'}}>Marital status<select value={form.marital_status} onChange={e=>handleChange('marital_status',e.target.value)} style={{padding:'10px 12px', border:'1.5px solid #f99652', borderRadius:0}}><option value="">Select</option><option>Single</option><option>Married</option><option>Separated</option><option>Divorced</option><option>Widowed</option></select></label>
              <label style={{display:'grid', gap:4, fontSize:12, fontWeight:700, textAlign:'left'}}>Region<select value={form.birth_region} onChange={e=>handleChange('birth_region',e.target.value)} style={{padding:'10px 12px', border:'1.5px solid #f99652', borderRadius:0}}><option value="">Select</option>{filteredRegions.map(r=> <option key={r.name} value={r.name}>{r.name}</option>)}</select></label>
              <label style={{display:'grid', gap:4, fontSize:12, fontWeight:700, textAlign:'left'}}>City<select value={form.birth_city} onChange={e=>handleChange('birth_city',e.target.value)} style={{padding:'10px 12px', border:'1.5px solid #f99652', borderRadius:0}}><option value="">Select</option>{filteredCities.map(c=> <option key={c.name} value={c.name}>{c.name}</option>)}</select></label>
              <label style={{display:'grid', gap:4, fontSize:12, fontWeight:700, textAlign:'left', gridColumn:'1 / -1'}}>Address*<textarea value={form.address} onChange={e=>handleChange('address',e.target.value)} rows={2} style={{padding:'10px 12px', border:'1.5px solid #f99652', borderRadius:0}} />{errors.address && <small style={{color:'#b42318'}}>{errors.address}</small>}</label>
              <label style={{display:'grid', gap:4, fontSize:12, fontWeight:700, textAlign:'left'}}>Email*<input type="email" value={form.email} onChange={e=>handleChange('email',e.target.value)} placeholder="student@example.com" style={{padding:'10px 12px', border:'1.5px solid #f99652', borderRadius:0}} />{errors.email && <small style={{color:'#b42318'}}>{errors.email}</small>}</label>
              <label style={{display:'grid', gap:4, fontSize:12, fontWeight:700, textAlign:'left'}}>Occupation<input value={form.occupation} onChange={e=>handleChange('occupation',e.target.value)} style={{padding:'10px 12px', border:'1.5px solid #f99652', borderRadius:0}} /></label>
            </div>
            {otpSent && !otpVerified && (
              <div style={{marginTop:12, padding:14, border:'1.5px solid #f99652', borderRadius:0, background:'#fff7ed'}}>
                <h4 style={{margin:'0 0 4px', fontSize:13}}>Verify your email</h4>
                <p style={{margin:'0 0 8px', fontSize:12, color:'#6b7280'}}>We sent a 6-digit code to <strong>{form.email}</strong>. Enter it to continue.</p>
                <div style={{display:'flex', gap:8, flexWrap:'wrap'}}>
                  <input value={otpCode} onChange={e=> setOtpCode(e.target.value.replace(/\D/g,'').slice(0,6))} placeholder="6-digit code" inputMode="numeric" maxLength={6} style={{flex:1, minWidth:140, padding:'10px 12px', border:'1.5px solid #f99652', borderRadius:0, letterSpacing:4, fontWeight:800}} />
                  <button type="button" className="btn primary" onClick={verifyOtp} disabled={otpLoading} style={{borderRadius:0}}>{otpLoading?'Verifying…':'Verify'}</button>
                </div>
                {otpError && <div style={{color:'#b42318', fontSize:11, marginTop:6}}>{otpError}</div>}
                <div style={{marginTop:8, fontSize:11, color:'#6b7280'}}>
                  {resendIn > 0 ? `Resend code in ${resendIn}s` : <button type="button" onClick={requestOtp} disabled={otpLoading} style={{background:'none', border:'none', color:'#f99652', fontWeight:700, cursor:'pointer', padding:0}}>Resend code</button>}
                  {' '}• <button type="button" onClick={()=>{ setOtpSent(false); setOtpCode(''); setOtpError(''); }} style={{background:'none', border:'none', color:'#6b7280', cursor:'pointer', padding:0, textDecoration:'underline'}}>Change email</button>
                </div>
              </div>
            )}
            {otpVerified && verifiedEmail===form.email && (
              <div style={{marginTop:12, padding:'8px 12px', background:'#e8f5ee', border:'1px solid #c6e9d6', color:'#0f5132', fontSize:12, fontWeight:700}}>✓ {form.email} verified — you may continue.</div>
            )}
            <div style={{display:'flex', justifyContent:'flex-end', marginTop:12}}><button type="button" className="btn primary" onClick={handleContinue1} style={{borderRadius:0}}>Continue →</button></div>
          </motion.div>
        )}
        {step===2 && (
          <motion.div key="reg-step-2" className="card" initial={{opacity:0,x:24}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-24}} transition={{duration:0.28, ease:[0.2,0.8,0.2,1]}}>
            <h3>Health & Character</h3>
            {['eye_problem','mental_illness','severe_illness'].map(k=> <label key={k} style={{display:'flex', gap:8, padding:'8px 10px', border:'1.5px solid #f99652', borderRadius:0, marginBottom:6, background: form[k]?'#fff7ed':'#fff'}}><input type="checkbox" checked={form[k]} onChange={()=>handleCheck(k)} /> <span style={{fontSize:13}}>{k.replace(/_/g,' ')}</span></label>)}
            <label style={{display:'grid', gap:4, fontSize:12, fontWeight:700, textAlign:'left', marginTop:8}}>Temperament<input value={form.temperament} onChange={e=>handleChange('temperament',e.target.value)} style={{padding:'10px 12px', border:'1.5px solid #f99652', borderRadius:0}} /></label>
            <label style={{display:'grid', gap:4, fontSize:12, fontWeight:700, textAlign:'left'}}>Health explanation<textarea value={form.health_explanation} onChange={e=>handleChange('health_explanation',e.target.value)} rows={2} style={{padding:'10px 12px', border:'1.5px solid #f99652', borderRadius:0}} /></label>
            <div style={{marginTop:8}}>{['invited_to_police','arrested_by_police','detained','charged_with_offence','jailed'].map(k=> <label key={k} style={{display:'flex', gap:8, padding:'8px 10px', border:'1.5px solid #f99652', borderRadius:0, marginBottom:6, background: form[k]?'#fff7ed':'#fff'}}><input type="checkbox" checked={form[k]} onChange={()=>handleCheck(k)} /> <span style={{fontSize:13}}>{k.replace(/_/g,' ')}</span></label>)}</div>
            <div style={{display:'flex', justifyContent:'space-between', marginTop:12}}><button type="button" className="btn" onClick={()=>setStep(1)} style={{borderRadius:0}}>Back</button><button type="button" className="btn primary" onClick={()=> validate(2) && setStep(3)} style={{borderRadius:0}}>Continue →</button></div>
          </motion.div>
        )}
        {step===3 && (
          <motion.div key="reg-step-3" className="card" initial={{opacity:0,x:24}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-24}} transition={{duration:0.28, ease:[0.2,0.8,0.2,1]}}>
            <h3>Training</h3>
            <div className="form-grid">
              <label style={{display:'grid', gap:4, fontSize:12, fontWeight:700, textAlign:'left'}}>Training type*<select value={form.training_type} onChange={e=>handleChange('training_type',e.target.value)} style={{padding:'10px 12px', border:'1.5px solid #f99652', borderRadius:0}}><option value="">Select</option>{courses.map(c=> <option key={c.title} value={c.title}>{c.title}</option>)}</select>{errors.training_type && <small style={{color:'#b42318'}}>{errors.training_type}</small>}</label>
              <label style={{display:'grid', gap:4, fontSize:12, fontWeight:700, textAlign:'left'}}>Duration*<select value={form.training_duration} onChange={e=>handleChange('training_duration',e.target.value)} style={{padding:'10px 12px', border:'1.5px solid #f99652', borderRadius:0}}><option value="">Select</option>{[...new Set(courses.map(c=>c.duration))].filter(Boolean).map(d=> <option key={d} value={d}>{d}</option>)}</select>{errors.training_duration && <small style={{color:'#b42318'}}>{errors.training_duration}</small>}</label>
              <label style={{display:'grid', gap:4, fontSize:12, fontWeight:700, textAlign:'left'}}>Cost*<select value={form.cost} onChange={e=>handleChange('cost',e.target.value)} style={{padding:'10px 12px', border:'1.5px solid #f99652', borderRadius:0}}><option value="">Select</option>{[...new Set(courses.map(c=>c.price))].filter(Boolean).map(p=> <option key={p} value={p}>SLe {p}</option>)}</select>{errors.cost && <small style={{color:'#b42318'}}>{errors.cost}</small>}</label>
              <label style={{display:'grid', gap:4, fontSize:12, fontWeight:700, textAlign:'left'}}>Applicant choice<input value={form.applicant_choice} onChange={e=>handleChange('applicant_choice',e.target.value)} style={{padding:'10px 12px', border:'1.5px solid #f99652', borderRadius:0}} /></label>
            </div>
            <label style={{display:'flex', gap:8, marginTop:8, padding:'8px 10px', border:'1.5px solid #f99652', borderRadius:0}}><input type="checkbox" checked={form.driven_before} onChange={()=>handleCheck('driven_before')} /> <span style={{fontSize:13}}>Has driven before</span></label>
            <div style={{display:'flex', justifyContent:'space-between', marginTop:12}}><button type="button" className="btn" onClick={()=>setStep(2)} style={{borderRadius:0}}>Back</button><button type="button" className="btn primary" onClick={()=> validate(3) && setStep(4)} style={{borderRadius:0}}>Continue →</button></div>
            <p style={{fontSize:11, color:'#6b7280', marginTop:8}}>Course booking is linked to <a href="https://studentportal.jandjdrivingschool.org" style={{color:'#f99652'}}>studentportal.jandjdrivingschool.org</a> — after submit you’ll be redirected there.</p>
          </motion.div>
        )}
        {step===4 && (
          <motion.div key="reg-step-4" className="card" initial={{opacity:0,x:24}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-24}} transition={{duration:0.28, ease:[0.2,0.8,0.2,1]}}>
            <h3 style={{margin:'0 0 6px'}}>Payment</h3>
            <div style={{display:'flex', gap:8, flexWrap:'wrap', alignItems:'center', padding:'10px 12px', border:'1.5px solid #f2f3f5', background:'#fcfcfd', fontSize:13, marginBottom:12}}>
              <strong>{form.training_type || 'Selected course'}</strong>
              <span style={{color:'#6b7280'}}>•</span>
              <span>Course cost: <strong style={{color:'#964905'}}>SLe {form.cost || '—'}</strong></span>
            </div>

            {payMethods.length>0 && !payChoice && (
              <div>
                <p style={{fontSize:13, margin:'0 0 8px'}}>Would you like to pay now? You may pay part of the cost — any balance stays visible in your student portal.</p>
                <div className="form-grid" style={{gridTemplateColumns:'repeat(2,minmax(0,1fr))'}}>
                  <button type="button" className="btn primary" onClick={()=>{ setPayChoice('now'); setErrors({}); }} style={{borderRadius:0, padding:'14px 12px'}}>
                    Pay now
                  </button>
                  <button type="button" className="btn" onClick={()=>{ setPayChoice('later'); setErrors({}); }} style={{borderRadius:0, padding:'14px 12px'}}>
                    I’ll pay later
                  </button>
                </div>
              </div>
            )}

            {payChoice==='later' && (
              <div style={{padding:'12px 14px', border:'1.5px dashed #f99652', background:'#fff7ed', fontSize:13}}>
                <p style={{margin:'0 0 6px'}}><strong>Pay later</strong> — you can submit your application now and pay at our office or by mobile money afterwards. Track your balance in your student portal after approval.</p>
                <button type="button" onClick={()=>setPayChoice('')} style={{background:'none', border:'none', color:'#f99652', fontWeight:700, cursor:'pointer', padding:0, fontSize:12}}>← Actually I want to pay now</button>
              </div>
            )}

            {payChoice==='now' && (
              <div>
                <p style={{fontSize:13, margin:'0 0 8px'}}><strong>1. Choose payment method</strong></p>
                <div className="form-grid" style={{gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))', marginBottom:10}}>
                  {payMethods.map(m=>{
                    const active = pay.method===m.code;
                    return (
                      <button type="button" key={m.id} onClick={()=>setPay(p=>({...p, method:m.code}))}
                        aria-pressed={active}
                        style={{display:'flex', gap:10, alignItems:'center', textAlign:'left', padding:12, cursor:'pointer',
                          border: active?'2px solid #f99652':'1.5px solid #e6e8ec', background: active?'#fff7ed':'#fff', borderRadius:0}}>
                        {m.logo
                          ? <img src={m.logo} alt="" style={{width:38, height:38, objectFit:'contain', flexShrink:0}} />
                          : <span className="material-icons" style={{fontSize:26, color:'#964905', flexShrink:0}}>phone_iphone</span>}
                        <span style={{fontSize:13, fontWeight:700}}>{m.name}</span>
                      </button>
                    );
                  })}
                </div>
                {errors.payment_method && <div style={{color:'#b42318', fontSize:11, margin:'-6px 0 8px'}}>{errors.payment_method}</div>}

                {(()=>{
                  const sel = payMethods.find(m=> m.code===pay.method);
                  if(!sel) return null;
                  const costNum = parseFloat(form.cost)||0;
                  const amtNum = parseFloat(pay.amount)||0;
                  const balance = Math.max(costNum - amtNum, 0);
                  return (
                    <div style={{border:'1.5px solid #f99652', background:'#fff7ed', padding:14, marginTop:4}}>
                      <p style={{margin:'0 0 8px', fontSize:13}}>2. Pay to <strong style={{fontSize:15, color:'#964905'}}>{sel.pay_number || '—'}</strong>{sel.pay_name ? <> ({sel.pay_name})</> : null} with {sel.name}</p>
                      {sel.photo && <img src={sel.photo} alt={`How to pay with ${sel.name}`} style={{width:'100%', maxHeight:220, objectFit:'contain', background:'#fff', border:'1.5px solid #f2f3f5', marginBottom:10}} />}
                      {sel.instructions && <p style={{fontSize:12, color:'#6b7280', margin:'0 0 10px', whiteSpace:'pre-line'}}>{sel.instructions}</p>}
                      <div className="form-grid">
                        <label style={{display:'grid', gap:4, fontSize:12, fontWeight:700, textAlign:'left'}}>Number you are paying with*<input value={pay.payer_phone} onChange={e=>setPay(p=>({...p, payer_phone:e.target.value}))} placeholder="+232 76 ..." style={{padding:'10px 12px', border:'1.5px solid #f99652', borderRadius:0}} />{errors.payment_payer_phone && <small style={{color:'#b42318'}}>{errors.payment_payer_phone}</small>}</label>
                        <label style={{display:'grid', gap:4, fontSize:12, fontWeight:700, textAlign:'left'}}>Amount paid* (SLe)<input inputMode="decimal" value={pay.amount} onChange={e=>setPay(p=>({...p, amount:e.target.value}))} placeholder="e.g. 750" style={{padding:'10px 12px', border:'1.5px solid #f99652', borderRadius:0}} />{errors.payment_amount ? <small style={{color:'#b42318'}}>{errors.payment_amount}</small> : <small style={{color:'#6b7280', fontWeight:400}}>Partial payment allowed</small>}</label>
                        <label style={{display:'grid', gap:4, fontSize:12, fontWeight:700, textAlign:'left'}}>Transaction reference<input value={pay.reference} onChange={e=>setPay(p=>({...p, reference:e.target.value}))} placeholder="Optional pay reference" style={{padding:'10px 12px', border:'1.5px solid #f99652', borderRadius:0}} /></label>
                      </div>
                      {costNum>0 && (
                        <div style={{display:'flex', gap:16, flexWrap:'wrap', fontSize:12, margin:'10px 0', padding:'8px 10px', background:'#fff', border:'1.5px solid #f2f3f5'}}>
                          <span>Paying: <strong style={{color:'#0f5132'}}>SLe {amtNum||0}</strong></span>
                          <span>Balance after: <strong style={{color: balance>0?'#b42318':'#0f5132'}}>SLe {balance}</strong></span>
                        </div>
                      )}
                      <div style={{padding:'10px 12px', border:'1.5px dashed #f99652', background:'#fff', fontSize:12}}>
                        <strong style={{display:'block', marginBottom:6}}>3. Proof of payment*</strong>
                        {proofPreview
                          ? <div style={{display:'flex', gap:10, alignItems:'center', flexWrap:'wrap'}}>
                              <img src={proofPreview} alt="Proof of payment" style={{width:84, height:84, objectFit:'cover', border:'1.5px solid #f99652'}} />
                              <label className="btn" style={{cursor:'pointer', borderRadius:0}}>Replace<input type="file" accept="image/*" onChange={handleProof} style={{display:'none'}} /></label>
                            </div>
                          : <label className="btn primary" style={{cursor:'pointer', borderRadius:0}}>Upload screenshot / receipt<input type="file" accept="image/*" onChange={handleProof} style={{display:'none'}} /></label>}
                        {errors.payment_proof && <div style={{color:'#b42318', fontSize:11, marginTop:6}}>{errors.payment_proof}</div>}
                      </div>
                      <button type="button" onClick={()=>{ setPayChoice(''); setPay({ method:'', payer_phone:'', amount: form.cost ? String(form.cost) : '', reference:'' }); setProofFile(null); setProofPreview(null); setErrors({}); }}
                        style={{background:'none', border:'none', color:'#964905', fontWeight:700, cursor:'pointer', padding:0, fontSize:12, marginTop:10}}>← Back to payment choice</button>
                    </div>
                  );
                })()}
              </div>
            )}

            {!payMethods.length && (
              <div style={{padding:'12px 14px', border:'1.5px dashed #e6e8ec', background:'#fcfcfd', fontSize:13, color:'#6b7280'}}>
                Mobile money payment options are being configured — submit now and pay at our office or after your portal account is approved.
              </div>
            )}

            <div style={{display:'flex', justifyContent:'space-between', marginTop:14, gap:8, flexWrap:'wrap'}}>
              <button type="button" className="btn" onClick={()=>setStep(3)} style={{borderRadius:0}}>Back</button>
              <button type="submit" className="btn primary" disabled={submitting} style={{borderRadius:0}}>
                {submitting ? 'Submitting…' : (payChoice==='now' ? 'Submit & send payment' : 'Submit Application')}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      </form>
    </motion.div>
  );
}
