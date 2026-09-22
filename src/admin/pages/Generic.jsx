import { useOutletContext } from 'react-router-dom'
import Topbar from '../components/Topbar'

export default function Generic({ title, subtitle, model, desc, iframe }) {
  const { setOpen } = useOutletContext()
  return (
    <>
      <Topbar title={title} subtitle={subtitle} onMenu={()=>setOpen(v=>!v)} />
      <div className="admin-content">
        <div className="admin-card">
          <div className="admin-card-header">
            <div>
              <h2>{title}</h2>
              <p>{model ? `Model: ${model}` : ''} {desc}</p>
            </div>
            <a href="/django-admin/" className="admin-btn" style={{ textDecoration:'none' }}>Open Django Admin</a>
          </div>
          <div className="admin-card-body">
            <div style={{ background:'#fff7ed', border:'1px solid #ffd7b8', borderRadius:10, padding:12, fontSize:13, color:'#7c2d12', marginBottom:12 }}>
              This section is fully managed in <strong>Django Admin</strong>. The React Admin mirrors it for preview & quick actions. Full CRUD via REST is ready to wire once authenticated APIs are exposed.
            </div>
            {iframe ? (
              <div style={{ border:'1px solid #e6e8ec', borderRadius:12, overflow:'hidden', height: 420 }}>
                <iframe title={title} src={iframe} style={{ width:'100%', height:'100%', border:0 }} />
              </div>
            ) : (
              <div style={{ display:'grid', gap:10 }}>
                <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
                  <a href="/django-admin/" className="admin-btn primary" style={{ textDecoration:'none' }}>Go to Django Admin</a>
                  <a href="/api/cms/programs/" target="_blank" rel="noreferrer" className="admin-btn" style={{ textDecoration:'none' }}>View Public JSON</a>
                </div>
                <ul style={{ fontSize:13, color:'#475467', lineHeight:1.7 }}>
                  <li>Use inlines for related items (e.g., Gallery items under Gallery Hero)</li>
                  <li>Image uploads & ordering (drag handle via <code>order</code> field)</li>
                  <li>Visibility toggles (<code>is_active</code>) control public API</li>
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}