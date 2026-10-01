import { useEffect, useRef, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { motion } from 'framer-motion'
import Topbar from '../components/Topbar'
import { Badge } from '../components/DataTable'
import AdminModal from '../components/AdminModal'
import FeedbackModal from '../components/FeedbackModal'
import { PageMotion } from '../components/Motion'
import { api, uploadWithProgress } from '../api/client'
import CertificateDoc, { CERT_W, CERT_H } from '../components/CertificateDoc'

function fmtDate(iso) {
  if (!iso) return '—'
  try { return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) } catch { return iso }
}

const EMPTY_TEMPLATE = {
  eyebrow: 'J & J DRIVING SCHOOL',
  title: 'Certificate of Completion',
  subtitle: 'This is to certify that',
  body_text: '{name} has successfully completed the {course} programme ({duration}) of the J & J Driving School curriculum, demonstrating the skill, knowledge and road-craft required to drive with confidence and arrive with purpose.',
  course_label: 'Programme',
  duration_label: 'Duration',
  date_label: 'Date of completion',
  number_label: 'Certificate No.',
  signatory_name: 'The Management',
  signatory_title: 'J & J Driving School',
  primary_color: '#0f1115',
  accent_color: '#f99652',
  background_color: '#fffdf9',
  border_style: 'classic',
  show_seal: true,
  footer_text: 'Drive with confidence. Arrive with purpose. • Freetown, Sierra Leone',
  signature: null,
  logo: null,
}

export default function Certificates() {
  const { setOpen } = useOutletContext()
  const [certs, setCerts] = useState([])
  const [eligible, setEligible] = useState([])
  const [tpl, setTpl] = useState(EMPTY_TEMPLATE)
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const [preview, setPreview] = useState(null)       // certificate to preview
  const [showDesigner, setShowDesigner] = useState(false)
  const [designer, setDesigner] = useState(EMPTY_TEMPLATE)
  const [sigFile, setSigFile] = useState(null)
  const [logoFile, setLogoFile] = useState(null)
  const [sigPreview, setSigPreview] = useState(null)
  const [logoPreview, setLogoPreview] = useState(null)
  const [showCreate, setShowCreate] = useState(false)
  const [createFor, setCreateFor] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(null)

  const [saving, setSaving] = useState(false)
  const [progress, setProgress] = useState(0)
  const [feedback, setFeedback] = useState({ open: false, type: 'success', title: '', message: '' })
  const [exporting, setExporting] = useState(false)
  const captureRef = useRef(null)

  const flash = (type, title, message) => setFeedback({ open: true, type, title, message })

  const load = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (statusFilter !== 'all') params.set('status', statusFilter)
      if (q) params.set('q', q)
      const [cData, tData] = await Promise.all([
        api.get(`/api/admin/cms/certificates/?${params}`),
        api.get('/api/admin/cms/certificate-template/'),
      ])
      if (cData?.ok) { setCerts(cData.items || []); setEligible(cData.eligible || []) }
      if (tData?.ok && tData.item) setTpl(tData.item)
    } catch (err) {
      flash('error', 'Load failed', err.message || 'Login as staff to manage certificates.')
    } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-line */ }, [statusFilter])

  const search = async () => {
    try {
      const params = new URLSearchParams()
      if (statusFilter !== 'all') params.set('status', statusFilter)
      if (q) params.set('q', q)
      const cData = await api.get(`/api/admin/cms/certificates/?${params}`)
      if (cData?.ok) setCerts(cData.items || [])
    } catch { /* keep list */ }
  }
  useEffect(() => {
    const t = setTimeout(search, 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  const scan = async () => {
    setSaving(true)
    try {
      const res = await api.post('/api/admin/cms/certificates/?scan=1', {})
      flash('success', 'Auto-generation complete', `${res.created || 0} new certificate(s) generated for finished students.`)
      await load()
    } catch (err) {
      flash('error', 'Scan failed', err.message || 'Could not scan students.')
    } finally { setSaving(false) }
  }

  const assign = async (cert) => {
    setSaving(true)
    try {
      const res = await api.patch(`/api/admin/cms/certificates/${cert.id}/`, { status: 'assigned' })
      flash('success', 'Certificate published', `${cert.certificate_number} assigned to ${cert.student_name}${cert.email ? ` — email sent to ${cert.email}` : ''}.`)
      if (preview?.id === cert.id) setPreview(res.item)
      await load()
    } catch (err) {
      flash('error', 'Assign failed', err.message || 'Could not assign certificate.')
    } finally { setSaving(false) }
  }

  const unassign = async (cert) => {
    setSaving(true)
    try {
      await api.patch(`/api/admin/cms/certificates/${cert.id}/`, { status: 'generated' })
      flash('success', 'Certificate unpublished', `${cert.certificate_number} is now hidden from print/download on the portal.`)
      if (preview?.id === cert.id) setPreview({ ...cert, status: 'generated' })
      await load()
    } catch (err) {
      flash('error', 'Update failed', err.message || 'Could not update certificate.')
    } finally { setSaving(false) }
  }

  const createForStudent = async (e) => {
    e.preventDefault()
    if (!createFor) { flash('error', 'Choose a student', 'Select a finished student to issue a certificate for.'); return }
    setSaving(true)
    try {
      const res = await api.post('/api/admin/cms/certificates/', { student_id: Number(createFor) })
      flash('success', 'Certificate created', `${res.item?.certificate_number} generated. Assign it to let the student print/download.`)
      setShowCreate(false); setCreateFor('')
      await load()
    } catch (err) {
      flash('error', 'Create failed', err.message || 'Could not create certificate.')
    } finally { setSaving(false) }
  }

  const removeCert = async () => {
    setSaving(true)
    try {
      await api.del(`/api/admin/cms/certificates/${confirmDelete}/`)
      flash('success', 'Deleted', 'Certificate deleted.')
      setConfirmDelete(null)
      await load()
    } catch (err) {
      flash('error', 'Delete failed', err.message || 'Could not delete.')
    } finally { setSaving(false) }
  }

  // ── Template designer ──
  const openDesigner = () => {
    setDesigner({ ...EMPTY_TEMPLATE, ...tpl })
    setSigPreview(tpl.signature || null)
    setLogoPreview(tpl.logo || null)
    setSigFile(null); setLogoFile(null)
    setShowDesigner(true)
  }

  const saveDesigner = async (e) => {
    e.preventDefault()
    setSaving(true); setProgress(0)
    try {
      const fd = new FormData()
      Object.entries(designer).forEach(([k, v]) => {
        if (k === 'signature' || k === 'logo') return
        if (v !== null && v !== undefined) fd.append(k, String(v))
      })
      fd.append('show_seal', designer.show_seal ? 'true' : 'false')
      if (sigFile) fd.append('signature', sigFile)
      if (logoFile) fd.append('logo', logoFile)
      const res = await uploadWithProgress('/api/admin/cms/certificate-template/', fd, setProgress, 'POST')
      if (res?.item) setTpl(res.item)
      flash('success', 'Design saved', 'Certificate template updated — live for all certificates.')
      setShowDesigner(false)
    } catch (err) {
      flash('error', 'Save failed', err.message || 'Could not save design.')
    } finally { setSaving(false); setProgress(0) }
  }

  const pickFile = (kind) => (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    if (!/image\/(jpeg|png|webp|svg\+xml|gif)/.test(f.type)) { flash('error', 'Invalid file', 'Use JPG, PNG, WEBP or SVG.'); return }
    if (f.size > 5 * 1024 * 1024) { flash('error', 'Too large', 'Max 5 MB.'); return }
    const url = URL.createObjectURL(f)
    if (kind === 'sig') { setSigFile(f); setSigPreview(url); setDesigner(d => ({ ...d, signature: url })) }
    else { setLogoFile(f); setLogoPreview(url); setDesigner(d => ({ ...d, logo: url })) }
  }

  // ── PDF export + print (html2canvas → jsPDF, A4 landscape) ──
  const exportPdf = async (cert) => {
    setExporting(true)
    try {
      await document.fonts.ready
      const stage = captureRef.current
      const node = stage?.querySelector('[data-capture]') || stage
      if (!node) throw new Error('Preview not rendered')
      const html2canvas = (await import('html2canvas')).default
      const canvas = await html2canvas(node, { scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false })
      const img = canvas.toDataURL('image/png')
      const { jsPDF } = await import('jspdf')
      const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape', compress: true })
      pdf.addImage(img, 'PNG', 0, 0, 297, 210)
      pdf.save(`J-J-Certificate-${cert.certificate_number || cert.id}.pdf`)
      flash('success', 'PDF downloaded', 'Certificate saved as PDF.')
    } catch (err) {
      flash('error', 'Export failed', err.message || 'Could not render PDF.')
    } finally { setExporting(false) }
  }

  const printCert = (cert) => {
    const stage = captureRef.current?.querySelector('[data-capture]') || captureRef.current
    const node = stage?.firstElementChild || stage
    if (!node) return
    const w = window.open('', '_blank')
    if (!w) { flash('error', 'Popup blocked', 'Allow popups to print.'); return }
    const html = `<!doctype html><html><head><title>${cert.certificate_number}</title>
      <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Public+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
      <style>@page{size:A4 landscape;margin:0}body{margin:0;background:#eee;display:grid;place-items:center}
      img{max-width:100%}</style></head>
      <body>${node.outerHTML}
      <script>window.onload=()=>{setTimeout(()=>{window.print();window.close()},500)}<\/script></body></html>`
    w.document.write(html); w.document.close()
  }

  const assigned = certs.filter(c => c.status === 'assigned').length
  const generated = certs.filter(c => c.status === 'generated').length

  const tableCert = preview || {}
  const activeTpl = preview ? (preview.template || tpl) : tpl

  return (
    <>
      <Topbar title="Certificates" subtitle="Auto-generated when a course finishes — assign to unlock student print/download" onMenu={() => setOpen(v => !v)} actions={
        <>
          <button className="admin-btn" onClick={openDesigner} style={{ borderRadius: 0, border: '1.5px solid #e6e8ec' }}>
            <span className="material-icons" style={{ fontSize: 18 }}>palette</span> Design
          </button>
          <button className="admin-btn" onClick={() => setShowCreate(true)} style={{ borderRadius: 0, border: '1.5px solid #e6e8ec' }}>
            <span className="material-icons" style={{ fontSize: 18 }}>note_add</span> Issue manually
          </button>
          <button className="admin-primary-btn" onClick={scan} disabled={saving} style={{ borderRadius: 0, border: '1.5px solid #f99652' }}>
            <span className="material-icons" style={{ fontSize: 18 }}>{saving ? 'progress_activity' : 'auto_awesome'}</span>
            {saving ? 'Scanning…' : 'Auto-generate'}
          </button>
        </>
      } />
      <PageMotion className="admin-content">
        {/* stats */}
        <div className="admin-stats-grid" style={{ gridTemplateColumns: 'repeat(4,1fr)' }}>
          <div className="admin-stat-card">
            <div className="admin-stat-head"><span className="admin-stat-label">Certificates</span><span className="admin-stat-icon" style={{ background: '#f99652' }}><span className="material-icons" style={{ fontSize: 18 }}>workspace_premium</span></span></div>
            <div className="admin-stat-value">{certs.length}</div>
            <div style={{ fontSize: 11, color: '#9aa1b1' }}>all time</div>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-head"><span className="admin-stat-label">Awaiting publish</span><span className="admin-stat-icon" style={{ background: '#964905' }}><span className="material-icons" style={{ fontSize: 18 }}>hourglass_bottom</span></span></div>
            <div className="admin-stat-value">{generated}</div>
            <div style={{ fontSize: 11, color: '#9aa1b1' }}>students see a faded preview</div>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-head"><span className="admin-stat-label">Published</span><span className="admin-stat-icon" style={{ background: '#0f5132' }}><span className="material-icons" style={{ fontSize: 18 }}>check_circle</span></span></div>
            <div className="admin-stat-value">{assigned}</div>
            <div style={{ fontSize: 11, color: '#9aa1b1' }}>printable + emailed</div>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-head"><span className="admin-stat-label">Finished, no cert</span><span className="admin-stat-icon" style={{ background: '#554339' }}><span className="material-icons" style={{ fontSize: 18 }}>person_search</span></span></div>
            <div className="admin-stat-value">{eligible.length}</div>
            <div style={{ fontSize: 11, color: '#9aa1b1' }}>ready to issue</div>
          </div>
        </div>

        {/* toolbar */}
        <div className="admin-card" style={{ marginBottom: 12 }}>
          <div className="admin-card-body" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <label className="admin-search" style={{ minWidth: 260 }}>
              <span className="material-icons" style={{ fontSize: 18, color: '#9aa1b1' }}>search</span>
              <input placeholder="Search name, certificate no., application…" value={q} onChange={e => setQ(e.target.value)} />
            </label>
            <select className="admin-filter" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option value="all">All statuses</option>
              <option value="generated">Generated (faded)</option>
              <option value="assigned">Assigned (published)</option>
            </select>
            <span style={{ marginLeft: 'auto', fontSize: 11, color: '#9aa1b1' }}>
              Duration rule: enrollment + N weeks, or all lessons completed • auto-scans on load
            </span>
          </div>
        </div>

        {/* table */}
        <div className="admin-card">
          <div className="admin-card-header">
            <div><h2>Certificates — {certs.length}</h2><p>Auto-generated • Assign publishes to the student portal + emails them</p></div>
          </div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Certificate No.</th><th>Student</th><th>Programme</th><th>Completed</th><th>Status</th><th>Issued</th><th></th>
                </tr>
              </thead>
              <tbody>
                {certs.map((c, i) => (
                  <motion.tr key={c.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.03, .3) }}>
                    <td style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: 12 }}>{c.certificate_number}</td>
                    <td>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>{c.student_name}</div>
                      <div style={{ fontSize: 11, color: '#6b7280' }}>{c.application_number} {c.email && `• ${c.email}`}</div>
                    </td>
                    <td>
                      <div style={{ fontSize: 12, fontWeight: 600 }}>{c.course_name}</div>
                      <div style={{ fontSize: 11, color: '#6b7280' }}>{c.duration}</div>
                    </td>
                    <td style={{ fontSize: 12 }}>{fmtDate(c.completed_at)}</td>
                    <td>{c.status === 'assigned' ? <Badge tone="success">Published</Badge> : <Badge tone="warning">Generated</Badge>}</td>
                    <td style={{ fontSize: 11, color: '#6b7280' }}>{c.assigned_at ? fmtDate(c.assigned_at) : '—'}</td>
                    <td>
                      <div className="admin-actions-row">
                        <button className="admin-btn-sm" onClick={() => setPreview(c)} style={{ borderRadius: 0 }}>Preview</button>
                        {c.status === 'generated'
                          ? <button className="admin-btn-sm" onClick={() => assign(c)} disabled={saving} style={{ borderRadius: 0, background: '#0f5132', color: '#fff', border: '1.5px solid #0f5132' }}>Assign</button>
                          : <button className="admin-btn-sm" onClick={() => unassign(c)} disabled={saving} style={{ borderRadius: 0 }}>Unpublish</button>}
                        <button className="admin-btn-sm danger" onClick={() => setConfirmDelete(c.id)} style={{ borderRadius: 0 }}>Delete</button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
                {!certs.length && !loading && (
                  <tr><td colSpan={7} style={{ textAlign: 'center', padding: 26, color: '#6b7280' }}>
                    No certificates yet. Finished students (duration elapsed or all lessons completed) appear automatically — or click Auto-generate.
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── Preview modal ── */}
        <AdminModal open={!!preview} onClose={() => setPreview(null)} width="min(1200px, 96vw)"
          title={preview ? `Certificate — ${preview.certificate_number}` : ''}
          subtitle={preview ? `${preview.student_name} • ${preview.status === 'assigned' ? 'published — student can print/download' : 'generated — student sees faded preview until assigned'}` : ''}>
          {preview && (
            <div>
              <div style={{ overflow: 'auto', border: '1.5px solid #e6e8ec', background: '#f2f3f5', padding: 14 }}>
                <div style={{ width: CERT_W * 0.78, height: CERT_H * 0.78, margin: '0 auto', overflow: 'hidden' }}>
                  <div style={{ width: CERT_W, height: CERT_H, transformOrigin: 'top left', transform: 'scale(0.78)', boxShadow: '0 18px 44px rgba(16,24,40,.18)' }}>
                    <CertificateDoc data={preview} template={activeTpl} />
                  </div>
                </div>
              </div>
              {/* natural-size capture stage for html2canvas / print */}
              <div ref={captureRef} aria-hidden style={{ position: 'fixed', left: -10000, top: 0, zIndex: -1, pointerEvents: 'none' }}>
                <div data-capture>
                  <CertificateDoc data={preview} template={activeTpl} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                {preview.status !== 'assigned'
                  ? <button className="admin-btn primary" onClick={() => assign(preview)} disabled={saving} style={{ borderRadius: 0, border: '1.5px solid #f99652' }}>
                      <span className="material-icons" style={{ fontSize: 18 }}>publish</span> Assign to student (+ email)
                    </button>
                  : <button className="admin-btn" onClick={() => unassign(preview)} disabled={saving} style={{ borderRadius: 0, border: '1.5px solid #e6e8ec' }}>Unpublish</button>}
                <button className="admin-btn" onClick={() => exportPdf(preview)} disabled={exporting} style={{ borderRadius: 0, border: '1.5px solid #e6e8ec' }}>
                  <span className="material-icons" style={{ fontSize: 18 }}>picture_as_pdf</span> {exporting ? 'Rendering…' : 'Download PDF'}
                </button>
                <button className="admin-btn" onClick={() => printCert(preview)} style={{ borderRadius: 0, border: '1.5px solid #e6e8ec' }}>
                  <span className="material-icons" style={{ fontSize: 18 }}>print</span> Print
                </button>
                <span style={{ marginLeft: 'auto', fontSize: 11, color: '#6b7280' }}>A4 landscape • 300 DPI safe</span>
              </div>
            </div>
          )}
        </AdminModal>

        {/* ── Template designer ── */}
        <AdminModal open={showDesigner} onClose={() => setShowDesigner(false)} width="min(1240px, 96vw)"
          title="Certificate designer" subtitle="Live preview • brand colors • signature + logo upload • saved to CertificateTemplate">
          <form onSubmit={saveDesigner} style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 420px) 1fr', gap: 18 }}>
            {/* form */}
            <div style={{ maxHeight: '70vh', overflow: 'auto', paddingRight: 4 }}>
              <div className="admin-field"><label>Title</label><input value={designer.title} onChange={e => setDesigner(d => ({ ...d, title: e.target.value }))} style={{ borderRadius: 0, border: '1.5px solid #f99652' }} /></div>
              <div className="admin-field"><label>Eyebrow (above logo line)</label><input value={designer.eyebrow} onChange={e => setDesigner(d => ({ ...d, eyebrow: e.target.value }))} style={{ borderRadius: 0 }} /></div>
              <div className="admin-field"><label>Intro line</label><input value={designer.subtitle} onChange={e => setDesigner(d => ({ ...d, subtitle: e.target.value }))} style={{ borderRadius: 0 }} /></div>
              <div className="admin-field"><label>Body text — placeholders: {'{name} {course} {duration} {application_number}'}</label>
                <textarea rows={4} value={designer.body_text} onChange={e => setDesigner(d => ({ ...d, body_text: e.target.value }))} style={{ borderRadius: 0, border: '1.5px solid #f99652', resize: 'vertical' }} /></div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="admin-field"><label>Signatory name</label><input value={designer.signatory_name} onChange={e => setDesigner(d => ({ ...d, signatory_name: e.target.value }))} style={{ borderRadius: 0 }} /></div>
                <div className="admin-field"><label>Signatory title</label><input value={designer.signatory_title} onChange={e => setDesigner(d => ({ ...d, signatory_title: e.target.value }))} style={{ borderRadius: 0 }} /></div>
                <div className="admin-field"><label>Course label</label><input value={designer.course_label} onChange={e => setDesigner(d => ({ ...d, course_label: e.target.value }))} style={{ borderRadius: 0 }} /></div>
                <div className="admin-field"><label>Duration label</label><input value={designer.duration_label} onChange={e => setDesigner(d => ({ ...d, duration_label: e.target.value }))} style={{ borderRadius: 0 }} /></div>
                <div className="admin-field"><label>Date label</label><input value={designer.date_label} onChange={e => setDesigner(d => ({ ...d, date_label: e.target.value }))} style={{ borderRadius: 0 }} /></div>
                <div className="admin-field"><label>Number label</label><input value={designer.number_label} onChange={e => setDesigner(d => ({ ...d, number_label: e.target.value }))} style={{ borderRadius: 0 }} /></div>
              </div>
              <div className="admin-field"><label>Footer text</label><input value={designer.footer_text} onChange={e => setDesigner(d => ({ ...d, footer_text: e.target.value }))} style={{ borderRadius: 0 }} /></div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <div className="admin-field"><label>Frame / heading</label>
                  <input type="color" value={designer.primary_color} onChange={e => setDesigner(d => ({ ...d, primary_color: e.target.value }))} style={{ width: '100%', height: 40, padding: 2, border: '1.5px solid #e6e8ec', borderRadius: 0 }} /></div>
                <div className="admin-field"><label>Accent (J&J orange)</label>
                  <input type="color" value={designer.accent_color} onChange={e => setDesigner(d => ({ ...d, accent_color: e.target.value }))} style={{ width: '100%', height: 40, padding: 2, border: '1.5px solid #e6e8ec', borderRadius: 0 }} /></div>
                <div className="admin-field"><label>Background</label>
                  <input type="color" value={designer.background_color} onChange={e => setDesigner(d => ({ ...d, background_color: e.target.value }))} style={{ width: '100%', height: 40, padding: 2, border: '1.5px solid #e6e8ec', borderRadius: 0 }} /></div>
              </div>

              <div className="admin-field"><label>Border style</label>
                <select value={designer.border_style} onChange={e => setDesigner(d => ({ ...d, border_style: e.target.value }))} className="admin-filter" style={{ width: '100%', borderRadius: 0 }}>
                  <option value="classic">Classic double frame + corner ornaments</option>
                  <option value="modern">Modern side bars</option>
                  <option value="minimal">Minimal hairline</option>
                </select></div>

              <label style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '10px 12px', border: '1.5px solid #e6e8ec', borderRadius: 0, background: designer.show_seal ? '#fff7ed' : '#fcfcfd', fontSize: 13 }}>
                <input type="checkbox" checked={!!designer.show_seal} onChange={e => setDesigner(d => ({ ...d, show_seal: e.target.checked }))} /> Show official seal
              </label>

              {/* signature + logo upload */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 14 }}>
                <div className="admin-field">
                  <label>Signature</label>
                  <div style={{ border: '1.5px dashed #f99652', borderRadius: 0, padding: 10, textAlign: 'center', background: '#fff' }}>
                    {sigPreview && <img src={sigPreview} alt="sig" style={{ maxHeight: 56, maxWidth: '100%', objectFit: 'contain', marginBottom: 6 }} />}
                    <div><input type="file" accept="image/*" onChange={pickFile('sig')} style={{ fontSize: 11 }} /></div>
                    <small style={{ color: '#6b7280', fontSize: 10 }}>PNG/JPG with transparent bg works best</small>
                  </div>
                </div>
                <div className="admin-field">
                  <label>Logo (optional)</label>
                  <div style={{ border: '1.5px dashed #e6e8ec', borderRadius: 0, padding: 10, textAlign: 'center', background: '#fff' }}>
                    {logoPreview && <img src={logoPreview} alt="logo" style={{ height: 46, marginBottom: 6 }} />}
                    <div><input type="file" accept="image/*" onChange={pickFile('logo')} style={{ fontSize: 11 }} /></div>
                    <small style={{ color: '#6b7280', fontSize: 10 }}>Empty = site logo</small>
                  </div>
                </div>
              </div>

              <div className="admin-form-actions" style={{ marginTop: 14, position: 'sticky', bottom: 0, background: '#fff', paddingTop: 10 }}>
                <button type="button" className="admin-btn" onClick={() => setShowDesigner(false)} style={{ borderRadius: 0, border: '1.5px solid #e6e8ec' }}>Close</button>
                <button type="submit" className="admin-btn primary" disabled={saving} style={{ borderRadius: 0, border: '1.5px solid #f99652' }}>
                  {saving ? `Saving ${progress}%…` : 'Save design'}
                </button>
              </div>
            </div>

            {/* live preview */}
            <div style={{ background: '#f2f3f5', border: '1.5px solid #e6e8ec', borderRadius: 0, padding: 14, overflow: 'auto', maxHeight: '74vh' }}>
              <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '.08em', textTransform: 'uppercase', color: '#6b7280', marginBottom: 10 }}>Live preview — sample student</div>
              <div style={{ transformOrigin: 'top left', transform: 'scale(0.72)', height: CERT_H * 0.72 + 8, width: CERT_W }}>
                <div style={{ boxShadow: '0 18px 44px rgba(16,24,40,.18)' }}>
                  <CertificateDoc
                    data={{
                      student_name: 'Kamara, Isata', course_name: 'Comprehensive Driving Course',
                      duration: '6 weeks', certificate_number: 'JJ-CERT-00042',
                      completed_at: new Date().toISOString().slice(0, 10), application_number: 'JJ-DEMO0001',
                    }}
                    template={{ ...designer, signature: sigPreview, logo: logoPreview }}
                  />
                </div>
              </div>
            </div>
          </form>
        </AdminModal>

        {/* ── Manual issue ── */}
        <AdminModal open={showCreate} onClose={() => setShowCreate(false)} title="Issue certificate manually"
          subtitle="For finished students without a certificate" width="min(560px, 96vw)">
          <form onSubmit={createForStudent}>
            <div className="admin-field"><label>Finished student</label>
              <select required value={createFor} onChange={e => setCreateFor(e.target.value)} className="admin-filter" style={{ width: '100%', borderRadius: 0, padding: '10px 12px' }}>
                <option value="">Select…</option>
                {eligible.map(s => <option key={s.id} value={s.id}>{s.name} — {s.application_number} ({s.course})</option>)}
              </select>
              {!eligible.length && <small style={{ color: '#6b7280' }}>No finished students without a certificate. Auto-generate checks duration (enrollment + N weeks) and lesson completion.</small>}
            </div>
            <div className="admin-form-actions" style={{ marginTop: 12 }}>
              <button type="button" className="admin-btn" onClick={() => setShowCreate(false)} style={{ borderRadius: 0, border: '1.5px solid #e6e8ec' }}>Cancel</button>
              <button type="submit" className="admin-btn primary" disabled={saving || !eligible.length} style={{ borderRadius: 0, border: '1.5px solid #f99652' }}>{saving ? 'Creating…' : 'Generate certificate'}</button>
            </div>
          </form>
        </AdminModal>

        {/* delete confirm */}
        <AdminModal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Delete certificate" subtitle="DELETE /api/admin/cms/certificates/<id>/">
          <p style={{ fontSize: 13, color: '#475467' }}>Delete this certificate? The student will lose access to it on the portal.</p>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 12 }}>
            <button className="admin-btn" onClick={() => setConfirmDelete(null)} style={{ borderRadius: 0, border: '1.5px solid #e6e8ec' }}>Cancel</button>
            <button className="admin-btn primary" onClick={removeCert} disabled={saving} style={{ borderRadius: 0, background: '#b42318', borderColor: '#b42318' }}>{saving ? 'Deleting…' : 'Yes, delete'}</button>
          </div>
        </AdminModal>

        <FeedbackModal open={feedback.open} type={feedback.type} title={feedback.title} message={feedback.message} onClose={() => setFeedback({ ...feedback, open: false })} />
      </PageMotion>
    </>
  )
}
