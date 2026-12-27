import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Topbar from '../components/Topbar'
import { PageMotion } from '../components/Motion'
import { Badge } from '../components/DataTable'
import AdminModal from '../components/AdminModal'
import FeedbackModal from '../components/FeedbackModal'
import { api, safeGet, uploadWithProgress } from '../api/client'

function formatDate(d) { try { return new Date(d).toISOString().slice(0, 10) } catch { return d || '—' } }
function initials(name) { return (name.trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase() || '??') }

export default function Users() {
  const { setOpen } = useOutletContext()
  const [tab, setTab] = useState('users')
  const [loading, setLoading] = useState(true)

  // real data from API
  const [users, setUsers] = useState([])
  const [groups, setGroups] = useState([])
  const [perms, setPerms] = useState([]) // [{id, app, model, codename, name}]

  const [q, setQ] = useState('')
  const [filterActive, setFilterActive] = useState('all')
  const [filterStaff, setFilterStaff] = useState('all')
  const [filterGroup, setFilterGroup] = useState('all')
  const [selectedIds, setSelectedIds] = useState(new Set())
  const [groupQ, setGroupQ] = useState('')

  const [userForm, setUserForm] = useState(null)
  const [groupForm, setGroupForm] = useState(null)
  const [permFilter, setPermFilter] = useState('')
  const [permAppFilter, setPermAppFilter] = useState('all')
  const [pwdMode, setPwdMode] = useState(false)
  const [saving, setSaving] = useState(false)
  const [progress, setProgress] = useState(0)
  const [feedback, setFeedback] = useState({ open: false, type: 'success', title: '', message: '' })
  const [confirmDeleteUser, setConfirmDeleteUser] = useState(null)
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)

  const flash = (m) => { setFeedback({ open: true, type: 'success', title: 'OK', message: m }) }

  // ── Load real data ──
  const load = async () => {
    setLoading(true)
    try {
      const [uData, gData, pData] = await Promise.all([
        safeGet('/api/admin/cms/users/', null),
        safeGet('/api/admin/cms/groups/', null),
        safeGet('/api/admin/cms/permissions/', null),
      ])
      if (uData?.ok) setUsers(uData.items || [])
      if (gData?.ok) setGroups(gData.items || [])
      if (pData?.ok) setPerms(pData.items || [])
    } catch (e) {
      console.error('Load failed', e)
      setFeedback({ open: true, type: 'error', title: 'Load failed', message: e.message || 'Could not load data. Login as staff.' })
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { load() }, [])

  // group map for quick lookup
  const groupMap = useMemo(() => new Map(groups.map(g => [g.id, g])), [groups])

  // permission catalogue grouped by app
  const permByApp = useMemo(() => {
    const m = {}
    perms.forEach(p => {
      if (!m[p.app]) m[p.app] = {}
      if (!m[p.app][p.model]) m[p.app][p.model] = []
      m[p.app][p.model].push(p)
    })
    return m
  }, [perms])
  const apps = useMemo(() => Object.keys(permByApp).sort(), [permByApp])

  const effectivePerms = (u) => {
    const fromGroups = (u.groups || []).flatMap(gid => groupMap.get(gid)?.permissions || [])
    return [...new Set([...fromGroups, ...(u.user_permissions || [])])]
  }

  const filteredUsers = useMemo(() => {
    return users.filter(u => {
      const hay = `${u.username} ${u.email} ${u.first_name} ${u.last_name}`.toLowerCase()
      if (q && !hay.includes(q.toLowerCase())) return false
      if (filterActive === 'active' && !u.is_active) return false
      if (filterActive === 'inactive' && u.is_active) return false
      if (filterStaff === 'staff' && !u.is_staff) return false
      if (filterStaff === 'nonstaff' && u.is_staff) return false
      if (filterStaff === 'super' && !u.is_superuser) return false
      if (filterGroup !== 'all' && !(u.groups || []).includes(Number(filterGroup))) return false
      return true
    })
  }, [users, q, filterActive, filterStaff, filterGroup])

  const filteredGroups = useMemo(() => {
    return groups.filter(g => !groupQ || g.name.toLowerCase().includes(groupQ.toLowerCase()) || (g.desc || '').toLowerCase().includes(groupQ.toLowerCase()))
  }, [groups, groupQ])

  const toggleSelect = (id) => {
    setSelectedIds(s => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id); else n.add(id)
      return n
    })
  }
  const toggleSelectAll = () => {
    if (selectedIds.size === filteredUsers.length) setSelectedIds(new Set())
    else setSelectedIds(new Set(filteredUsers.map(u => u.id)))
  }

  // ── User actions ──
  const openAddUser = () => {
    setUserForm({ username: '', email: '', first_name: '', last_name: '', password: '', is_active: true, is_staff: false, is_superuser: false, groups: [], user_permissions: [], photo: null })
    setPhotoFile(null); setPhotoPreview(null)
    setPwdMode(true)
  }
  const openEditUser = (u) => {
    setUserForm({ ...u, password: '' })
    setPhotoFile(null); setPhotoPreview(u.photo || null)
    setPwdMode(false)
  }
  const handlePhotoChange = (e) => {
    const f = e.target.files?.[0] || null
    if (!f) return
    if (!/image\/(jpeg|png|webp|gif)/.test(f.type)) { setFeedback({ open: true, type: 'error', title: 'Invalid photo', message: 'Use JPG, PNG, WEBP, GIF' }); return }
    if (f.size > 5 * 1024 * 1024) { setFeedback({ open: true, type: 'error', title: 'Too large', message: 'Max 5 MB' }); return }
    setPhotoFile(f)
    const url = URL.createObjectURL(f)
    setPhotoPreview(url)
    setUserForm(prev => ({ ...prev, photo: url }))
  }

  const saveUser = async (e) => {
    e.preventDefault()
    if (!userForm.username || !userForm.email) {
      setFeedback({ open: true, type: 'error', title: 'Validation', message: 'Username and email are required' })
      return
    }
    if (userForm.id == null && !userForm.password) {
      setFeedback({ open: true, type: 'error', title: 'Validation', message: 'Password is required for new users' })
      return
    }
    if (userForm.password && userForm.password.length < 8) {
      setFeedback({ open: true, type: 'error', title: 'Validation', message: 'Password must be at least 8 characters' })
      return
    }
    setSaving(true); setProgress(0)
    try {
      const payload = {
        username: userForm.username,
        email: userForm.email,
        first_name: userForm.first_name || '',
        last_name: userForm.last_name || '',
        is_active: !!userForm.is_active,
        is_staff: !!userForm.is_staff,
        is_superuser: !!userForm.is_superuser,
        groups: userForm.groups || [],
        user_permissions: userForm.user_permissions || [],
      }
      if (userForm.password) payload.password = userForm.password
      let res
      if (userForm.id) {
        res = await api.put(`/api/admin/cms/users/${userForm.id}/`, payload)
      } else {
        res = await api.post('/api/admin/cms/users/', payload)
      }
      const saved = res?.item || res
      if (userForm.id) {
        setUsers(list => list.map(x => x.id === userForm.id ? { ...x, ...saved, password: undefined } : x))
        setFeedback({ open: true, type: 'success', title: 'User updated', message: `${saved.username} updated — live` })
      } else {
        setUsers(list => [saved, ...list])
        if (res?.email_sent === false) {
          setFeedback({ open: true, type: 'error', title: 'User created — email not sent', message: `${saved.username} created — live, but the credentials email to ${saved.email} could not be sent. Share the password securely.` })
        } else {
          setFeedback({ open: true, type: 'success', title: 'User created', message: `${saved.username} created — credentials emailed to ${saved.email}` })
        }
      }
      setUserForm(null); setPhotoFile(null); setPhotoPreview(null)
      await load() // refresh
    } catch (err) {
      setFeedback({ open: true, type: 'error', title: 'Save failed', message: err.message || 'Save failed' })
    } finally { setSaving(false); setProgress(0) }
  }

  const deleteUser = async (id) => {
    const u = users.find(x => x.id === id)
    if (u?.is_superuser && users.filter(x => x.is_superuser).length === 1) {
      setFeedback({ open: true, type: 'error', title: 'Cannot delete', message: 'Cannot delete the last superuser' })
      return
    }
    setSaving(true)
    try {
      await api.del(`/api/admin/cms/users/${id}/`)
      setUsers(list => list.filter(x => x.id !== id))
      setFeedback({ open: true, type: 'success', title: 'Deleted', message: 'User deleted — live' })
    } catch (err) {
      setFeedback({ open: true, type: 'error', title: 'Delete failed', message: err.message || 'Delete failed' })
    } finally { setSaving(false); setConfirmDeleteUser(null) }
  }

  const bulkAction = async (action) => {
    if (!selectedIds.size) {
      setFeedback({ open: true, type: 'error', title: 'Bulk', message: 'Select at least one user' })
      return
    }
    setSaving(true)
    try {
      if (action === 'delete') {
        if (!window.confirm(`Delete ${selectedIds.size} user(s)?`)) return
        for (const id of selectedIds) {
          await api.del(`/api/admin/cms/users/${id}/`)
        }
        setUsers(l => l.filter(u => !selectedIds.has(u.id)))
        setSelectedIds(new Set())
        setFeedback({ open: true, type: 'success', title: 'Bulk', message: `Deleted ${selectedIds.size} user(s)` })
      } else {
        const patch = {}
        if (action === 'activate') patch.is_active = true
        if (action === 'deactivate') patch.is_active = false
        if (action === 'make_staff') patch.is_staff = true
        if (action === 'remove_staff') { patch.is_staff = false; patch.is_superuser = false }
        for (const id of selectedIds) {
          await api.patch(`/api/admin/cms/users/${id}/`, patch)
        }
        setUsers(l => l.map(u => selectedIds.has(u.id) ? { ...u, ...patch } : u))
        setFeedback({ open: true, type: 'success', title: 'Bulk', message: `${action} → ${selectedIds.size} user(s) — live` })
      }
    } catch (err) {
      setFeedback({ open: true, type: 'error', title: 'Bulk failed', message: err.message || 'Bulk failed' })
    } finally { setSaving(false) }
  }

  const toggleUserActive = async (u) => {
    try {
      await api.patch(`/api/admin/cms/users/${u.id}/`, { is_active: !u.is_active })
      setUsers(l => l.map(x => x.id === u.id ? { ...x, is_active: !x.is_active } : x))
      flash(`${u.username} ${u.is_active ? 'disabled' : 'enabled'} — live`)
    } catch (err) {
      setFeedback({ open: true, type: 'error', title: 'Update failed', message: err.message || 'Failed' })
    }
  }

  // ── Group actions ──
  const openAddGroup = () => setGroupForm({ name: '', desc: '', permissions: [] })
  const openEditGroup = (g) => setGroupForm({ ...g })

  const saveGroup = async (e) => {
    e.preventDefault()
    if (!groupForm.name) {
      setFeedback({ open: true, type: 'error', title: 'Validation', message: 'Group name is required' })
      return
    }
    setSaving(true)
    try {
      const payload = { name: groupForm.name, permissions: groupForm.permissions || [] }
      let res
      if (groupForm.id) {
        res = await api.put(`/api/admin/cms/groups/${groupForm.id}/`, payload)
      } else {
        res = await api.post('/api/admin/cms/groups/', payload)
      }
      const saved = res?.item || res
      if (groupForm.id) {
        setGroups(l => l.map(x => x.id === groupForm.id ? saved : x))
        setFeedback({ open: true, type: 'success', title: 'Group updated', message: `${saved.name} updated — live` })
      } else {
        setGroups(l => [saved, ...l])
        setFeedback({ open: true, type: 'success', title: 'Group created', message: `${saved.name} created — live` })
      }
      setGroupForm(null)
      await load()
    } catch (err) {
      setFeedback({ open: true, type: 'error', title: 'Save failed', message: err.message || 'Save failed' })
    } finally { setSaving(false) }
  }

  const deleteGroup = async (id) => {
    if (!window.confirm('Delete this group? Members will lose its permissions.')) return
    setSaving(true)
    try {
      await api.del(`/api/admin/cms/groups/${id}/`)
      setGroups(l => l.filter(x => x.id !== id))
      // remove from users locally
      setUsers(l => l.map(u => ({ ...u, groups: (u.groups || []).filter(gid => gid !== id) })))
      setFeedback({ open: true, type: 'success', title: 'Deleted', message: 'Group deleted — live' })
    } catch (err) {
      setFeedback({ open: true, type: 'error', title: 'Delete failed', message: err.message || 'Delete failed' })
    } finally { setSaving(false) }
  }

  const withPhoto = users.filter(u => u.photo).length
  const activeCount = users.filter(u => u.is_active).length
  const staffCount = users.filter(u => u.is_staff).length

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '40vh' }}>
        <div style={{ fontSize: 12, color: '#9aa1b1' }}>Loading users & groups…</div>
      </div>
    )
  }

  return (
    <>
      <Topbar title="Users & Groups" subtitle="Manage staff, permissions and profile photos — mirrors Django auth.User / auth.Group" onMenu={() => setOpen(v => !v)} actions={
        tab === 'users'
          ? <button className="admin-primary-btn" onClick={openAddUser} style={{ borderRadius: 0, border: '1.5px solid #f99652' }}><span className="material-icons" style={{ fontSize: 18 }}>person_add</span> Add user</button>
          : tab === 'groups'
            ? <button className="admin-primary-btn" onClick={openAddGroup} style={{ borderRadius: 0, border: '1.5px solid #f99652' }}><span className="material-icons" style={{ fontSize: 18 }}>group_add</span> Add group</button>
            : null
      } />
      <PageMotion className="admin-content">
        {/* stats */}
        <div className="admin-stats-grid" style={{ gridTemplateColumns: 'repeat(5,1fr)' }}>
          <div className="admin-stat-card"><div className="admin-stat-head"><span className="admin-stat-label">Total Users</span><span className="admin-stat-icon" style={{ background: '#f99652' }}><span className="material-icons" style={{ fontSize: 18 }}>people</span></span></div><div className="admin-stat-value">{users.length}</div><div style={{ fontSize: 11, color: '#9aa1b1' }}>{activeCount} active • {users.length - activeCount} inactive</div></div>
          <div className="admin-stat-card"><div className="admin-stat-head"><span className="admin-stat-label">Staff</span><span className="admin-stat-icon" style={{ background: '#964905' }}><span className="material-icons" style={{ fontSize: 18 }}>admin_panel_settings</span></span></div><div className="admin-stat-value">{staffCount}</div><div style={{ fontSize: 11, color: '#9aa1b1' }}>{users.filter(u => u.is_superuser).length} superusers</div></div>
          <div className="admin-stat-card"><div className="admin-stat-head"><span className="admin-stat-label">With Photo</span><span className="admin-stat-icon" style={{ background: '#554339' }}><span className="material-icons" style={{ fontSize: 18 }}>photo_camera</span></span></div><div className="admin-stat-value">{withPhoto}</div><div style={{ fontSize: 11, color: '#9aa1b1' }}>{users.length - withPhoto} without</div></div>
          <div className="admin-stat-card"><div className="admin-stat-head"><span className="admin-stat-label">Groups</span><span className="admin-stat-icon" style={{ background: '#0f5132' }}><span className="material-icons" style={{ fontSize: 18 }}>groups</span></span></div><div className="admin-stat-value">{groups.length}</div><div style={{ fontSize: 11, color: '#9aa1b1' }}>{groups.filter(g => users.some(u => (u.groups || []).includes(g.id))).length} with members</div></div>
          <div className="admin-stat-card"><div className="admin-stat-head"><span className="admin-stat-label">Permissions</span><span className="admin-stat-icon" style={{ background: '#1f2937' }}><span className="material-icons" style={{ fontSize: 18 }}>key</span></span></div><div className="admin-stat-value">{perms.length}</div><div style={{ fontSize: 11, color: '#9aa1b1' }}>across {apps.length} apps</div></div>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          {[
            { id: 'users', label: 'Users', icon: 'person' },
            { id: 'groups', label: 'Groups', icon: 'groups' },
            { id: 'perms', label: 'Permission catalogue', icon: 'key' },
          ].map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} className={tab === t.id ? 'admin-btn primary' : 'admin-btn'} style={{ borderRadius: 0, border: tab === t.id ? '1.5px solid #f99652' : '1.5px solid #e6e8ec' }}><span className="material-icons" style={{ fontSize: 18 }}>{t.icon}</span> {t.label}</button>
          ))}
          <span style={{ marginLeft: 'auto', alignSelf: 'center', fontSize: 11, color: '#9aa1b1' }}>Django parity: auth.User / auth.Group • config.Profile photo • <code style={{ fontSize: 11 }}>/api/admin/cms/users/</code></span>
        </div>

        {/* Users tab */}
        {tab === 'users' && (
          <>
            <div className="admin-card" style={{ marginBottom: 12 }}>
              <div className="admin-card-body" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <label className="admin-search" style={{ minWidth: 240 }}><span className="material-icons" style={{ fontSize: 18, color: '#9aa1b1' }}>search</span><input placeholder="Search username, email, name…" value={q} onChange={e => setQ(e.target.value)} /></label>
                <select className="admin-filter" value={filterActive} onChange={e => setFilterActive(e.target.value)}><option value="all">All status</option><option value="active">Active</option><option value="inactive">Inactive</option></select>
                <select className="admin-filter" value={filterStaff} onChange={e => setFilterStaff(e.target.value)}><option value="all">All roles</option><option value="staff">Staff only</option><option value="nonstaff">Non-staff</option><option value="super">Superusers</option></select>
                <select className="admin-filter" value={filterGroup} onChange={e => setFilterGroup(e.target.value)}><option value="all">All groups</option>{groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
                <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
                  <select className="admin-filter" defaultValue="" onChange={e => { if (e.target.value) bulkAction(e.target.value); e.target.value = '' }}><option value="" disabled>Bulk actions…</option><option value="activate">Activate</option><option value="deactivate">Deactivate</option><option value="make_staff">Make staff</option><option value="remove_staff">Remove staff</option><option value="delete">Delete</option></select>
                </div>
              </div>
            </div>

            <div className="admin-card">
              <div className="admin-card-header">
                <div><h2>Users — {filteredUsers.length} of {users.length}</h2><p>Live from API • Click name to edit • POST/PUT /api/admin/cms/users/</p></div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span style={{ fontSize: 11, color: '#6b7280' }}>{selectedIds.size ? `${selectedIds.size} selected` : ''}</span>
                  <a href="/django-admin/auth/user/" className="admin-btn" style={{ textDecoration: 'none', borderRadius: 0, border: '1.5px solid #e6e8ec' }}>Open Django →</a>
                </div>
              </div>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th><input type="checkbox" checked={selectedIds.size === filteredUsers.length && filteredUsers.length > 0} onChange={toggleSelectAll} /></th>
                      <th>Preview</th>
                      <th>Username</th>
                      <th>Email</th>
                      <th>Name</th>
                      <th>Groups</th>
                      <th>Role</th>
                      <th>Active</th>
                      <th>Joined</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map(u => {
                      const eff = effectivePerms(u).length
                      return (
                        <tr key={u.id} style={{ background: selectedIds.has(u.id) ? '#fff7ed' : undefined }}>
                          <td><input type="checkbox" checked={selectedIds.has(u.id)} onChange={() => toggleSelect(u.id)} /></td>
                          <td>
                            <div style={{ width: 36, height: 36, borderRadius: 0, overflow: 'hidden', border: '1.5px solid #f99652', background: '#fff', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 12 }}>
                              {u.photo ? <img src={u.photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : initials(`${u.first_name} ${u.last_name}`.trim() || u.username)}
                            </div>
                          </td>
                          <td><a onClick={() => openEditUser(u)} style={{ fontWeight: 800, color: '#1f2937', cursor: 'pointer', textDecoration: 'none', fontFamily: 'monospace', fontSize: 12 }}>{u.username}</a>{u.is_superuser && <span className="admin-badge warning" style={{ marginLeft: 6 }}>SUPER</span>}</td>
                          <td style={{ fontSize: 12 }}>{u.email}</td>
                          <td><div style={{ fontSize: 12, fontWeight: 600 }}>{`${u.first_name} ${u.last_name}`.trim() || '—'}</div><div style={{ fontSize: 11, color: '#6b7280' }}>{eff} perms • {(u.groups || []).length} groups</div></td>
                          <td>
                            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', maxWidth: 160 }}>
                              {(u.groups || []).map(gid => { const g = groupMap.get(gid); return g ? <span key={gid} className="admin-badge neutral" style={{ fontSize: 10 }}>{g.name}</span> : null })}
                              {!(u.groups || []).length && <span style={{ fontSize: 11, color: '#9aa1b1' }}>—</span>}
                            </div>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                              {u.is_staff ? <Badge tone="warning">STAFF</Badge> : <Badge tone="neutral">USER</Badge>}
                              {u.is_superuser && <Badge tone="warning">SUPER</Badge>}
                            </div>
                          </td>
                          <td>{u.is_active ? <Badge tone="success">Active</Badge> : <Badge tone="danger">Inactive</Badge>}</td>
                          <td style={{ fontSize: 11, color: '#6b7280' }}>{formatDate(u.date_joined)}</td>
                          <td>
                            <div className="admin-actions-row">
                              <button className="admin-btn-sm" onClick={() => openEditUser(u)} style={{ borderRadius: 0, border: '1.5px solid #e6e8ec' }}>Edit</button>
                              <button className="admin-btn-sm" onClick={() => toggleUserActive(u)} style={{ borderRadius: 0 }}>{u.is_active ? 'Disable' : 'Enable'}</button>
                              <button className="admin-btn-sm danger" onClick={() => setConfirmDeleteUser(u.id)} style={{ borderRadius: 0 }}>Delete</button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                    {!filteredUsers.length && <tr><td colSpan={10} style={{ textAlign: 'center', padding: 22, color: '#6b7280' }}>No users match filters</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* Groups tab */}
        {tab === 'groups' && (
          <>
            <div className="admin-card" style={{ marginBottom: 12 }}>
              <div className="admin-card-body" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <label className="admin-search" style={{ minWidth: 260 }}><span className="material-icons" style={{ fontSize: 18, color: '#9aa1b1' }}>search</span><input placeholder="Search groups…" value={groupQ} onChange={e => setGroupQ(e.target.value)} /></label>
                <span style={{ marginLeft: 'auto', fontSize: 11, color: '#9aa1b1' }}>Django: auth.Group • members = User.groups M2M</span>
              </div>
            </div>

            {groupForm && (
              <div className="admin-card" style={{ marginBottom: 14, borderColor: '#f99652', borderRadius: 0, borderWidth: '1.5px' }}>
                <div className="admin-card-header"><h2>{groupForm.id ? `Edit group — ${groupForm.name}` : 'Add group'}</h2><button className="admin-btn" onClick={() => setGroupForm(null)} style={{ borderRadius: 0, border: '1.5px solid #e6e8ec' }}>Close</button></div>
                <form onSubmit={saveGroup} className="admin-card-body">
                  <div className="admin-form-grid">
                    <div className="admin-field"><label>Name *</label><input required value={groupForm.name} onChange={e => setGroupForm({ ...groupForm, name: e.target.value })} placeholder="Editors" style={{ borderRadius: 0, border: '1.5px solid #f99652' }} /></div>
                    <div className="admin-field"><label>Description</label><input value={groupForm.desc || ''} onChange={e => setGroupForm({ ...groupForm, desc: e.target.value })} placeholder="Short role description" style={{ borderRadius: 0 }} /></div>
                  </div>

                  <div style={{ marginTop: 16 }}>
                    <label style={{ fontSize: 12, fontWeight: 700, color: '#344054', display: 'block', marginBottom: 6 }}>Permissions — real Django permissions (integer IDs)</label>
                    <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
                      <input placeholder="Filter permissions…" value={permFilter} onChange={e => setPermFilter(e.target.value)} style={{ flex: 1, padding: '8px 10px', border: '1px solid #e6e8ec', borderRadius: 0, fontSize: 12 }} />
                      <select value={permAppFilter} onChange={e => setPermAppFilter(e.target.value)} className="admin-filter" style={{ borderRadius: 0 }}><option value="all">All apps</option>{apps.map(a => <option key={a} value={a}>{a}</option>)}</select>
                    </div>
                    <div style={{ border: '1.5px solid #e6e8ec', borderRadius: 0, maxHeight: 360, overflow: 'auto' }}>
                      {apps.filter(a => permAppFilter === 'all' || a === permAppFilter).map(app => (
                        <div key={app} style={{ borderBottom: '1px solid #f2f3f5' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', background: '#fcfcfd', position: 'sticky', top: 0 }}>
                            <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase', color: '#6b7280' }}>{app}</span>
                            <button type="button" className="admin-btn-sm" onClick={() => {
                              const ids = perms.filter(p => p.app === app).map(p => p.id)
                              const allSelected = ids.every(id => (groupForm.permissions || []).includes(id))
                              setGroupForm({ ...groupForm, permissions: allSelected ? groupForm.permissions.filter(id => !ids.includes(id)) : [...new Set([...(groupForm.permissions || []), ...ids])] })
                            }} style={{ marginLeft: 'auto', fontSize: 11, borderRadius: 0 }}>Toggle app</button>
                          </div>
                          {Object.keys(permByApp[app] || {}).map(model => (
                            <div key={model} style={{ padding: '6px 10px' }}>
                              <div style={{ fontSize: 12, fontWeight: 700, color: '#344054', marginBottom: 4 }}>{model}</div>
                              <div style={{ display: 'grid', gap: 4 }}>
                                {(permByApp[app][model] || []).filter(p => !permFilter || `${p.codename} ${p.name}`.toLowerCase().includes(permFilter.toLowerCase())).map(p => {
                                  const checked = (groupForm.permissions || []).includes(p.id)
                                  return (
                                    <label key={p.id} style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '6px 8px', borderRadius: 0, background: checked ? '#fff7ed' : '#fff', border: '1px solid #f2f3f5' }}>
                                      <input type="checkbox" checked={checked} onChange={e => {
                                        const next = e.target.checked
                                          ? [...(groupForm.permissions || []), p.id]
                                          : (groupForm.permissions || []).filter(x => x !== p.id)
                                        setGroupForm({ ...groupForm, permissions: next })
                                      }} />
                                      <span style={{ fontSize: 12 }}>{p.name} <span style={{ color: '#9aa1b1', fontFamily: 'monospace', fontSize: 11 }}>— {p.app}.{p.codename} #{p.id}</span></span>
                                    </label>
                                  )
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                    <div style={{ fontSize: 11, color: '#6b7280', marginTop: 6 }}>{(groupForm.permissions || []).length} selected</div>
                  </div>

                  <div className="admin-form-actions">
                    <button type="button" className="admin-btn" onClick={() => setGroupForm(null)} style={{ borderRadius: 0, border: '1.5px solid #e6e8ec' }}>Cancel</button>
                    <button className="admin-btn primary" type="submit" style={{ borderRadius: 0, border: '1.5px solid #f99652' }} disabled={saving}>{saving ? 'Saving…' : groupForm.id ? 'Save group' : 'Create group'}</button>
                  </div>
                </form>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(320px,1fr))', gap: 14 }}>
              {filteredGroups.map(g => {
                const memberUsers = users.filter(u => (u.groups || []).includes(g.id))
                return (
                  <div key={g.id} className="admin-card" style={{ borderRadius: 0, border: '1.5px solid #e6e8ec' }}>
                    <div style={{ padding: 14 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                        <span className="material-icons" style={{ color: '#f99652', background: '#fff7ed', borderRadius: 0, padding: 6, border: '1.5px solid #f99652' }}>group</span>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 800, fontSize: 14 }}>{g.name}</div>
                          <div style={{ fontSize: 11, color: '#6b7280' }}>{g.desc || '—'}</div>
                        </div>
                        <span className="admin-badge neutral">{memberUsers.length} members</span>
                      </div>
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 10, minHeight: 24 }}>
                        {(g.permissions || []).slice(0, 6).map(pid => {
                          const p = perms.find(x => x.id === pid)
                          return p ? <span key={pid} style={{ fontSize: 10, fontFamily: 'monospace', background: '#f2f3f5', border: '1px solid #e6e8ec', borderRadius: 999, padding: '2px 6px' }}>{p.codename}</span> : null
                        })}
                        {(g.permissions || []).length > 6 && <span style={{ fontSize: 10, color: '#6b7280' }}>+{(g.permissions || []).length - 6} more</span>}
                      </div>
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 10 }}>
                        {memberUsers.slice(0, 6).map(u => <span key={u.id} style={{ width: 24, height: 24, borderRadius: 0, overflow: 'hidden', background: '#0f5132', color: '#fff', display: 'grid', placeItems: 'center', fontSize: 10, fontWeight: 700, border: '1px solid #fff' }} title={u.username}>{u.photo ? <img src={u.photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : initials(`${u.first_name} ${u.last_name}`.trim() || u.username)}</span>)}
                        {!memberUsers.length && <span style={{ fontSize: 11, color: '#9aa1b1' }}>No members</span>}
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="admin-btn-sm" onClick={() => openEditGroup(g)} style={{ borderRadius: 0 }}>Edit / Permissions</button>
                        <button className="admin-btn-sm danger" onClick={() => deleteGroup(g.id)} style={{ borderRadius: 0 }}>Delete</button>
                        <span style={{ marginLeft: 'auto', fontSize: 11, color: '#9aa1b1', alignSelf: 'center' }}>{(g.permissions || []).length} perms</span>
                      </div>
                    </div>
                  </div>
                )
              })}
              {!filteredGroups.length && <div className="admin-card"><div style={{ padding: 20, textAlign: 'center', color: '#6b7280' }}>No groups match search</div></div>}
            </div>
          </>
        )}

        {/* Permissions catalogue */}
        {tab === 'perms' && (
          <div className="admin-card">
            <div className="admin-card-header">
              <div><h2>Permission catalogue</h2><p>{perms.length} permissions • auth / cms / config • Real Django permission IDs</p></div>
              <div style={{ display: 'flex', gap: 6 }}>
                <input placeholder="Filter codename…" value={permFilter} onChange={e => setPermFilter(e.target.value)} style={{ padding: '8px 10px', border: '1.5px solid #e6e8ec', borderRadius: 0, fontSize: 12, minWidth: 200 }} />
                <select className="admin-filter" value={permAppFilter} onChange={e => setPermAppFilter(e.target.value)} style={{ borderRadius: 0 }}><option value="all">All apps</option>{apps.map(a => <option key={a} value={a}>{a}</option>)}</select>
              </div>
            </div>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>ID</th><th>App</th><th>Model</th><th>Codename</th><th>Name</th><th>Granted to</th></tr></thead>
                <tbody>
                  {perms.filter(p => {
                    if (permAppFilter !== 'all' && p.app !== permAppFilter) return false
                    if (permFilter && !(`${p.codename} ${p.name} ${p.app}.${p.codename}`.toLowerCase().includes(permFilter.toLowerCase()))) return false
                    return true
                  }).slice(0, 200).map(p => {
                    const groupsWith = groups.filter(g => (g.permissions || []).includes(p.id)).map(g => g.name)
                    const usersWith = users.filter(u => effectivePerms(u).includes(p.id)).length
                    return (
                      <tr key={p.id}>
                        <td style={{ fontFamily: 'monospace', fontSize: 11, color: '#9aa1b1' }}>#{p.id}</td>
                        <td><span className="admin-badge neutral">{p.app}</span></td>
                        <td style={{ fontWeight: 600 }}>{p.model}</td>
                        <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{p.codename}</td>
                        <td style={{ fontSize: 12 }}>{p.name}</td>
                        <td style={{ fontSize: 11, color: '#6b7280' }}>{groupsWith.length ? groupsWith.join(', ') : '—'} <span style={{ color: '#9aa1b1' }}>• {usersWith} users</span></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div style={{ padding: 10, fontSize: 11, color: '#9aa1b1', textAlign: 'right' }}>Django generates add/change/delete/view per model • Superusers have all implied</div>
          </div>
        )}

        {/* Add/Edit user modal */}
        <AdminModal open={!!userForm} onClose={() => { setUserForm(null); setPhotoFile(null); setPhotoPreview(null); setProgress(0) }} title={userForm?.id ? `Edit user — ${userForm.username}` : 'Add user'} subtitle="Straight corners • Orange outline • POST/PUT /api/admin/cms/users/" width="min(760px, 96vw)">
          {userForm && (
            <form onSubmit={saveUser}>
              <div className="admin-form-grid">
                <div className="admin-field"><label>Username *</label><input required value={userForm.username} onChange={e => setUserForm({ ...userForm, username: e.target.value })} placeholder="john.doe" style={{ borderRadius: 0, border: '1.5px solid #f99652' }} /></div>
                <div className="admin-field"><label>Email *</label><input required type="email" value={userForm.email} onChange={e => setUserForm({ ...userForm, email: e.target.value })} placeholder="john@jandj.com" style={{ borderRadius: 0, border: '1.5px solid #f99652' }} /></div>
                <div className="admin-field"><label>First name</label><input value={userForm.first_name || ''} onChange={e => setUserForm({ ...userForm, first_name: e.target.value })} style={{ borderRadius: 0 }} /></div>
                <div className="admin-field"><label>Last name</label><input value={userForm.last_name || ''} onChange={e => setUserForm({ ...userForm, last_name: e.target.value })} style={{ borderRadius: 0 }} /></div>
                <div className="admin-field"><label>Password {userForm.id ? '(leave blank to keep)' : '*'}</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input type={pwdMode ? 'text' : 'password'} value={userForm.password || ''} onChange={e => setUserForm({ ...userForm, password: e.target.value })} placeholder={userForm.id ? '••••••••' : 'At least 8 characters'} style={{ flex: 1, borderRadius: 0, border: '1.5px solid #f99652' }} />
                    <button type="button" className="admin-btn" onClick={() => setPwdMode(v => !v)} style={{ borderRadius: 0, border: '1.5px solid #e6e8ec' }}><span className="material-icons" style={{ fontSize: 18 }}>{pwdMode ? 'visibility_off' : 'visibility'}</span></button>
                  </div>
                </div>
                <div className="admin-field"><label>Active</label>
                  <label style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '10px 12px', border: '1.5px solid #e6e8ec', borderRadius: 0, background: userForm.is_active ? '#e8f5ee' : '#fef3f2' }}>
                    <input type="checkbox" checked={userForm.is_active} onChange={e => setUserForm({ ...userForm, is_active: e.target.checked })} /> {userForm.is_active ? 'Active' : 'Inactive'} — user can log in
                  </label>
                </div>
                <div className="admin-field"><label>Staff</label>
                  <label style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '10px 12px', border: '1.5px solid #e6e8ec', borderRadius: 0, background: userForm.is_staff ? '#fff7ed' : '#fcfcfd' }}>
                    <input type="checkbox" checked={userForm.is_staff} onChange={e => setUserForm({ ...userForm, is_staff: e.target.checked })} /> Staff — can access admin
                  </label>
                </div>
                <div className="admin-field"><label>Superuser</label>
                  <label style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '10px 12px', border: '1.5px solid #e6e8ec', borderRadius: 0, background: userForm.is_superuser ? '#fff7ed' : '#fcfcfd' }}>
                    <input type="checkbox" checked={userForm.is_superuser} onChange={e => setUserForm({ ...userForm, is_superuser: e.target.checked })} /> Superuser — all permissions
                  </label>
                </div>
                <div className="admin-field"><label>Groups</label>
                  <div style={{ display: 'grid', gap: 4, border: '1.5px solid #e6e8ec', borderRadius: 0, maxHeight: 180, overflow: 'auto', padding: 6 }}>
                    {groups.map(g => (
                      <label key={g.id} style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '6px 8px', background: (userForm.groups || []).includes(g.id) ? '#fff7ed' : '#fff', border: '1px solid #f2f3f5' }}>
                        <input type="checkbox" checked={(userForm.groups || []).includes(g.id)} onChange={e => {
                          const next = e.target.checked ? [...(userForm.groups || []), g.id] : (userForm.groups || []).filter(x => x !== g.id)
                          setUserForm({ ...userForm, groups: next })
                        }} />
                        <span style={{ fontSize: 12 }}>{g.name}</span>
                      </label>
                    ))}
                    {!groups.length && <span style={{ fontSize: 11, color: '#9aa1b1' }}>No groups yet</span>}
                  </div>
                </div>
              </div>
              <div className="admin-form-actions">
                <button type="button" className="admin-btn" onClick={() => { setUserForm(null); setPhotoFile(null); setPhotoPreview(null) }} style={{ borderRadius: 0, border: '1.5px solid #e6e8ec' }}>Cancel</button>
                <button className="admin-btn primary" type="submit" style={{ borderRadius: 0, border: '1.5px solid #f99652' }} disabled={saving}>{saving ? 'Saving…' : userForm.id ? 'Save user' : 'Create user'}</button>
              </div>
            </form>
          )}
        </AdminModal>

        {/* Delete confirmation */}
        <AdminModal open={!!confirmDeleteUser} onClose={() => setConfirmDeleteUser(null)} title="Confirm delete" subtitle="DELETE /api/admin/cms/users/<id>/">
          <p style={{ fontSize: 13, color: '#475467' }}>Delete this user? This cannot be undone.</p>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 12 }}>
            <button className="admin-btn" onClick={() => setConfirmDeleteUser(null)} style={{ borderRadius: 0, border: '1.5px solid #e6e8ec' }}>Cancel</button>
            <button className="admin-btn primary" onClick={() => deleteUser(confirmDeleteUser)} disabled={saving} style={{ borderRadius: 0, background: '#b42318', borderColor: '#b42318' }}>{saving ? 'Deleting…' : 'Yes, delete'}</button>
          </div>
        </AdminModal>

        <FeedbackModal open={feedback.open} type={feedback.type} title={feedback.title} message={feedback.message} onClose={() => setFeedback({ ...feedback, open: false })} />
      </PageMotion>
    </>
  )
}