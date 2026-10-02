import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { motion } from 'framer-motion'
import Topbar from '../components/Topbar'
import { Badge } from '../components/DataTable'
import AdminModal from '../components/AdminModal'
import FeedbackModal from '../components/FeedbackModal'
import ConfirmModal from '../components/ConfirmModal'
import { PageMotion } from '../components/Motion'
import { api, uploadWithProgress } from '../api/client'

const EMPTY_METHOD = { id: null, name: '', pay_number: '', pay_name: '', instructions: '', is_active: true, order: 0 }
const EMPTY_ADD = { application_id: '', amount_paid: '', method_id: '', payer_phone: '', reference: '', status: 'pending' }

function fmtDate(iso) {
  if (!iso) return '—'
  try { return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) } catch { return iso }
}
function sle(v) {
  const n = Number(v || 0)
  return `SLe ${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
}
function statusTone(s) {
  return s === 'verified' ? 'success' : s === 'rejected' ? 'danger' : 'warning'
}

export default function Payments() {
  const { setOpen } = useOutletContext()
  const [tab, setTab] = useState('payments')
  const [rows, setRows] = useState([])
  const [stats, setStats] = useState(null)
  const [methods, setMethods] = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [balFilter, setBalFilter] = useState('all')

  const [selected, setSelected] = useState(null) // payment being viewed
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [progress, setProgress] = useState(0)
  const [feedback, setFeedback] = useState({ open: false, type: 'success', title: '', message: '' })
  const [confirmDelete, setConfirmDelete] = useState(null)       // payment id
  const [confirmDeleteMethod, setConfirmDeleteMethod] = useState(null)

  const [showMethod, setShowMethod] = useState(false)
  const [methodForm, setMethodForm] = useState(EMPTY_METHOD)
  const [logoFile, setLogoFile] = useState(null)
  const [photoFile, setPhotoFile] = useState(null)
  const [logoPreview, setLogoPreview] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)

  const [showAdd, setShowAdd] = useState(false)
  const [students, setStudents] = useState([])
  const [addForm, setAddForm] = useState(EMPTY_ADD)

  const [rcpt, setRcpt] = useState(null)          // receipt settings (tab 3)
  const [rcptSig, setRcptSig] = useState(null)    // new signature file
  const [rcptSigPreview, setRcptSigPreview] = useState(null)
  const [rcptPreviewFull, setRcptPreviewFull] = useState(false)
  const [receiptView, setReceiptView] = useState(null) // {html} print preview of a payment receipt

  const flash = (type, title, message) => setFeedback({ open: true, type, title, message })

  const load = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (statusFilter !== 'all') params.set('status', statusFilter)
      if (balFilter !== 'all') params.set('filter', balFilter)
      if (q) params.set('q', q)
      const d = await api.get(`/api/admin/cms/payments/?${params}`)
      if (d?.ok) {
        setRows(d.items || [])
        if (d.stats) setStats(d.stats)
        if (d.methods) setMethods(d.methods)
      }
    } catch (err) {
      flash('error', 'Load failed', err.message || 'Could not load payments.')
    } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-line */ }, [statusFilter, balFilter])
  useEffect(() => {
    const t = setTimeout(() => load(), 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  const setStatus = async (p, status) => {
    setSaving(true)
    try {
      const d = await api.patch(`/api/admin/cms/payments/${p.id}/`, { status })
      if (d?.ok) {
        const notice = d.receipt_notice ? ` ${d.receipt_notice}` : ''
        flash('success', status === 'verified' ? 'Payment verified' : status === 'rejected' ? 'Payment rejected' : 'Payment reopened',
          `${sle(d.item.amount)} for ${d.item.student} — ${d.item.status_label}.${notice}`)
        if (selected?.id === p.id) setSelected(d.item)
        await load()
      }
    } catch (err) {
      flash('error', 'Update failed', err.message || 'Could not update payment.')
    } finally { setSaving(false) }
  }

  const saveNotes = async () => {
    if (!selected) return
    setSaving(true)
    try {
      const d = await api.patch(`/api/admin/cms/payments/${selected.id}/`, { notes })
      if (d?.ok) { setSelected(d.item); flash('success', 'Saved', 'Payment notes updated.') }
    } catch (err) {
      flash('error', 'Save failed', err.message || 'Could not save notes.')
    } finally { setSaving(false) }
  }

  const deletePayment = async () => {
    try {
      await api.del(`/api/admin/cms/payments/${confirmDelete}/`)
      flash('success', 'Deleted', 'Payment removed.')
      setConfirmDelete(null)
      setSelected(null)
      await load()
    } catch (err) {
      flash('error', 'Delete failed', err.message || 'Could not delete payment.')
    }
  }

  // ── Payment methods ──
  const openMethod = (m) => {
    setMethodForm(m ? { ...m } : { ...EMPTY_METHOD })
    setLogoFile(null); setPhotoFile(null)
    setLogoPreview(null); setPhotoPreview(null)
    setShowMethod(true)
  }

  const saveMethod = async () => {
    if (!methodForm.name?.trim()) { flash('error', 'Name required', 'Enter the payment method name.'); return }
    if (!String(methodForm.pay_number || '').trim()) { flash('error', 'Pay number required', 'Enter the phone number students pay to.'); return }
    setSaving(true); setProgress(0)
    try {
      const fd = new FormData()
      fd.append('name', methodForm.name.trim())
      fd.append('pay_number', String(methodForm.pay_number).trim())
      fd.append('pay_name', methodForm.pay_name || '')
      fd.append('instructions', methodForm.instructions || '')
      fd.append('is_active', methodForm.is_active ? 'true' : 'false')
      fd.append('order', String(methodForm.order ?? 0))
      if (logoFile) fd.append('logo', logoFile)
      if (photoFile) fd.append('photo', photoFile)
      const path = `/api/admin/cms/payment-methods/${methodForm.id}/`
      const d = await uploadWithProgress(methodForm.id ? path : '/api/admin/cms/payment-methods/', fd, setProgress, methodForm.id ? 'PUT' : 'POST')
      if (d?.ok) {
        flash('success', methodForm.id ? 'Method updated' : 'Method added', `${d.item.name} — students will pay to ${d.item.pay_number}.`)
        setShowMethod(false)
        await load()
      }
    } catch (err) {
      flash('error', 'Save failed', err.message || 'Could not save method.')
    } finally { setSaving(false); setProgress(0) }
  }

  const deleteMethod = async () => {
    try {
      await api.del(`/api/admin/cms/payment-methods/${confirmDeleteMethod}/`)
      flash('success', 'Deleted', 'Payment method removed.')
      setConfirmDeleteMethod(null)
      await load()
    } catch (err) {
      flash('error', 'Delete failed', err.message || 'Could not delete method.')
    }
  }

  const pickFile = (kind) => (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    if (!/image\/(jpeg|png|webp|gif|svg)/.test(f.type) || f.size > 5 * 1024 * 1024) {
      flash('error', 'Invalid image', 'Use JPG/PNG/WEBP/SVG up to 5 MB.')
      return
    }
    if (kind === 'logo') { setLogoFile(f); setLogoPreview(URL.createObjectURL(f)) }
    else { setPhotoFile(f); setPhotoPreview(URL.createObjectURL(f)) }
  }

  // ── Manual payment entry ──
  const openAdd = async () => {
    setAddForm(EMPTY_ADD)
    try {
      const d = await api.get('/api/admin/cms/students/')
      if (d?.ok) setStudents(d.items || [])
    } catch { /* keep empty */ }
    setShowAdd(true)
  }

  const saveAdd = async () => {
    if (!addForm.application_id) { flash('error', 'Student required', 'Select the student this payment belongs to.'); return }
    if (!(parseFloat(addForm.amount_paid) > 0)) { flash('error', 'Amount required', 'Enter an amount greater than zero.'); return }
    setSaving(true)
    try {
      const d = await api.post('/api/admin/cms/payments/', addForm)
      if (d?.ok) {
        flash('success', 'Payment recorded', `${sle(d.item.amount)} for ${d.item.student}.`)
        setShowAdd(false)
        await load()
      }
    } catch (err) {
      flash('error', 'Save failed', err.message || 'Could not record payment.')
    } finally { setSaving(false) }
  }

  // ── Receipt letterhead & signature ──
  const loadReceiptSettings = async (full) => {
    try {
      const d = await api.get(`/api/admin/cms/receipt-settings/?preview=${full ? 'full' : 'partial'}`)
      if (d?.ok) setRcpt(d.item)
    } catch (err) {
      flash('error', 'Load failed', err.message || 'Could not load receipt settings.')
    }
  }
  useEffect(() => { if (tab === 'receipt' && !rcpt) loadReceiptSettings(rcptPreviewFull) /* eslint-disable-line */ }, [tab])

  const pickSignature = (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    if (!/image\/(jpeg|png|webp|gif|svg)/.test(f.type) || f.size > 5 * 1024 * 1024) {
      flash('error', 'Invalid image', 'Use JPG/PNG/WEBP/SVG up to 5 MB.')
      return
    }
    setRcptSig(f)
    setRcptSigPreview(URL.createObjectURL(f))
  }

  const saveReceiptSettings = async () => {
    setSaving(true); setProgress(0)
    try {
      const fd = new FormData()
      const keys = ['organization', 'tagline', 'address', 'phone', 'email', 'receipt_title', 'footer_note', 'signatory_name', 'signatory_title']
      keys.forEach(k => fd.append(k, rcpt?.[k] ?? ''))
      if (rcptSig) fd.append('signature', rcptSig)
      const d = await uploadWithProgress('/api/admin/cms/receipt-settings/', fd, setProgress, 'POST')
      if (d?.ok) {
        setRcpt(d.item); setRcptSig(null); setRcptSigPreview(null)
        flash('success', 'Receipt settings saved', 'New receipts and emails will use this letterhead and signature.')
      }
    } catch (err) {
      flash('error', 'Save failed', err.message || 'Could not save receipt settings.')
    } finally { setSaving(false); setProgress(0) }
  }

  const removeSignature = async () => {
    setSaving(true)
    try {
      const fd = new FormData()
      fd.append('clear_signature', 'true')
      const d = await uploadWithProgress('/api/admin/cms/receipt-settings/', fd, setProgress, 'POST')
      if (d?.ok) {
        setRcpt(d.item); setRcptSig(null); setRcptSigPreview(null)
        flash('success', 'Signature removed', 'Receipts will show the signatory name without an image.')
      }
    } catch (err) {
      flash('error', 'Save failed', err.message || 'Could not remove signature.')
    } finally { setSaving(false) }
  }

  const togglePreview = async (full) => {
    setRcptPreviewFull(full)
    await loadReceiptSettings(full)
  }

  // ── Receipt issue / resend / print ──
  const issueReceipt = async (id) => {
    setSaving(true)
    try {
      const d = await api.post(`/api/admin/cms/payments/${id}/receipt/`, {})
      if (d?.ok) {
        flash('success', d.emailed ? 'Receipt emailed' : 'Receipt ready', d.notice || 'Receipt generated.')
        const p = await api.get(`/api/admin/cms/payments/${id}/`)
        if (p?.ok) setSelected(p.item)
        await load()
      } else {
        flash('error', 'Receipt failed', d?.error || 'Could not issue receipt.')
      }
    } catch (err) {
      flash('error', 'Receipt failed', err.message || 'Could not issue receipt.')
    } finally { setSaving(false) }
  }

  const viewReceipt = async (id) => {
    setSaving(true)
    try {
      const d = await api.get(`/api/admin/cms/payments/${id}/receipt/`)
      if (d?.receipt && d.html) setReceiptView({ html: d.html, number: d.receipt.receipt_number })
      else flash('error', 'No receipt yet', d?.error || 'Verify the payment first, then issue the receipt.')
    } catch (err) {
      flash('error', 'Load failed', err.message || 'Could not load receipt.')
    } finally { setSaving(false) }
  }

  const sel = selected || {}
  const collected = stats ? Number(stats.collected_verified || 0) : 0
  const awaiting = stats ? Number(stats.awaiting_verification || 0) : 0
  const outstanding = stats ? Number(stats.outstanding || 0) : 0

  return (
    <>
      <Topbar title="Payments" subtitle="Mobile-money & office payments — methods, proof, balances" onMenu={() => setOpen(v => !v)} actions={
        tab === 'payments'
          ? <button className="admin-primary-btn" onClick={openAdd} style={{ borderRadius: 0, border: '1.5px solid #f99652' }}>
              <span className="material-icons" style={{ fontSize: 18 }}>add_card</span> Record payment
            </button>
          : tab === 'methods'
          ? <button className="admin-primary-btn" onClick={() => openMethod(null)} style={{ borderRadius: 0, border: '1.5px solid #f99652' }}>
              <span className="material-icons" style={{ fontSize: 18 }}>add</span> Add method
            </button>
          : <button className="admin-primary-btn" onClick={saveReceiptSettings} disabled={saving} style={{ borderRadius: 0, border: '1.5px solid #f99652' }}>
              <span className="material-icons" style={{ fontSize: 18 }}>save</span> {saving ? 'Saving…' : 'Save receipt'}
            </button>
      } />
      <PageMotion className="admin-content">
        {/* tabs */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
          {[['payments', 'Payments', 'payments'], ['methods', 'Payment Methods', 'settings_phone'], ['receipt', 'Receipt', 'receipt_long']].map(([k, label, icon]) => (
            <button key={k} className={tab === k ? 'admin-primary-btn' : 'admin-btn'} onClick={() => setTab(k)}
              style={{ borderRadius: 0, border: tab === k ? '1.5px solid #f99652' : '1.5px solid #e6e8ec', gap: 6 }}>
              <span className="material-icons" style={{ fontSize: 18 }}>{icon}</span>{label}
            </button>
          ))}
        </div>

        {tab === 'payments' && (
          <>
            {/* stats */}
            <div className="admin-stats-grid" style={{ gridTemplateColumns: 'repeat(4,1fr)' }}>
              <div className="admin-stat-card">
                <div className="admin-stat-head"><span className="admin-stat-label">Collected (verified)</span><span className="admin-stat-icon" style={{ background: '#0f5132' }}><span className="material-icons" style={{ fontSize: 18 }}>check_circle</span></span></div>
                <div className="admin-stat-value">{sle(collected)}</div>
                <div style={{ fontSize: 11, color: '#9aa1b1' }}>confirmed by the office</div>
              </div>
              <div className="admin-stat-card">
                <div className="admin-stat-head"><span className="admin-stat-label">Awaiting verification</span><span className="admin-stat-icon" style={{ background: '#f99652' }}><span className="material-icons" style={{ fontSize: 18 }}>hourglass_bottom</span></span></div>
                <div className="admin-stat-value">{sle(awaiting)}</div>
                <div style={{ fontSize: 11, color: '#9aa1b1' }}>proof submitted, not verified</div>
              </div>
              <div className="admin-stat-card">
                <div className="admin-stat-head"><span className="admin-stat-label">Outstanding balance</span><span className="admin-stat-icon" style={{ background: '#b42318' }}><span className="material-icons" style={{ fontSize: 18 }}>account_balance_wallet</span></span></div>
                <div className="admin-stat-value">{sle(outstanding)}</div>
                <div style={{ fontSize: 11, color: '#9aa1b1' }}>across all registrations</div>
              </div>
              <div className="admin-stat-card">
                <div className="admin-stat-head"><span className="admin-stat-label">Paid in full</span><span className="admin-stat-icon" style={{ background: '#964905' }}><span className="material-icons" style={{ fontSize: 18 }}>how_to_reg</span></span></div>
                <div className="admin-stat-value">{stats?.full_students ?? 0}</div>
                <div style={{ fontSize: 11, color: '#9aa1b1' }}>{stats?.balance_students ?? 0} with balance left</div>
              </div>
            </div>

            {/* toolbar */}
            <div className="admin-card" style={{ marginBottom: 12 }}>
              <div className="admin-card-body" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <label className="admin-search" style={{ minWidth: 260 }}>
                  <span className="material-icons" style={{ fontSize: 18, color: '#9aa1b1' }}>search</span>
                  <input placeholder="Search student, application no., reference…" value={q} onChange={e => setQ(e.target.value)} />
                </label>
                <select className="admin-filter" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                  <option value="all">All statuses</option>
                  <option value="pending">Pending</option>
                  <option value="verified">Verified</option>
                  <option value="rejected">Rejected</option>
                </select>
                <select className="admin-filter" value={balFilter} onChange={e => setBalFilter(e.target.value)}>
                  <option value="all">Full & balance</option>
                  <option value="full">Paid in full</option>
                  <option value="balance">Balance remaining</option>
                </select>
                <span style={{ marginLeft: 'auto', fontSize: 11, color: '#9aa1b1' }}>
                  {rows.length} payment{rows.length === 1 ? '' : 's'}{loading ? ' • loading…' : ''}
                </span>
              </div>
            </div>

            {/* table */}
            <div className="admin-card">
              <div className="admin-card-header">
                <div><h2>Payments</h2><p>Partial payments allowed — each student shows course cost, paid so far and balance left</p></div>
              </div>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Student</th><th>Course</th><th>Payment</th><th>Cost / Paid / Balance</th><th>Settled</th><th>Status</th><th>Date</th><th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((p, i) => (
                      <motion.tr key={p.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.03, .3) }}>
                        <td>
                          <div style={{ fontWeight: 700, fontSize: 13 }}>{p.student}</div>
                          <div style={{ fontSize: 11, color: '#6b7280' }}>{p.application_number}{p.email ? ` • ${p.email}` : ''}</div>
                        </td>
                        <td style={{ fontSize: 12, fontWeight: 600 }}>{p.course || '—'}</td>
                        <td>
                          <div style={{ fontSize: 13, fontWeight: 800 }}>{sle(p.amount)}</div>
                          <div style={{ fontSize: 11, color: '#6b7280' }}>{p.method || '—'}{p.payer_phone ? ` • ${p.payer_phone}` : ''}</div>
                        </td>
                        <td style={{ fontSize: 12 }}>
                          <div>{sle(p.cost)} / <span style={{ color: '#0f5132', fontWeight: 700 }}>{sle(p.paid)}</span> / <span style={{ color: Number(p.balance) > 0 ? '#b42318' : '#0f5132', fontWeight: 700 }}>{sle(p.balance)}</span></div>
                          <div style={{ fontSize: 11, color: '#6b7280' }}>{p.payment_count} payment{p.payment_count === 1 ? '' : 's'} total</div>
                        </td>
                        <td>{p.is_full ? <Badge tone="success">Paid in full</Badge> : <Badge tone="warning">Balance</Badge>}</td>
                        <td><Badge tone={statusTone(p.status)}>{p.status_label}</Badge></td>
                        <td style={{ fontSize: 11, color: '#6b7280' }}>{fmtDate(p.created_at)}</td>
                        <td>
                          <div className="admin-actions-row">
                            <button className="admin-btn-sm" onClick={() => { setSelected(p); setNotes(p.notes || '') }} style={{ borderRadius: 0 }}>View</button>
                            {p.status !== 'verified' && <button className="admin-btn-sm" onClick={() => setStatus(p, 'verified')} disabled={saving} style={{ borderRadius: 0, background: '#0f5132', color: '#fff', border: '1.5px solid #0f5132' }}>Verify</button>}
                            {p.status !== 'rejected' && <button className="admin-btn-sm danger" onClick={() => setStatus(p, 'rejected')} disabled={saving} style={{ borderRadius: 0 }}>Reject</button>}
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                    {!rows.length && !loading && (
                      <tr><td colSpan={8} style={{ textAlign: 'center', padding: 26, color: '#6b7280' }}>
                        No payments yet. Students submit proof during registration — or record an office/cash payment with “Record payment”.
                      </td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {tab === 'methods' && (
          <>
            <div className="admin-card" style={{ marginBottom: 12 }}>
              <div className="admin-card-header">
                <div><h2>Payment methods — {methods.length}</h2><p>Shown in the registration form: type image, payment photo and the phone number students pay to</p></div>
              </div>
              <div className="admin-card-body">
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 12 }}>
                  {methods.map((m, i) => (
                    <motion.div key={m.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.05, .3) }}
                      style={{ border: '1.5px solid #e6e8ec', borderRadius: 0, padding: 14, background: '#fff', display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                        <div style={{ width: 46, height: 46, border: '1.5px solid #e6e8ec', display: 'grid', placeItems: 'center', background: '#fcfcfd', overflow: 'hidden', flexShrink: 0 }}>
                          {m.logo ? <img src={m.logo} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                            : <span className="material-icons" style={{ color: '#964905' }}>phone_iphone</span>}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 800, fontSize: 14 }}>{m.name}</div>
                          <div style={{ fontSize: 12, color: '#6b7280' }}>Pay to: <strong style={{ color: '#964905' }}>{m.pay_number || 'not set'}</strong>{m.pay_name ? ` (${m.pay_name})` : ''}</div>
                        </div>
                        <div style={{ marginLeft: 'auto' }}>{m.is_active ? <Badge tone="success">Active</Badge> : <Badge tone="neutral">Hidden</Badge>}</div>
                      </div>
                      {m.photo && <img src={m.photo} alt={`${m.name} payment photo`} style={{ width: '100%', maxHeight: 120, objectFit: 'cover', border: '1.5px solid #e6e8ec' }} />}
                      {m.instructions && <div style={{ fontSize: 11, color: '#6b7280', whiteSpace: 'pre-line' }}>{m.instructions}</div>}
                      <div className="admin-actions-row" style={{ marginTop: 'auto' }}>
                        <button className="admin-btn-sm" onClick={() => openMethod(m)} style={{ borderRadius: 0 }}>Edit</button>
                        <button className="admin-btn-sm" onClick={async () => {
                          try {
                            const d = await api.put(`/api/admin/cms/payment-methods/${m.id}/`, { is_active: !m.is_active })
                            if (d?.ok) { flash('success', d.item.is_active ? 'Method activated' : 'Method hidden', `${d.item.name} ${d.item.is_active ? 'is now' : 'is no longer'} shown in the registration form.`); await load() }
                          } catch (e) { flash('error', 'Update failed', e.message || 'Try again.') }
                        }} style={{ borderRadius: 0 }}>{m.is_active ? 'Hide' : 'Activate'}</button>
                        <button className="admin-btn-sm danger" onClick={() => setConfirmDeleteMethod(m.id)} style={{ borderRadius: 0 }}>Delete</button>
                      </div>
                    </motion.div>
                  ))}
                  {!methods.length && (
                    <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: 26, color: '#6b7280' }}>
                      No payment methods yet — add Orange Money, Africell Money or any mobile-money channel students can pay with.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}

        {tab === 'receipt' && rcpt && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(320px,440px) minmax(0,1fr)', gap: 14, alignItems: 'start' }} className="admin-receipt-grid">
              {/* settings */}
              <div className="admin-card">
                <div className="admin-card-header">
                  <div><h2>Receipt letterhead</h2><p>Appears on every receipt + signature the students see</p></div>
                </div>
                <div className="admin-card-body" style={{ display: 'grid', gap: 12 }}>
                  <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 700 }}>Organisation name
                    <input value={rcpt.organization} onChange={e => setRcpt(r => ({ ...r, organization: e.target.value }))} style={{ padding: '10px 12px', border: '1.5px solid #e6e8ec', borderRadius: 0 }} />
                  </label>
                  <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 700 }}>Tagline
                    <input value={rcpt.tagline} onChange={e => setRcpt(r => ({ ...r, tagline: e.target.value }))} style={{ padding: '10px 12px', border: '1.5px solid #e6e8ec', borderRadius: 0 }} />
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 700 }}>Address
                      <input value={rcpt.address} onChange={e => setRcpt(r => ({ ...r, address: e.target.value }))} style={{ padding: '10px 12px', border: '1.5px solid #e6e8ec', borderRadius: 0 }} />
                    </label>
                    <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 700 }}>Phone
                      <input value={rcpt.phone} onChange={e => setRcpt(r => ({ ...r, phone: e.target.value }))} style={{ padding: '10px 12px', border: '1.5px solid #e6e8ec', borderRadius: 0 }} />
                    </label>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 700 }}>Email
                      <input value={rcpt.email} onChange={e => setRcpt(r => ({ ...r, email: e.target.value }))} style={{ padding: '10px 12px', border: '1.5px solid #e6e8ec', borderRadius: 0 }} />
                    </label>
                    <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 700 }}>Document title
                      <input value={rcpt.receipt_title} onChange={e => setRcpt(r => ({ ...r, receipt_title: e.target.value }))} placeholder="Official Payment Receipt" style={{ padding: '10px 12px', border: '1.5px solid #e6e8ec', borderRadius: 0 }} />
                    </label>
                  </div>
                  <div style={{ borderTop: '1.5px solid #e6e8ec', paddingTop: 10, fontSize: 11, fontWeight: 800, letterSpacing: '.08em', textTransform: 'uppercase', color: '#964905' }}>Signature block</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 700 }}>Signed by
                      <input value={rcpt.signatory_name} onChange={e => setRcpt(r => ({ ...r, signatory_name: e.target.value }))} placeholder="The Management" style={{ padding: '10px 12px', border: '1.5px solid #e6e8ec', borderRadius: 0 }} />
                    </label>
                    <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 700 }}>Title
                      <input value={rcpt.signatory_title} onChange={e => setRcpt(r => ({ ...r, signatory_title: e.target.value }))} placeholder="Accounts Officer" style={{ padding: '10px 12px', border: '1.5px solid #e6e8ec', borderRadius: 0 }} />
                    </label>
                  </div>
                  <div style={{ border: '1.5px dashed #f99652', padding: 12, background: '#fcfcfd' }}>
                    <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Signature image</div>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      <div style={{ minWidth: 150, height: 64, border: '1.5px solid #e6e8ec', background: '#fff', display: 'grid', placeItems: 'center', overflow: 'hidden' }}>
                        {(rcptSigPreview || rcpt.signature)
                          ? <img src={rcptSigPreview || rcpt.signature} alt="Signature" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
                          : <span className="material-icons" style={{ color: '#9aa1b1' }}>draw</span>}
                      </div>
                      <div style={{ display: 'grid', gap: 6 }}>
                        <label className="admin-btn-sm" style={{ cursor: 'pointer', borderRadius: 0 }}>
                          {rcptSigPreview || rcpt.signature ? 'Replace' : 'Upload'}<input type="file" accept="image/*" onChange={pickSignature} style={{ display: 'none' }} />
                        </label>
                        {(rcptSigPreview || rcpt.signature) && (
                          <button className="admin-btn-sm danger" onClick={removeSignature} disabled={saving} style={{ borderRadius: 0 }}>Remove</button>
                        )}
                      </div>
                    </div>
                    <div style={{ fontSize: 11, color: '#6b7280', marginTop: 8 }}>PNG/JPG with a transparent or white background works best.</div>
                  </div>
                  <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 700 }}>Footer note
                    <textarea value={rcpt.footer_note} onChange={e => setRcpt(r => ({ ...r, footer_note: e.target.value }))} rows={3} style={{ padding: '10px 12px', border: '1.5px solid #e6e8ec', borderRadius: 0 }} />
                  </label>
                  {saving && progress > 0 && (
                    <div style={{ height: 6, background: '#f2f3f5' }}>
                      <div style={{ height: '100%', width: `${progress}%`, background: '#f99652', transition: 'width .2s' }} />
                    </div>
                  )}
                  <button className="admin-btn primary" onClick={saveReceiptSettings} disabled={saving} style={{ borderRadius: 0, border: '1.5px solid #f99652' }}>
                    {saving ? 'Saving…' : 'Save receipt settings'}
                  </button>
                </div>
              </div>

              {/* preview */}
              <div className="admin-card">
                <div className="admin-card-header">
                  <div><h2>Live preview</h2><p>Exactly what the student receives by email — sample part payment</p></div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className={rcptPreviewFull ? 'admin-btn-sm' : 'admin-btn-sm'} onClick={() => togglePreview(false)} disabled={saving}
                      style={{ borderRadius: 0, background: !rcptPreviewFull ? '#0f1115' : '#fff', color: !rcptPreviewFull ? '#fff' : '#0f1115', border: '1.5px solid #0f1115' }}>Part payment</button>
                    <button className="admin-btn-sm" onClick={() => togglePreview(true)} disabled={saving}
                      style={{ borderRadius: 0, background: rcptPreviewFull ? '#0f1115' : '#fff', color: rcptPreviewFull ? '#fff' : '#0f1115', border: '1.5px solid #0f1115' }}>Paid in full</button>
                  </div>
                </div>
                <div className="admin-card-body" style={{ padding: 0 }}>
                  {rcpt.preview_html
                    ? <iframe title="Receipt preview" srcDoc={rcpt.preview_html} style={{ width: '100%', minHeight: 640, border: 0, display: 'block' }} />
                    : <div style={{ padding: 24, color: '#6b7280' }}>Preview unavailable.</div>}
                </div>
              </div>
            </div>
          </>
        )}
      </PageMotion>

      {/* ── Payment detail modal ── */}
      <AdminModal open={!!selected} onClose={() => setSelected(null)} width="min(760px, 96vw)"
        title={selected ? `Payment — ${sle(sel.amount)}` : ''}
        subtitle={selected ? `${sel.student} • ${sel.application_number} • ${sel.method}` : ''}>
        {selected && (
          <div style={{ display: 'grid', gap: 12 }}>
            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', padding: 12, border: '1.5px solid #e6e8ec', background: '#fcfcfd' }}>
              <div><div style={{ fontSize: 11, color: '#6b7280' }}>Course cost</div><strong>{sle(sel.cost)}</strong></div>
              <div><div style={{ fontSize: 11, color: '#6b7280' }}>Paid so far</div><strong style={{ color: '#0f5132' }}>{sle(sel.paid)}</strong></div>
              <div><div style={{ fontSize: 11, color: '#6b7280' }}>Balance left</div><strong style={{ color: Number(sel.balance) > 0 ? '#b42318' : '#0f5132' }}>{sle(sel.balance)}</strong></div>
              <div style={{ marginLeft: 'auto' }}>{sel.is_full ? <Badge tone="success">Paid in full</Badge> : <Badge tone="warning">Balance remaining</Badge>}</div>
            </div>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <tbody>
                  <tr><td style={{ fontWeight: 700 }}>Status</td><td><Badge tone={statusTone(sel.status)}>{sel.status_label}</Badge>{sel.verified_at ? ` • verified ${fmtDate(sel.verified_at)}` : ''}</td></tr>
                  <tr><td style={{ fontWeight: 700 }}>Method</td><td>{sel.method || '—'}</td></tr>
                  <tr><td style={{ fontWeight: 700 }}>Paid with</td><td>{sel.payer_phone || '—'}</td></tr>
                  <tr><td style={{ fontWeight: 700 }}>Reference</td><td>{sel.reference || '—'}</td></tr>
                  <tr><td style={{ fontWeight: 700 }}>Submitted</td><td>{fmtDate(sel.created_at)}</td></tr>
                  <tr><td style={{ fontWeight: 700 }}>Contact</td><td>{sel.email || '—'}{sel.phone ? ` • ${sel.phone}` : ''}</td></tr>
                </tbody>
              </table>
            </div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 6 }}>Receipt</div>
              {sel.receipt
                ? <div style={{ border: '1.5px solid #f99652', padding: 12, background: '#fffdf9', display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ fontFamily: 'Georgia, serif', fontSize: 16, fontWeight: 700 }}>{sel.receipt.receipt_number}</div>
                      <div style={{ fontSize: 11, color: '#6b7280' }}>
                        {sel.receipt.status === 'full' ? 'Paid in full' : `Part payment • balance ${sle(sel.receipt.balance_after)}`}
                        {' • issued '}{fmtDate(sel.receipt.issued_at)}
                        {sel.receipt.emailed_at ? ` • emailed ${fmtDate(sel.receipt.emailed_at)}` : ' • not emailed yet'}
                      </div>
                    </div>
                    <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
                      <button className="admin-btn-sm" onClick={() => viewReceipt(sel.id)} disabled={saving} style={{ borderRadius: 0 }}>
                        <span className="material-icons" style={{ fontSize: 15, verticalAlign: '-3px' }}>print</span> Print / view
                      </button>
                      <button className="admin-btn-sm" onClick={() => issueReceipt(sel.id)} disabled={saving} style={{ borderRadius: 0 }}>
                        {saving ? 'Sending…' : 'Resend email'}
                      </button>
                    </div>
                  </div>
                : sel.status === 'verified'
                ? <div style={{ display: 'flex', gap: 10, alignItems: 'center', border: '1.5px dashed #e6e8ec', padding: 12, background: '#fcfcfd' }}>
                    <span style={{ fontSize: 12, color: '#6b7280' }}>Verified payment without a receipt yet — issue it now to email the student.</span>
                    <button className="admin-btn-sm" onClick={() => issueReceipt(sel.id)} disabled={saving} style={{ marginLeft: 'auto', borderRadius: 0, background: '#0f1115', color: '#fff', border: '1.5px solid #0f1115' }}>
                      <span className="material-icons" style={{ fontSize: 15, verticalAlign: '-3px' }}>receipt_long</span> Issue receipt
                    </button>
                  </div>
                : <div style={{ fontSize: 12, color: '#6b7280', padding: 12, border: '1.5px dashed #e6e8ec' }}>
                    Receipts are issued automatically when you verify this payment.
                  </div>}
            </div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 6 }}>Proof of payment</div>
              {sel.proof
                ? <a href={sel.proof} target="_blank" rel="noreferrer" style={{ display: 'block', border: '1.5px solid #f99652' }}>
                    <img src={sel.proof} alt="Proof of payment" style={{ width: '100%', maxHeight: 320, objectFit: 'contain', background: '#f2f3f5', display: 'block' }} />
                  </a>
                : <div style={{ fontSize: 12, color: '#6b7280', padding: 14, border: '1.5px dashed #e6e8ec' }}>No proof attached (manual/office entry).</div>}
            </div>
            <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 700 }}>
              Notes
              <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} placeholder="Internal notes…" style={{ padding: '10px 12px', border: '1.5px solid #e6e8ec', borderRadius: 0 }} />
            </label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="admin-btn" onClick={saveNotes} disabled={saving} style={{ borderRadius: 0, border: '1.5px solid #e6e8ec' }}>Save notes</button>
              {sel.status !== 'verified' && <button className="admin-btn primary" onClick={() => setStatus(sel, 'verified')} disabled={saving} style={{ borderRadius: 0, border: '1.5px solid #f99652' }}><span className="material-icons" style={{ fontSize: 18 }}>check_circle</span> Verify</button>}
              {sel.status !== 'rejected' && <button className="admin-btn" onClick={() => setStatus(sel, 'rejected')} disabled={saving} style={{ borderRadius: 0, border: '1.5px solid #b42318', color: '#b42318' }}>Reject</button>}
              {sel.status !== 'pending' && <button className="admin-btn" onClick={() => setStatus(sel, 'pending')} disabled={saving} style={{ borderRadius: 0, border: '1.5px solid #e6e8ec' }}>Reopen</button>}
              <button className="admin-btn" onClick={() => setConfirmDelete(sel.id)} style={{ marginLeft: 'auto', borderRadius: 0, border: '1.5px solid #e6e8ec', color: '#b42318' }}>Delete</button>
            </div>
          </div>
        )}
      </AdminModal>

      {/* ── Method editor ── */}
      <AdminModal open={showMethod} onClose={() => setShowMethod(false)} width="min(640px, 96vw)"
        title={methodForm.id ? 'Edit payment method' : 'Add payment method'}
        subtitle="Type image + payment photo + the phone number students pay to">
        <div style={{ display: 'grid', gap: 12 }}>
          <div className="admin-form-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 12 }}>
            <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 700 }}>Name*
              <input value={methodForm.name} onChange={e => setMethodForm(f => ({ ...f, name: e.target.value }))} placeholder="Orange Money" style={{ padding: '10px 12px', border: '1.5px solid #e6e8ec', borderRadius: 0 }} />
            </label>
            <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 700 }}>Pay-to number*
              <input value={methodForm.pay_number} onChange={e => setMethodForm(f => ({ ...f, pay_number: e.target.value }))} placeholder="+232 76 123 456" style={{ padding: '10px 12px', border: '1.5px solid #e6e8ec', borderRadius: 0 }} />
            </label>
            <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 700 }}>Account / merchant name
              <input value={methodForm.pay_name} onChange={e => setMethodForm(f => ({ ...f, pay_name: e.target.value }))} placeholder="J & J Driving School" style={{ padding: '10px 12px', border: '1.5px solid #e6e8ec', borderRadius: 0 }} />
            </label>
            <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 700 }}>Sort order
              <input type="number" value={methodForm.order ?? 0} onChange={e => setMethodForm(f => ({ ...f, order: e.target.value }))} style={{ padding: '10px 12px', border: '1.5px solid #e6e8ec', borderRadius: 0 }} />
            </label>
          </div>
          <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 700 }}>Instructions for students
            <textarea value={methodForm.instructions} onChange={e => setMethodForm(f => ({ ...f, instructions: e.target.value }))} rows={2} placeholder="Dial *144# → Pay → enter number…" style={{ padding: '10px 12px', border: '1.5px solid #e6e8ec', borderRadius: 0 }} />
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 12 }}>
            <div style={{ border: '1.5px dashed #f99652', padding: 12, background: '#fcfcfd' }}>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Type image (logo)</div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <div style={{ width: 64, height: 64, border: '1.5px solid #e6e8ec', background: '#fff', display: 'grid', placeItems: 'center', overflow: 'hidden' }}>
                  {(logoPreview || methodForm.logo) ? <img src={logoPreview || methodForm.logo} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} /> : <span className="material-icons" style={{ color: '#9aa1b1' }}>image</span>}
                </div>
                <label className="admin-btn-sm" style={{ cursor: 'pointer', borderRadius: 0 }}>
                  Choose<input type="file" accept="image/*" onChange={pickFile('logo')} style={{ display: 'none' }} />
                </label>
              </div>
            </div>
            <div style={{ border: '1.5px dashed #f99652', padding: 12, background: '#fcfcfd' }}>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Payment photo (how to pay)</div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <div style={{ width: 64, height: 64, border: '1.5px solid #e6e8ec', background: '#fff', display: 'grid', placeItems: 'center', overflow: 'hidden' }}>
                  {(photoPreview || methodForm.photo) ? <img src={photoPreview || methodForm.photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span className="material-icons" style={{ color: '#9aa1b1' }}>photo_camera</span>}
                </div>
                <label className="admin-btn-sm" style={{ cursor: 'pointer', borderRadius: 0 }}>
                  Choose<input type="file" accept="image/*" onChange={pickFile('photo')} style={{ display: 'none' }} />
                </label>
              </div>
            </div>
          </div>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, fontWeight: 700 }}>
            <input type="checkbox" checked={!!methodForm.is_active} onChange={e => setMethodForm(f => ({ ...f, is_active: e.target.checked }))} />
            Show in the registration form
          </label>
          {saving && progress > 0 && (
            <div style={{ height: 6, background: '#f2f3f5' }}>
              <div style={{ height: '100%', width: `${progress}%`, background: '#f99652', transition: 'width .2s' }} />
            </div>
          )}
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button className="admin-btn" onClick={() => setShowMethod(false)} style={{ borderRadius: 0, border: '1.5px solid #e6e8ec' }}>Cancel</button>
            <button className="admin-btn primary" onClick={saveMethod} disabled={saving} style={{ borderRadius: 0, border: '1.5px solid #f99652' }}>
              {saving ? 'Saving…' : 'Save method'}
            </button>
          </div>
        </div>
      </AdminModal>

      {/* ── Record payment (manual) ── */}
      <AdminModal open={showAdd} onClose={() => setShowAdd(false)} width="min(560px, 96vw)"
        title="Record payment" subtitle="Office cash / mobile-money paid outside the portal">
        <div style={{ display: 'grid', gap: 12 }}>
          <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 700 }}>Student*
            <select value={addForm.application_id} onChange={e => setAddForm(f => ({ ...f, application_id: e.target.value }))} style={{ padding: '10px 12px', border: '1.5px solid #e6e8ec', borderRadius: 0 }}>
              <option value="">Select student…</option>
              {students.map(s => <option key={s.id} value={s.id}>{`${s.surname}, ${s.other_names}`} — {s.application_number} ({s.status})</option>)}
            </select>
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 12 }}>
            <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 700 }}>Amount (SLe)*
              <input inputMode="decimal" value={addForm.amount_paid} onChange={e => setAddForm(f => ({ ...f, amount_paid: e.target.value }))} placeholder="750" style={{ padding: '10px 12px', border: '1.5px solid #e6e8ec', borderRadius: 0 }} />
            </label>
            <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 700 }}>Method
              <select value={addForm.method_id} onChange={e => setAddForm(f => ({ ...f, method_id: e.target.value }))} style={{ padding: '10px 12px', border: '1.5px solid #e6e8ec', borderRadius: 0 }}>
                <option value="">Cash / other</option>
                {methods.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </label>
            <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 700 }}>Payer phone
              <input value={addForm.payer_phone} onChange={e => setAddForm(f => ({ ...f, payer_phone: e.target.value }))} placeholder="+232 76 …" style={{ padding: '10px 12px', border: '1.5px solid #e6e8ec', borderRadius: 0 }} />
            </label>
            <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 700 }}>Status
              <select value={addForm.status} onChange={e => setAddForm(f => ({ ...f, status: e.target.value }))} style={{ padding: '10px 12px', border: '1.5px solid #e6e8ec', borderRadius: 0 }}>
                <option value="pending">Pending</option>
                <option value="verified">Verified</option>
              </select>
            </label>
          </div>
          <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 700 }}>Reference
            <input value={addForm.reference} onChange={e => setAddForm(f => ({ ...f, reference: e.target.value }))} placeholder="Transaction / receipt no." style={{ padding: '10px 12px', border: '1.5px solid #e6e8ec', borderRadius: 0 }} />
          </label>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button className="admin-btn" onClick={() => setShowAdd(false)} style={{ borderRadius: 0, border: '1.5px solid #e6e8ec' }}>Cancel</button>
            <button className="admin-btn primary" onClick={saveAdd} disabled={saving} style={{ borderRadius: 0, border: '1.5px solid #f99652' }}>
              {saving ? 'Saving…' : 'Record payment'}
            </button>
          </div>
        </div>
      </AdminModal>

      {/* ── Receipt print preview ── */}
      <AdminModal open={!!receiptView} onClose={() => setReceiptView(null)} width="min(820px, 96vw)"
        title={receiptView ? `Receipt ${receiptView.number}` : ''}
        subtitle="Print or save as PDF — identical to the emailed copy">
        {receiptView && (
          <div style={{ display: 'grid', gap: 10 }}>
            <iframe title="Receipt" srcDoc={receiptView.html}
              style={{ width: '100%', height: 'min(72vh, 760px)', border: '1.5px solid #e6e8ec', background: '#f2f3f5' }} />
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="admin-btn" onClick={() => setReceiptView(null)} style={{ borderRadius: 0, border: '1.5px solid #e6e8ec' }}>Close</button>
              <button className="admin-btn primary" onClick={() => {
                const blob = new Blob([receiptView.html], { type: 'text/html' })
                const url = URL.createObjectURL(blob)
                const w = window.open(url, '_blank')
                if (w) setTimeout(() => { try { w.print() } catch { /* user closes */ } }, 500)
                else window.location.href = url
                setTimeout(() => URL.revokeObjectURL(url), 120000)
              }} style={{ borderRadius: 0, border: '1.5px solid #f99652' }}>
                <span className="material-icons" style={{ fontSize: 18 }}>print</span> Print / PDF
              </button>
            </div>
          </div>
        )}
      </AdminModal>

      <ConfirmModal open={!!confirmDelete} title="Delete payment?" message="This removes the payment record from the student's balance. This cannot be undone."
        confirmText="Delete payment" onCancel={() => setConfirmDelete(null)} onConfirm={deletePayment} />
      <ConfirmModal open={!!confirmDeleteMethod} title="Delete payment method?" message="Students will no longer see this option during registration."
        confirmText="Delete method" onCancel={() => setConfirmDeleteMethod(null)} onConfirm={deleteMethod} />
      <FeedbackModal {...feedback} onClose={() => setFeedback(f => ({ ...f, open: false }))} />
    </>
  )
}
