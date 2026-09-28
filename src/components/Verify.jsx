import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import logo from '../assets/logo.jpeg'
import './Verify.css'

const API_BASE = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')

export default function Verify(){
  const { applicationNumber } = useParams()
  const [state, setState] = useState({ loading:true, data:null, error:'' })

  useEffect(()=>{
    let alive = true
    setState({ loading:true, data:null, error:'' })
    fetch(`${API_BASE}/api/cms/verify/${encodeURIComponent(applicationNumber || '')}/`)
      .then(async r=>{
        const d = await r.json().catch(()=> ({}))
        if(!r.ok) throw new Error(d.error || 'Verification failed.')
        return d
      })
      .then(d=>{ if(alive) setState({ loading:false, data:d, error:'' }) })
      .catch(e=>{ if(alive) setState({ loading:false, data:null, error:e.message || 'Verification failed.' }) })
    return ()=>{ alive = false }
  }, [applicationNumber])

  const { loading, data, error } = state
  const valid = !!(data && data.valid)

  return (
    <div className="verify-page">
      <div className="verify-shell">
        <div className="verify-brand">
          <img src={logo} alt="J & J Driving School" />
          <div><strong>J &amp; J Driving School</strong><span>Student credential verification</span></div>
        </div>

        {loading && (
          <div className="verify-card verify-loading" aria-busy="true">
            <span className="loader-spinner" aria-hidden="true" />
            <p>Verifying credential…</p>
          </div>
        )}

        {!loading && (error || (data && !data.valid)) && (
          <div className="verify-card verify-invalid">
            <div className="verify-seal invalid"><span className="material-icons">cancel</span></div>
            <h1>Credential not valid</h1>
            <p>{error || data?.message || 'No valid credential found for this ID.'}</p>
            <p className="verify-id">ID: <code>{applicationNumber}</code></p>
            <Link className="verify-btn" to="/">Back to homepage</Link>
          </div>
        )}

        {!loading && valid && (
          <div className="verify-card verify-valid">
            <div className="verify-seal valid"><span className="material-icons">verified</span></div>
            <h1>Verified student</h1>
            <p className="verify-sub">This identity card is genuine and currently valid.</p>
            <div className="verify-idrow">
              {data.photo
                ? <img className="verify-photo" src={data.photo} alt="" />
                : <div className="verify-photo verify-photo-ph">{(data.full_name || 'J')[0].toUpperCase()}</div>}
              <div className="verify-who">
                <strong>{data.full_name}</strong>
                <span>ID: <code>{data.application_number}</code></span>
                <span className="verify-pill">Approved • Valid thru {data.valid_thru}</span>
              </div>
            </div>
            <dl className="verify-grid">
              <div><dt>Course</dt><dd>{data.training_type || '—'}</dd></div>
              <div><dt>Duration</dt><dd>{data.training_duration || '—'}</dd></div>
              <div><dt>Phone</dt><dd>{data.phone || '—'}</dd></div>
              <div><dt>Province</dt><dd>{data.province || '—'}{data.city ? ` • ${data.city}` : ''}</dd></div>
              <div className="span"><dt>Address</dt><dd>{data.address || '—'}</dd></div>
            </dl>
            <Link className="verify-btn" to="/">Back to homepage</Link>
          </div>
        )}
      </div>
    </div>
  )
}
