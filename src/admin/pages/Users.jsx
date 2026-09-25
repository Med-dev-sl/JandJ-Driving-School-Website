import { useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Topbar from '../components/Topbar'
import { PageMotion } from '../components/Motion'
import { Badge } from '../components/DataTable'
import AdminModal from '../components/AdminModal'
import FeedbackModal from '../components/FeedbackModal'
import { api, uploadWithProgress } from '../api/client'

// ── Permission catalogue mirroring Django (app_label • model • codename) ──
const PERM_APPS = [
  { app: 'auth', models: [
    { model:'user', perms: [{ codename:'add_user', name:'Can add user' },{ codename:'change_user', name:'Can change user' },{ codename:'delete_user', name:'Can delete user' },{ codename:'view_user', name:'Can view user' }] },
    { model:'group', perms: [{ codename:'add_group', name:'Can add group' },{ codename:'change_group', name:'Can change group' },{ codename:'delete_group', name:'Can delete group' },{ codename:'view_group', name:'Can view group' }] },
  ]},
  { app: 'cms', models: [
    { model:'homebanner', perms: [{codename:'add_homebanner',name:'Can add home banner'},{codename:'change_homebanner',name:'Can change home banner'},{codename:'delete_homebanner',name:'Can delete home banner'},{codename:'view_homebanner',name:'Can view home banner'}]},
    { model:'homemission', perms: [{codename:'add_homemission',name:'Can add home mission'},{codename:'change_homemission',name:'Can change home mission'},{codename:'delete_homemission',name:'Can delete home mission'},{codename:'view_homemission',name:'Can view home mission'}]},
    { model:'course', perms: [{codename:'add_course',name:'Can add program/course'},{codename:'change_course',name:'Can change program/course'},{codename:'delete_course',name:'Can delete program/course'},{codename:'view_course',name:'Can view program/course'}]},
    { model:'contactinquiry', perms: [{codename:'add_contactinquiry',name:'Can add contact inquiry'},{codename:'change_contactinquiry',name:'Can change contact inquiry'},{codename:'delete_contactinquiry',name:'Can delete contact inquiry'},{codename:'view_contactinquiry',name:'Can view contact inquiry'}]},
    { model:'galleryitem', perms: [{codename:'add_galleryitem',name:'Can add gallery item'},{codename:'change_galleryitem',name:'Can change gallery item'},{codename:'delete_galleryitem',name:'Can delete gallery item'},{codename:'view_galleryitem',name:'Can view gallery item'}]},
    { model:'testimonial', perms: [{codename:'add_testimonial',name:'Can add testimonial'},{codename:'change_testimonial',name:'Can change testimonial'},{codename:'delete_testimonial',name:'Can delete testimonial'},{codename:'view_testimonial',name:'Can view testimonial'}]},
    { model:'aboutpage', perms: [{codename:'add_aboutpage',name:'Can add about page'},{codename:'change_aboutpage',name:'Can change about page'},{codename:'delete_aboutpage',name:'Can delete about page'},{codename:'view_aboutpage',name:'Can view about page'}]},
    { model:'sitefooter', perms: [{codename:'add_sitefooter',name:'Can add site footer'},{codename:'change_sitefooter',name:'Can change site footer'},{codename:'delete_sitefooter',name:'Can delete site footer'},{codename:'view_sitefooter',name:'Can view site footer'}]},
    { model:'language', perms: [{codename:'add_language',name:'Can add language'},{codename:'change_language',name:'Can change language'},{codename:'delete_language',name:'Can delete language'},{codename:'view_language',name:'Can view language'}]},
  ]},
  { app: 'config', models: [
    { model:'studentapplication', perms: [{codename:'add_studentapplication',name:'Can add student registration'},{codename:'change_studentapplication',name:'Can change student registration'},{codename:'delete_studentapplication',name:'Can delete student registration'},{codename:'view_studentapplication',name:'Can view student registration'}]},
    { model:'profile', perms: [{codename:'add_profile',name:'Can add profile'},{codename:'change_profile',name:'Can change profile'},{codename:'delete_profile',name:'Can delete profile'},{codename:'view_profile',name:'Can view profile'}]},
    { model:'country', perms: [{codename:'add_country',name:'Can add country'},{codename:'change_country',name:'Can change country'},{codename:'delete_country',name:'Can delete country'},{codename:'view_country',name:'Can view country'}]},
  ]},
]
const ALL_PERMS = PERM_APPS.flatMap(a => a.models.flatMap(m => m.perms.map(p=> ({ ...p, app:a.app, model:m.model, id:`${a.app}.${p.codename}` }))))

// ── helpers ──
function formatDate(d){ try{ return new Date(d).toISOString().slice(0,10)}catch{ return d } }
function initials(name){ return (name.trim().split(/\s+/).slice(0,2).map(p=>p[0]).join('').toUpperCase()||'??') }

// ── component ──
export default function Users(){
  const { setOpen } = useOutletContext()
  const [tab, setTab] = useState('users') // users | groups | perms
  const [toast, setToast] = useState('')
  const [q, setQ] = useState('')
  const [filterActive, setFilterActive] = useState('all')
  const [filterStaff, setFilterStaff] = useState('all')
  const [filterGroup, setFilterGroup] = useState('all')
  const [selectedIds, setSelectedIds] = useState(new Set())
  const [groupQ, setGroupQ] = useState('')

  const [groups, setGroups] = useState([
    { id:1, name:'Administrators', permissions:['auth.add_user','auth.change_user','auth.delete_user','auth.view_user','auth.add_group','auth.change_group','cms.add_course','cms.change_course','cms.delete_course','config.add_studentapplication','config.change_studentapplication'], desc:'Full access to CMS & registrations' },
    { id:2, name:'Editors', permissions:['cms.add_course','cms.change_course','cms.view_course','cms.add_galleryitem','cms.change_galleryitem','cms.add_testimonial','cms.change_testimonial','cms.change_aboutpage','cms.change_sitefooter'], desc:'Can edit banners, programs, gallery' },
    { id:3, name:'Support', permissions:['cms.view_contactinquiry','cms.change_contactinquiry','config.view_studentapplication'], desc:'Can view & reply to inquiries' },
    { id:4, name:'Admissions', permissions:['config.add_studentapplication','config.change_studentapplication','config.view_studentapplication','cms.view_contactinquiry'], desc:'Handles registrations & intake' },
  ])

  const [users, setUsers] = useState([
    { id:1, username:'admin', email:'admin@jandj.com', first_name:'Admin', last_name:'User', is_active:true, is_staff:true, is_superuser:true, date_joined:'2026-01-12T09:00:00Z', last_login:'2026-09-16T10:30:00Z', groups:[1], user_permissions:[], photo:null },
    { id:2, username:'fatmata.c', email:'fatmata@jandj.com', first_name:'Fatmata', last_name:'Conteh', is_active:true, is_staff:true, is_superuser:false, date_joined:'2026-03-02T11:20:00Z', last_login:'2026-09-15T14:00:00Z', groups:[2], user_permissions:['cms.add_language'], photo:null },
    { id:3, username:'mohamed.b', email:'mohamed@jandj.com', first_name:'Mohamed', last_name:'Bangura', is_active:true, is_staff:false, is_superuser:false, date_joined:'2026-05-18T08:30:00Z', last_login:'2026-09-10T09:00:00Z', groups:[3], user_permissions:[], photo:null },
    { id:4, username:'aisha.k', email:'aisha@jandj.com', first_name:'Aisha', last_name:'Kamara', is_active:false, is_staff:false, is_superuser:false, date_joined:'2026-07-01T10:00:00Z', last_login:null, groups:[], user_permissions:['cms.view_contactinquiry'], photo:null },
  ])

  const [userForm, setUserForm] = useState(null) // null | object
  const [groupForm, setGroupForm] = useState(null)
  const [permFilter, setPermFilter] = useState('')
  const [permAppFilter, setPermAppFilter] = useState('all')
  const [pwdMode, setPwdMode] = useState(false) // show password field in userForm
  const [saving, setSaving] = useState(false)
  const [progress, setProgress] = useState(0)
  const [feedback, setFeedback] = useState({ open:false, type:'success', title:'', message:'' })
  const [confirmDeleteUser, setConfirmDeleteUser] = useState(null)
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)

  const flash = (m)=>{ setToast(m); setTimeout(()=>setToast(''),2600) }

  // derived
  const groupMap = useMemo(()=> new Map(groups.map(g=>[g.id,g])), [groups])
  const effectivePerms = (u)=>{
    const fromGroups = u.groups.flatMap(gid=> groupMap.get(gid)?.permissions||[])
    return [...new Set([...fromGroups, ...u.user_permissions])]
  }
  const filteredUsers = useMemo(()=>{
    return users.filter(u=>{
      const hay = `${u.username} ${u.email} ${u.first_name} ${u.last_name}`.toLowerCase()
      if(q && !hay.includes(q.toLowerCase())) return false
      if(filterActive==='active' && !u.is_active) return false
      if(filterActive==='inactive' && u.is_active) return false
      if(filterStaff==='staff' && !u.is_staff) return false
      if(filterStaff==='nonstaff' && u.is_staff) return false
      if(filterStaff==='super' && !u.is_superuser) return false
      if(filterGroup!=='all' && !u.groups.includes(Number(filterGroup))) return false
      return true
    })
  }, [users,q,filterActive,filterStaff,filterGroup])
  const filteredGroups = useMemo(()=>{
    return groups.filter(g=> !groupQ || g.name.toLowerCase().includes(groupQ.toLowerCase()) || g.desc.toLowerCase().includes(groupQ.toLowerCase()))
  }, [groups, groupQ])

  const toggleSelect = (id)=>{
    setSelectedIds(s=>{
      const n=new Set(s)
      if(n.has(id)) n.delete(id); else n.add(id)
      return n
    })
  }
  const toggleSelectAll = ()=>{
    if(selectedIds.size===filteredUsers.length) setSelectedIds(new Set())
    else setSelectedIds(new Set(filteredUsers.map(u=>u.id)))
  }

  // ── user actions ──
  const openAddUser = ()=>{
    setUserForm({ username:'', email:'', first_name:'', last_name:'', password:'', is_active:true, is_staff:false, is_superuser:false, groups:[], user_permissions:[], photo:null })
    setPhotoFile(null); setPhotoPreview(null)
    setPwdMode(true)
  }
  const openEditUser = (u)=>{
    setUserForm({ ...u, password:'' })
    setPhotoFile(null); setPhotoPreview(u.photo || null)
    setPwdMode(false)
  }
  const handlePhotoChange = (e)=>{
    const f=e.target.files?.[0]||null
    if(!f) return
    const okType=/image\/(jpeg|png|webp|gif)/.test(f.type)
    if(!okType){ setFeedback({ open:true, type:'error', title:'Invalid photo', message:'Use JPG, PNG, WEBP, GIF' }); return }
    if(f.size>5*1024*1024){ setFeedback({ open:true, type:'error', title:'Too large', message:'Max 5 MB' }); return }
    setPhotoFile(f)
    const url=URL.createObjectURL(f)
    setPhotoPreview(url)
    setUserForm(prev=> ({ ...prev, photo: url }))
  }
  const saveUser = async (e)=>{
    e.preventDefault()
    if(!userForm.username || !userForm.email){
      setFeedback({ open:true, type:'error', title:'Validation', message:'Username and email are required' })
      return
    }
    if(!/^[a-zA-Z0-9_.-]+$/.test(userForm.username)){
      setFeedback({ open:true, type:'error', title:'Validation', message:'Username: letters, digits and _ . - only' })
      return
    }
    if(!userForm.email.includes('@')){
      setFeedback({ open:true, type:'error', title:'Validation', message:'Enter a valid email' })
      return
    }
    if(userForm.id==null && !userForm.password){
      setFeedback({ open:true, type:'error', title:'Validation', message:'Password is required for new users' })
      return
    }
    if(userForm.password && userForm.password.length < 8){
      setFeedback({ open:true, type:'error', title:'Validation', message:'Password must be at least 8 characters' })
      return
    }
    // unique
    const dup = users.find(x=> x.username===userForm.username && x.id!==userForm.id)
    if(dup){
      setFeedback({ open:true, type:'error', title:'Validation', message:'Username already exists' })
      return
    }
    const dupEmail = users.find(x=> x.email.toLowerCase()===userForm.email.toLowerCase() && x.id!==userForm.id)
    if(dupEmail){
      setFeedback({ open:true, type:'error', title:'Validation', message:'Email already exists' })
      return
    }
    if(userForm.is_superuser && !userForm.is_staff) userForm.is_staff = true
    setSaving(true); setProgress(0)
    // try real API
    try{
      let res
      const hasFile = !!photoFile
      if(hasFile){
        const fd=new FormData()
        fd.append('username', userForm.username)
        fd.append('email', userForm.email)
        fd.append('first_name', userForm.first_name || '')
        fd.append('last_name', userForm.last_name || '')
        if(userForm.password) fd.append('password', userForm.password)
        fd.append('is_active', String(!!userForm.is_active))
        fd.append('is_staff', String(!!userForm.is_staff))
        fd.append('is_superuser', String(!!userForm.is_superuser))
        fd.append('groups', JSON.stringify(userForm.groups || []))
        fd.append('user_permissions', JSON.stringify(userForm.user_permissions || []))
        fd.append('photo', photoFile)
        // also as profile_photo alias
        // fd.append('profile_photo', photoFile)
        const path = userForm.id ? `/api/admin/auth/users/${userForm.id}/` : '/api/admin/auth/users/'
        const method = userForm.id ? 'PUT' : 'POST'
        // try primary
        try{
          res = await uploadWithProgress(path, fd, setProgress, method)
        }catch(err){
          // fallback path /api/admin/users/ if 404
          if(err?.status===404){
            const alt = userForm.id ? `/api/admin/users/${userForm.id}/` : '/api/admin/users/'
            res = await uploadWithProgress(alt, fd, setProgress, method)
          } else throw err
        }
      } else {
        const payload={
          username:userForm.username,
          email:userForm.email,
          first_name:userForm.first_name,
          last_name:userForm.last_name,
          is_active:!!userForm.is_active,
          is_staff:!!userForm.is_staff,
          is_superuser:!!userForm.is_superuser,
          groups: userForm.groups || [],
          user_permissions: userForm.user_permissions || [],
        }
        if(userForm.password) payload.password=userForm.password
        if(userForm.id){
          try{ res=await api.put(`/api/admin/auth/users/${userForm.id}/`, payload) }catch(err){
            if(err?.status===404) res=await api.put(`/api/admin/users/${userForm.id}/`, payload)
            else throw err
          }
        } else {
          try{ res=await api.post('/api/admin/auth/users/', payload) }catch(err){
            if(err?.status===404) res=await api.post('/api/admin/users/', payload)
            else throw err
          }
        }
      }
      // success — reflect locally
      const saved = res?.user || res?.data || res
      const photoUrl = saved?.photo || saved?.profile_photo || photoPreview || userForm.photo
      if(userForm.id){
        setUsers(list=> list.map(x=> x.id===userForm.id ? { ...x, ...userForm, photo: photoUrl, password:undefined } : x))
        setFeedback({ open:true, type:'success', title:'User updated', message:'User updated — live via POST /api/admin/auth/users/' })
      } else {
        const newId = saved?.id || Date.now()
        setUsers(list=> [{ id: newId, ...userForm, photo: photoUrl, date_joined: new Date().toISOString(), last_login: null, password:undefined }, ...list])
        setFeedback({ open:true, type:'success', title:'User created', message:'User created — live via POST /api/admin/auth/users/' })
      }
      setUserForm(null); setPhotoFile(null); setPhotoPreview(null)
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      const isNotFound = err?.status===404
      if(isAuth || isNotFound){
        // demo fallback
        if(userForm.id){
          setUsers(list=> list.map(x=> x.id===userForm.id ? { ...x, ...userForm, photo: photoPreview || x.photo, password:undefined } : x))
          setFeedback({ open:true, type:'error', title:'Updated locally (demo)', message:'Not staff — login at /login/ to persist (demo fallback). Saved locally with photo preview.' })
        } else {
          setUsers(list=> [{ id: Date.now(), ...userForm, photo: photoPreview, date_joined: new Date().toISOString(), last_login: null, password:undefined }, ...list])
          setFeedback({ open:true, type:'error', title:'Created locally (demo)', message:'Not staff — login at /login/ to persist (demo fallback). Saved locally with photo preview.' })
        }
        setUserForm(null); setPhotoFile(null); setPhotoPreview(null)
      } else {
        setFeedback({ open:true, type:'error', title:'Save failed', message: err.message || 'Save failed' })
      }
    }finally{ setSaving(false); setProgress(0) }
  }
  const deleteUser = async (id)=>{
    if(users.find(x=>x.id===id)?.is_superuser && users.filter(x=>x.is_superuser).length===1){
      setFeedback({ open:true, type:'error', title:'Cannot delete', message:'Cannot delete the last superuser' })
      return
    }
    setSaving(true)
    try{
      try{ await api.del(`/api/admin/auth/users/${id}/`) }catch(e){
        if(e?.status===404) await api.del(`/api/admin/users/${id}/`)
        else throw e
      }
      setUsers(list=> list.filter(x=>x.id!==id))
      setFeedback({ open:true, type:'success', title:'Deleted', message:'User deleted — live' })
    }catch(err){
      const isAuth = err?.status===401 || err?.status===403
      if(isAuth || err?.status===404){
        setUsers(list=> list.filter(x=>x.id!==id))
        setFeedback({ open:true, type:'error', title:'Deleted locally', message:'Deleted locally (demo) — login as staff to persist' })
      } else setFeedback({ open:true, type:'error', title:'Delete failed', message: err.message || 'Delete failed' })
    }finally{ setSaving(false); setConfirmDeleteUser(null) }
  }
  const bulkAction = (action)=>{
    if(!selectedIds.size){
      setFeedback({ open:true, type:'error', title:'Bulk', message:'Select at least one user' })
      return
    }
    if(action==='activate') setUsers(l=> l.map(u=> selectedIds.has(u.id) ? { ...u, is_active:true } : u))
    if(action==='deactivate') setUsers(l=> l.map(u=> selectedIds.has(u.id) ? { ...u, is_active:false } : u))
    if(action==='make_staff') setUsers(l=> l.map(u=> selectedIds.has(u.id) ? { ...u, is_staff:true } : u))
    if(action==='remove_staff') setUsers(l=> l.map(u=> selectedIds.has(u.id) ? { ...u, is_staff:false, is_superuser:false } : u))
    if(action==='delete'){ if(!confirm(`Delete ${selectedIds.size} user(s)?`)) return; setUsers(l=> l.filter(u=> !selectedIds.has(u.id))); setSelectedIds(new Set())}
    setFeedback({ open:true, type:'success', title:'Bulk', message:`Bulk: ${action} → ${selectedIds.size} user(s)` })
    flash(`Bulk: ${action} → ${selectedIds.size} user(s)`)
  }

  // ── group actions ──
  const openAddGroup = ()=> setGroupForm({ name:'', desc:'', permissions:[], })
  const openEditGroup = (g)=> setGroupForm({ ...g })
  const saveGroup = (e)=>{
    e.preventDefault()
    if(!groupForm.name){
      setFeedback({ open:true, type:'error', title:'Validation', message:'Group name is required' })
      return
    }
    if(groups.find(x=> x.name.toLowerCase()===groupForm.name.toLowerCase() && x.id!==groupForm.id)){
      setFeedback({ open:true, type:'error', title:'Validation', message:'Group name already exists' })
      return
    }
    if(groupForm.id){
      setGroups(l=> l.map(x=> x.id===groupForm.id ? { ...x, ...groupForm } : x))
      setFeedback({ open:true, type:'success', title:'Group updated', message:'Group updated' })
    } else {
      setGroups(l=> [{ id: Date.now(), ...groupForm }, ...l])
      setFeedback({ open:true, type:'success', title:'Group created', message:'Group created' })
    }
    setGroupForm(null)
  }
  const deleteGroup = (id)=>{
    if(!confirm('Delete this group? Members will lose its permissions.')) return
    setGroups(l=> l.filter(x=>x.id!==id))
    setUsers(l=> l.map(u=> ({ ...u, groups: u.groups.filter(gid=> gid!==id) })))
    setFeedback({ open:true, type:'success', title:'Deleted', message:'Group deleted' })
  }

  const withPhoto = users.filter(u=>u.photo).length
  const activeCount = users.filter(u=>u.is_active).length
  const staffCount = users.filter(u=>u.is_staff).length

  return (
    <>
      <Topbar title="Users & Groups" subtitle="Manage staff, permissions and profile photos — mirrors Django auth.User / auth.Group" onMenu={()=>setOpen(v=>!v)} actions={
        tab==='users'
          ? <button className="admin-primary-btn" onClick={openAddUser} style={{borderRadius:0, border:'1.5px solid #f99652'}}><span className="material-icons" style={{fontSize:18}}>person_add</span> Add user</button>
          : tab==='groups'
            ? <button className="admin-primary-btn" onClick={openAddGroup} style={{borderRadius:0, border:'1.5px solid #f99652'}}><span className="material-icons" style={{fontSize:18}}>group_add</span> Add group</button>
            : null
      } />
      <PageMotion className="admin-content">
        {toast && <div className="admin-alert success">{toast}</div>}

        {/* stats */}
        <div className="admin-stats-grid" style={{ gridTemplateColumns:'repeat(5,1fr)' }}>
          <div className="admin-stat-card"><div className="admin-stat-head"><span className="admin-stat-label">Total Users</span><span className="admin-stat-icon" style={{background:'#f99652'}}><span className="material-icons" style={{fontSize:18}}>people</span></span></div><div className="admin-stat-value">{users.length}</div><div style={{fontSize:11,color:'#9aa1b1'}}>{activeCount} active • {users.length-activeCount} inactive</div></div>
          <div className="admin-stat-card"><div className="admin-stat-head"><span className="admin-stat-label">Staff</span><span className="admin-stat-icon" style={{background:'#964905'}}><span className="material-icons" style={{fontSize:18}}>admin_panel_settings</span></span></div><div className="admin-stat-value">{staffCount}</div><div style={{fontSize:11,color:'#9aa1b1'}}>{users.filter(u=>u.is_superuser).length} superusers</div></div>
          <div className="admin-stat-card"><div className="admin-stat-head"><span className="admin-stat-label">With Photo</span><span className="admin-stat-icon" style={{background:'#554339'}}><span className="material-icons" style={{fontSize:18}}>photo_camera</span></span></div><div className="admin-stat-value">{withPhoto}</div><div style={{fontSize:11,color:'#9aa1b1'}}>{users.length-withPhoto} without</div></div>
          <div className="admin-stat-card"><div className="admin-stat-head"><span className="admin-stat-label">Groups</span><span className="admin-stat-icon" style={{background:'#0f5132'}}><span className="material-icons" style={{fontSize:18}}>groups</span></span></div><div className="admin-stat-value">{groups.length}</div><div style={{fontSize:11,color:'#9aa1b1'}}>{groups.filter(g=> users.some(u=>u.groups.includes(g.id))).length} with members</div></div>
          <div className="admin-stat-card"><div className="admin-stat-head"><span className="admin-stat-label">Permissions</span><span className="admin-stat-icon" style={{background:'#1f2937'}}><span className="material-icons" style={{fontSize:18}}>key</span></span></div><div className="admin-stat-value">{ALL_PERMS.length}</div><div style={{fontSize:11,color:'#9aa1b1'}}>across {PERM_APPS.length} apps</div></div>
        </div>

        <div style={{ display:'flex', gap:8, marginBottom:14 }}>
          {[
            { id:'users', label:'Users', icon:'person' },
            { id:'groups', label:'Groups', icon:'groups' },
            { id:'perms', label:'Permission catalogue', icon:'key' },
          ].map(t=>(
            <button key={t.id} onClick={()=>setTab(t.id)} className={tab===t.id ? 'admin-btn primary' : 'admin-btn'} style={{borderRadius:0, border: tab===t.id ? '1.5px solid #f99652' : '1.5px solid #e6e8ec'}}><span className="material-icons" style={{fontSize:18}}>{t.icon}</span> {t.label}</button>
          ))}
          <span style={{ marginLeft:'auto', alignSelf:'center', fontSize:11, color:'#9aa1b1' }}>Django parity: auth.User / auth.Group • config.Profile photo • Wire to <code style={{fontSize:11}}>POST /api/admin/auth/users/</code></span>
        </div>

        {/* Users tab */}
        {tab==='users' && (
          <>
            <div className="admin-card" style={{ marginBottom:12 }}>
              <div className="admin-card-body" style={{ display:'flex', gap:8, flexWrap:'wrap', alignItems:'center' }}>
                <label className="admin-search" style={{ minWidth:240 }}><span className="material-icons" style={{fontSize:18,color:'#9aa1b1'}}>search</span><input placeholder="Search username, email, name…" value={q} onChange={e=>setQ(e.target.value)} /></label>
                <select className="admin-filter" value={filterActive} onChange={e=>setFilterActive(e.target.value)}><option value="all">All status</option><option value="active">Active</option><option value="inactive">Inactive</option></select>
                <select className="admin-filter" value={filterStaff} onChange={e=>setFilterStaff(e.target.value)}><option value="all">All roles</option><option value="staff">Staff only</option><option value="nonstaff">Non-staff</option><option value="super">Superusers</option></select>
                <select className="admin-filter" value={filterGroup} onChange={e=>setFilterGroup(e.target.value)}><option value="all">All groups</option>{groups.map(g=> <option key={g.id} value={g.id}>{g.name}</option>)}</select>
                <div style={{ marginLeft:'auto', display:'flex', gap:6 }}>
                  <select className="admin-filter" defaultValue="" onChange={e=>{ if(e.target.value) bulkAction(e.target.value); e.target.value='' }}><option value="" disabled>Bulk actions…</option><option value="activate">Activate</option><option value="deactivate">Deactivate</option><option value="make_staff">Make staff</option><option value="remove_staff">Remove staff</option><option value="delete">Delete</option></select>
                </div>
              </div>
            </div>

            {/* tabular with avatar preview */}
            <div className="admin-card">
              <div className="admin-card-header">
                <div><h2>Users — {filteredUsers.length} of {users.length}</h2><p>Tabular • Avatar preview column • Click name to edit • Orange outline modal → POST /api/admin/auth/users/</p></div>
                <div style={{ display:'flex', gap:8, alignItems:'center' }}>
                  <span style={{ fontSize:11, color:'#6b7280' }}>{selectedIds.size ? `${selectedIds.size} selected` : ''}</span>
                  <a href="/django-admin/auth/user/" className="admin-btn" style={{ textDecoration:'none', borderRadius:0, border:'1.5px solid #e6e8ec' }}>Open Django →</a>
                </div>
              </div>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th><input type="checkbox" checked={selectedIds.size===filteredUsers.length && filteredUsers.length>0} onChange={toggleSelectAll} /></th>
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
                    {filteredUsers.map(u=>{
                      const eff = effectivePerms(u).length
                      return (
                        <tr key={u.id} style={{ background: selectedIds.has(u.id) ? '#fff7ed' : undefined }}>
                          <td><input type="checkbox" checked={selectedIds.has(u.id)} onChange={()=>toggleSelect(u.id)} /></td>
                          <td>
                            <div style={{ width:36, height:36, borderRadius:0, overflow:'hidden', border:'1.5px solid #f99652', background:'#fff', display:'grid', placeItems:'center', fontWeight:800, fontSize:12 }}>
                              {u.photo ? <img src={u.photo} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : initials(`${u.first_name} ${u.last_name}`.trim() || u.username)}
                            </div>
                          </td>
                          <td><a onClick={()=>openEditUser(u)} style={{ fontWeight:800, color:'#1f2937', cursor:'pointer', textDecoration:'none', fontFamily:'monospace', fontSize:12 }}>{u.username}</a>{u.is_superuser && <span className="admin-badge warning" style={{ marginLeft:6 }}>SUPER</span>}</td>
                          <td style={{ fontSize:12 }}>{u.email}</td>
                          <td><div style={{ fontSize:12, fontWeight:600 }}>{`${u.first_name} ${u.last_name}`.trim() || '—'}</div><div style={{ fontSize:11, color:'#6b7280' }}>{eff} perms • {u.groups.length} groups</div></td>
                          <td>
                            <div style={{ display:'flex', gap:4, flexWrap:'wrap', maxWidth:160 }}>
                              {u.groups.map(gid=>{ const g=groupMap.get(gid); return g ? <span key={gid} className="admin-badge neutral" style={{ fontSize:10 }}>{g.name}</span> : null })}
                              {!u.groups.length && <span style={{ fontSize:11, color:'#9aa1b1' }}>—</span>}
                            </div>
                          </td>
                          <td>
                            <div style={{ display:'flex', gap:4, flexWrap:'wrap' }}>
                              {u.is_staff ? <Badge tone="warning">STAFF</Badge> : <Badge tone="neutral">USER</Badge>}
                              {u.is_superuser && <Badge tone="warning">SUPER</Badge>}
                            </div>
                          </td>
                          <td>{u.is_active ? <Badge tone="success">Active</Badge> : <Badge tone="danger">Inactive</Badge>}</td>
                          <td style={{ fontSize:11, color:'#6b7280' }}>{formatDate(u.date_joined)}</td>
                          <td>
                            <div className="admin-actions-row">
                              <button className="admin-btn-sm" onClick={()=>openEditUser(u)} style={{borderRadius:0, border:'1.5px solid #e6e8ec'}}>Edit</button>
                              <button className="admin-btn-sm" onClick={()=> setUsers(l=> l.map(x=> x.id===u.id ? { ...x, is_active: !x.is_active } : x))} style={{borderRadius:0}}>{u.is_active ? 'Disable' : 'Enable'}</button>
                              <button className="admin-btn-sm danger" onClick={()=>setConfirmDeleteUser(u.id)} style={{borderRadius:0}}>Delete</button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                    {!filteredUsers.length && <tr><td colSpan={10} style={{ textAlign:'center', padding:22, color:'#6b7280' }}>No users match filters</td></tr>}
                  </tbody>
                </table>
              </div>
              <div style={{ padding:'10px 12px', borderTop:'1px solid #e6e8ec', display:'flex', gap:8, alignItems:'center', fontSize:11, color:'#9aa1b1' }}>
                <span>Showing {filteredUsers.length} users • Avatar preview column with image rendering</span>
                <span style={{ marginLeft:'auto' }}>Superuser has all perms implicitly • Staff required for admin login</span>
              </div>
            </div>
          </>
        )}

        {/* Groups tab */}
        {tab==='groups' && (
          <>
            <div className="admin-card" style={{ marginBottom:12 }}>
              <div className="admin-card-body" style={{ display:'flex', gap:8, alignItems:'center' }}>
                <label className="admin-search" style={{ minWidth:260 }}><span className="material-icons" style={{fontSize:18,color:'#9aa1b1'}}>search</span><input placeholder="Search groups…" value={groupQ} onChange={e=>setGroupQ(e.target.value)} /></label>
                <span style={{ marginLeft:'auto', fontSize:11, color:'#9aa1b1' }}>Django: auth.Group • members = User.groups M2M</span>
              </div>
            </div>

            {groupForm && (
              <div className="admin-card" style={{ marginBottom:14, borderColor:'#f99652', borderRadius:0, borderWidth:'1.5px' }}>
                <div className="admin-card-header"><h2>{groupForm.id ? `Edit group — ${groupForm.name}` : 'Add group'}</h2><button className="admin-btn" onClick={()=>setGroupForm(null)} style={{borderRadius:0, border:'1.5px solid #e6e8ec'}}>Close</button></div>
                <form onSubmit={saveGroup} className="admin-card-body">
                  <div className="admin-form-grid">
                    <div className="admin-field"><label>Name *</label><input required value={groupForm.name} onChange={e=>setGroupForm({...groupForm, name:e.target.value})} placeholder="Editors" style={{borderRadius:0, border:'1.5px solid #f99652'}} /></div>
                    <div className="admin-field"><label>Description</label><input value={groupForm.desc} onChange={e=>setGroupForm({...groupForm, desc:e.target.value})} placeholder="Short role description" style={{borderRadius:0}} /></div>
                  </div>

                  <div style={{ display:'grid', gridTemplateColumns:'1.2fr .8fr', gap:16, marginTop:16 }}>
                    <div>
                      <label style={{ fontSize:12, fontWeight:700, color:'#344054', display:'block', marginBottom:6 }}>Permissions — choose for this group</label>
                      <div style={{ display:'flex', gap:6, marginBottom:6 }}>
                        <input placeholder="Filter permissions…" value={permFilter} onChange={e=>setPermFilter(e.target.value)} style={{ flex:1, padding:'8px 10px', border:'1px solid #e6e8ec', borderRadius:0, fontSize:12 }} />
                        <select value={permAppFilter} onChange={e=>setPermAppFilter(e.target.value)} className="admin-filter" style={{borderRadius:0}}><option value="all">All apps</option>{[...new Set(ALL_PERMS.map(p=>p.app))].map(a=> <option key={a} value={a}>{a}</option>)}</select>
                      </div>
                      <div style={{ border:'1.5px solid #e6e8ec', borderRadius:0, maxHeight:320, overflow:'auto' }}>
                        {PERM_APPS.filter(a=> permAppFilter==='all' || a.app===permAppFilter).map(app=>(
                          <div key={app.app} style={{ borderBottom:'1px solid #f2f3f5' }}>
                            <div style={{ display:'flex', alignItems:'center', gap:8, padding:'8px 10px', background:'#fcfcfd', position:'sticky', top:0 }}>
                              <span style={{ fontSize:11, fontWeight:800, letterSpacing:'.06em', textTransform:'uppercase', color:'#6b7280' }}>{app.app}</span>
                              <button type="button" className="admin-btn-sm" onClick={()=>{
                                const ids = app.models.flatMap(m=> m.perms.map(p=> `${app.app}.${p.codename}`))
                                const allSelected = ids.every(id=> groupForm.permissions.includes(id))
                                setGroupForm({ ...groupForm, permissions: allSelected ? groupForm.permissions.filter(id=> !ids.includes(id)) : [...new Set([...groupForm.permissions, ...ids])] })
                              }} style={{ marginLeft:'auto', fontSize:11, borderRadius:0 }}>Toggle app</button>
                            </div>
                            {app.models.map(m=>(
                              <div key={m.model} style={{ padding:'6px 10px' }}>
                                <div style={{ fontSize:12, fontWeight:700, color:'#344054', marginBottom:4 }}>{m.model}</div>
                                <div style={{ display:'grid', gap:4 }}>
                                  {m.perms.filter(p=>{
                                    const id=`${app.app}.${p.codename}`
                                    if(permFilter && !(`${p.codename} ${p.name} ${id}`.toLowerCase().includes(permFilter.toLowerCase()))) return false
                                    return true
                                  }).map(p=>{
                                    const id=`${app.app}.${p.codename}`
                                    const checked = groupForm.permissions.includes(id)
                                    return (
                                      <label key={id} style={{ display:'flex', gap:8, alignItems:'center', padding:'6px 8px', borderRadius:0, background: checked ? '#fff7ed' : '#fff', border:'1px solid #f2f3f5' }}>
                                        <input type="checkbox" checked={checked} onChange={e=>{ const next = e.target.checked ? [...groupForm.permissions, id] : groupForm.permissions.filter(x=>x!==id); setGroupForm({...groupForm, permissions: next})}} />
                                        <span style={{ fontSize:12 }}>{p.name} <span style={{ color:'#9aa1b1', fontFamily:'monospace', fontSize:11 }}>— {id}</span></span>
                                      </label>
                                    )
                                  })}
                                </div>
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                      <div style={{ fontSize:11, color:'#6b7280', marginTop:6 }}>{groupForm.permissions.length} selected</div>
                    </div>

                    <div>
                      <label style={{ fontSize:12, fontWeight:700, color:'#344054', display:'block', marginBottom:6 }}>Members — users in this group</label>
                      <div style={{ border:'1.5px solid #e6e8ec', borderRadius:0, maxHeight:320, overflow:'auto', display:'grid', gap:4, padding:8 }}>
                        {users.map(u=>(
                          <label key={u.id} style={{ display:'flex', gap:8, alignItems:'center', padding:'8px 10px', borderRadius:0, background: users.find(x=>x.id===u.id)?.groups.includes(groupForm.id) || groupForm._members?.includes?.(u.id) ? '#e8f5ee' : '#fff', border:'1px solid #e6e8ec' }}>
                            <input type="checkbox"
                              checked={ groupForm.id ? users.find(x=>x.id===u.id)?.groups.includes(groupForm.id) : (groupForm._members||[]).includes(u.id)}
                              onChange={e=>{
                                if(groupForm.id){
                                  setUsers(list=> list.map(x=> x.id===u.id ? { ...x, groups: e.target.checked ? [...x.groups, groupForm.id] : x.groups.filter(g=>g!==groupForm.id) } : x))
                                } else {
                                  const cur = groupForm._members||[]
                                  setGroupForm({ ...groupForm, _members: e.target.checked ? [...cur, u.id] : cur.filter(id=>id!==u.id)})
                                }
                              }}
                            />
                            <div style={{ width:28, height:28, borderRadius:0, overflow:'hidden', background:'#f99652', color:'#fff', display:'grid', placeItems:'center', fontWeight:700, fontSize:11, border:'1.5px solid #e6e8ec' }}>{u.photo ? <img src={u.photo} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : initials(`${u.first_name} ${u.last_name}`.trim() || u.username)}</div>
                            <span style={{ fontSize:12, fontWeight:600 }}>{u.username}</span>
                            <span style={{ fontSize:11, color:'#6b7280' }}>{u.email}</span>
                          </label>
                        ))}
                      </div>
                      <div style={{ fontSize:11, color:'#9aa1b1', marginTop:6 }}>Changes to members apply immediately on save (editing) or after group creation</div>
                    </div>
                  </div>

                  <div className="admin-form-actions">
                    <button type="button" className="admin-btn" onClick={()=>setGroupForm(null)} style={{borderRadius:0, border:'1.5px solid #e6e8ec'}}>Cancel</button>
                    <button className="admin-btn primary" type="submit" style={{borderRadius:0, border:'1.5px solid #f99652'}}>{groupForm.id ? 'Save group' : 'Create group'}</button>
                  </div>
                </form>
              </div>
            )}

            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(320px,1fr))', gap:14 }}>
              {filteredGroups.map(g=>{
                const memberUsers = users.filter(u=> u.groups.includes(g.id))
                return (
                  <div key={g.id} className="admin-card" style={{borderRadius:0, border:'1.5px solid #e6e8ec'}}>
                    <div style={{ padding:14 }}>
                      <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:8 }}>
                        <span className="material-icons" style={{ color:'#f99652', background:'#fff7ed', borderRadius:0, padding:6, border:'1.5px solid #f99652' }}>group</span>
                        <div style={{ flex:1 }}>
                          <div style={{ fontWeight:800, fontSize:14 }}>{g.name}</div>
                          <div style={{ fontSize:11, color:'#6b7280' }}>{g.desc}</div>
                        </div>
                        <span className="admin-badge neutral">{memberUsers.length} members</span>
                      </div>
                      <div style={{ display:'flex', gap:4, flexWrap:'wrap', marginBottom:10, minHeight:24 }}>
                        {g.permissions.slice(0,6).map(p=> <span key={p} style={{ fontSize:10, fontFamily:'monospace', background:'#f2f3f5', border:'1px solid #e6e8ec', borderRadius:999, padding:'2px 6px' }}>{p.split('.')[1]}</span>)}
                        {g.permissions.length>6 && <span style={{ fontSize:10, color:'#6b7280' }}>+{g.permissions.length-6} more</span>}
                      </div>
                      <div style={{ display:'flex', gap:4, flexWrap:'wrap', marginBottom:10 }}>
                        {memberUsers.slice(0,6).map(u=> <span key={u.id} style={{ width:24, height:24, borderRadius:0, overflow:'hidden', background:'#0f5132', color:'#fff', display:'grid', placeItems:'center', fontSize:10, fontWeight:700, border:'1px solid #fff' }} title={u.username}>{u.photo ? <img src={u.photo} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : initials(`${u.first_name} ${u.last_name}`.trim() || u.username)}</span>)}
                        {!memberUsers.length && <span style={{ fontSize:11, color:'#9aa1b1' }}>No members</span>}
                      </div>
                      <div style={{ display:'flex', gap:6 }}>
                        <button className="admin-btn-sm" onClick={()=>openEditGroup(g)} style={{borderRadius:0}}>Edit / Permissions</button>
                        <button className="admin-btn-sm danger" onClick={()=>deleteGroup(g.id)} style={{borderRadius:0}}>Delete</button>
                        <span style={{ marginLeft:'auto', fontSize:11, color:'#9aa1b1', alignSelf:'center' }}>{g.permissions.length} perms</span>
                      </div>
                    </div>
                  </div>
                )
              })}
              {!filteredGroups.length && <div className="admin-card"><div style={{ padding:20, textAlign:'center', color:'#6b7280' }}>No groups match search</div></div>}
            </div>
          </>
        )}

        {/* permissions catalogue */}
        {tab==='perms' && (
          <div className="admin-card">
            <div className="admin-card-header"><div><h2>Permission catalogue</h2><p>{ALL_PERMS.length} permissions • auth / cms / config • Same codenames as Django</p></div>
              <div style={{ display:'flex', gap:6 }}>
                <input placeholder="Filter codename…" value={permFilter} onChange={e=>setPermFilter(e.target.value)} style={{ padding:'8px 10px', border:'1.5px solid #e6e8ec', borderRadius:0, fontSize:12, minWidth:200 }} />
                <select className="admin-filter" value={permAppFilter} onChange={e=>setPermAppFilter(e.target.value)} style={{borderRadius:0}}><option value="all">All apps</option>{[...new Set(ALL_PERMS.map(p=>p.app))].map(a=> <option key={a} value={a}>{a}</option>)}</select>
              </div>
            </div>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>App</th><th>Model</th><th>Codename</th><th>Name</th><th>Granted to</th></tr></thead>
                <tbody>
                  {ALL_PERMS.filter(p=>{
                    if(permAppFilter!=='all' && p.app!==permAppFilter) return false
                    if(permFilter && !(`${p.codename} ${p.name} ${p.id}`.toLowerCase().includes(permFilter.toLowerCase()))) return false
                    return true
                  }).slice(0,120).map(p=>{
                    const groupsWith = groups.filter(g=> g.permissions.includes(p.id)).map(g=>g.name)
                    const usersWith = users.filter(u=> effectivePerms(u).includes(p.id)).length
                    return (
                      <tr key={p.id}><td><span className="admin-badge neutral">{p.app}</span></td><td style={{ fontWeight:600 }}>{p.model}</td><td style={{ fontFamily:'monospace', fontSize:11 }}>{p.codename}</td><td style={{ fontSize:12 }}>{p.name}</td><td style={{ fontSize:11, color:'#6b7280' }}>{groupsWith.length ? groupsWith.join(', ') : '—'} <span style={{ color:'#9aa1b1' }}>• {usersWith} users</span></td></tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div style={{ padding:10, fontSize:11, color:'#9aa1b1', textAlign:'right' }}>Django generates add/change/delete/view per model • Superusers have all implied</div>
          </div>
        )}

        {/* AdminModal popup for Add/Edit user — straight corners orange outline, avatar preview, progress bar */}
        <AdminModal open={!!userForm} onClose={()=>{ setUserForm(null); setPhotoFile(null); setPhotoPreview(null); setProgress(0)}} title={userForm?.id ? `Edit user — ${userForm.username}` : 'Add user'} subtitle="Straight corners • Orange outline • Avatar preview & upload % • POST /api/admin/auth/users/" width="min(760px, 96vw)">
          {userForm && (
                <form onSubmit={saveUser}>
                  <div className="admin-form-grid">
                    <div className="admin-field"><label>Username *</label><input required value={userForm.username} onChange={e=>setUserForm({...userForm, username:e.target.value})} placeholder="john.doe" pattern="[a-zA-Z0-9_.-]+" style={{borderRadius:0, border:'1.5px solid #f99652'}} /></div>
                    <div className="admin-field"><label>Email *</label><input required type="email" value={userForm.email} onChange={e=>setUserForm({...userForm, email:e.target.value})} placeholder="john@jandj.com" style={{borderRadius:0, border:'1.5px solid #f99652'}} /></div>
                    <div className="admin-field"><label>First name</label><input value={userForm.first_name} onChange={e=>setUserForm({...userForm, first_name:e.target.value})} style={{borderRadius:0}} /></div>
                    <div className="admin-field"><label>Last name</label><input value={userForm.last_name} onChange={e=>setUserForm({...userForm, last_name:e.target.value})} style={{borderRadius:0}} /></div>
                    <div className="admin-field"><label>Password {userForm.id ? '(leave blank to keep)' : '*'}</label>
                      <div style={{ display:'flex', gap:8 }}>
                        <input type={pwdMode ? 'text':'password'} value={userForm.password} onChange={e=>setUserForm({...userForm, password:e.target.value})} placeholder={userForm.id ? '••••••••' : 'At least 8 characters'} style={{ flex:1, borderRadius:0, border:'1.5px solid #f99652' }} />
                        <button type="button" className="admin-btn" onClick={()=>setPwdMode(v=>!v)} style={{borderRadius:0, border:'1.5px solid #e6e8ec'}}><span className="material-icons" style={{fontSize:18}}>{pwdMode ? 'visibility_off':'visibility'}</span></button>
                      </div>
                    </div>
                    <div className="admin-field"><label>Profile photo — preview below (renders in tabular Preview column)</label>
                      <div style={{ display:'flex', gap:10, alignItems:'center', flexWrap:'wrap' }}>
                        <div style={{ width:56, height:56, borderRadius:0, overflow:'hidden', border:'1.5px solid #f99652', background:'#fff', display:'grid', placeItems:'center', fontWeight:800 }}>{photoPreview ? <img src={photoPreview} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : (userForm.photo ? <img src={userForm.photo} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : initials(`${userForm.first_name} ${userForm.last_name}`.trim() || userForm.username || '??'))}</div>
                        <label className="admin-btn" style={{ cursor:'pointer', borderRadius:0, border:'1.5px solid #e6e8ec' }}>Upload<input type="file" accept="image/*" style={{display:'none'}} onChange={handlePhotoChange} /></label>
                        {(photoPreview || userForm.photo) && <button type="button" className="admin-btn" onClick={()=>{ setPhotoFile(null); setPhotoPreview(null); setUserForm({...userForm, photo:null})}} style={{borderRadius:0}}>Remove</button>}
                      </div>
                      {photoFile && <small style={{fontSize:11, color:'#0f62fe'}}>{photoFile.name} — preview via URL.createObjectURL</small>}
                      {!photoFile && photoPreview && <small style={{fontSize:11, color:'#6b7280'}}>Current image — choose a new file to replace</small>}
                      {saving && progress>0 && (
                        <div style={{ marginTop:8 }}>
                          <div style={{ height:6, background:'#f2f3f5', borderRadius:0, overflow:'hidden', border:'1px solid #ffd7b8' }}><div style={{ width:`${progress}%`, height:'100%', background:'#f99652', transition:'width 0.2s' }} /></div>
                          <small style={{fontSize:11, color:'#6b7280'}}>{progress}% uploading profile photo… FormData to POST /api/admin/auth/users/</small>
                        </div>
                      )}
                    </div>
                    <div className="admin-field"><label>Active</label><label style={{ display:'flex', gap:8, alignItems:'center', padding:'10px 12px', border:'1.5px solid #e6e8ec', borderRadius:0, background: userForm.is_active ? '#e8f5ee':'#fef3f2' }}><input type="checkbox" checked={userForm.is_active} onChange={e=>setUserForm({...userForm, is_active:e.target.checked})} /> {userForm.is_active ? 'Active' : 'Inactive'} — user can log in</label></div>
                    <div className="admin-field"><label>Staff status</label><label style={{ display:'flex', gap:8, alignItems:'center', padding:'10px 12px', border:'1.5px solid #e6e8ec', borderRadius:0, background: userForm.is_staff ? '#fff7ed':'#f9fafb' }}><input type="checkbox" checked={userForm.is_staff} onChange={e=>setUserForm({...userForm, is_staff:e.target.checked})} /> Staff — can access admin</label></div>
                    <div className="admin-field"><label>Superuser</label><label style={{ display:'flex', gap:8, alignItems:'center', padding:'10px 12px', border:'1.5px solid #e6e8ec', borderRadius:0, background: userForm.is_superuser ? '#fff7ed':'#f9fafb' }}><input type="checkbox" checked={userForm.is_superuser} onChange={e=>setUserForm({...userForm, is_superuser:e.target.checked, is_staff: e.target.checked ? true : userForm.is_staff})} /> Superuser — all permissions without explicitly assigning</label></div>
                    {userForm.id && <div className="admin-field"><label>Dates</label><div style={{ fontSize:12, color:'#6b7280', padding:'10px 12px', border:'1.5px solid #e6e8ec', borderRadius:0, background:'#fcfcfd' }}>Joined: {formatDate(userForm.date_joined)}<br/>Last login: {userForm.last_login ? formatDate(userForm.last_login) : 'Never'}</div></div>}
                  </div>

                  {/* Groups + Permissions */}
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginTop:16 }}>
                    <div>
                      <label style={{ fontSize:12, fontWeight:700, color:'#344054', display:'block', marginBottom:6 }}>Groups — assign to give group permissions</label>
                      <div style={{ border:'1.5px solid #e6e8ec', borderRadius:0, padding:8, maxHeight:260, overflow:'auto', display:'grid', gap:6 }}>
                        {groups.map(g=>(
                          <label key={g.id} style={{ display:'flex', gap:8, alignItems:'center', padding:'8px 10px', borderRadius:0, background: userForm.groups.includes(g.id) ? '#fff7ed' : '#fff', border:'1px solid #e6e8ec' }}>
                            <input type="checkbox" checked={userForm.groups.includes(g.id)} onChange={e=>{
                              const next = e.target.checked ? [...userForm.groups, g.id] : userForm.groups.filter(id=>id!==g.id)
                              setUserForm({...userForm, groups: next})
                            }} />
                            <span style={{ fontWeight:600, fontSize:13 }}>{g.name}</span>
                            <span style={{ fontSize:11, color:'#6b7280', marginLeft:'auto' }}>{g.permissions.length} perms</span>
                          </label>
                        ))}
                        {!groups.length && <div style={{ fontSize:12, color:'#6b7280', padding:8 }}>No groups — create one first</div>}
                      </div>
                      <div style={{ fontSize:11, color:'#9aa1b1', marginTop:6 }}>Inherited: <strong>{effectivePerms(userForm).length}</strong> effective permissions</div>
                    </div>

                    <div>
                      <label style={{ fontSize:12, fontWeight:700, color:'#344054', display:'block', marginBottom:6 }}>User permissions — extra on top of groups</label>
                      <div style={{ display:'flex', gap:6, marginBottom:6 }}>
                        <input placeholder="Filter permissions… (e.g. cms.add)" value={permFilter} onChange={e=>setPermFilter(e.target.value)} style={{ flex:1, padding:'8px 10px', border:'1.5px solid #e6e8ec', borderRadius:0, fontSize:12 }} />
                        <select value={permAppFilter} onChange={e=>setPermAppFilter(e.target.value)} className="admin-filter" style={{ padding:'8px 10px', borderRadius:0 }}><option value="all">All apps</option>{[...new Set(ALL_PERMS.map(p=>p.app))].map(a=> <option key={a} value={a}>{a}</option>)}</select>
                      </div>
                      <div style={{ border:'1.5px solid #e6e8ec', borderRadius:0, maxHeight:260, overflow:'auto' }}>
                        {PERM_APPS.filter(a=> permAppFilter==='all' || a.app===permAppFilter).map(app=>(
                          <div key={app.app} style={{ borderBottom:'1px solid #f2f3f5' }}>
                            <div style={{ fontSize:11, fontWeight:800, letterSpacing:'.06em', textTransform:'uppercase', color:'#6b7280', padding:'8px 10px', background:'#fcfcfd', position:'sticky', top:0 }}>{app.app}</div>
                            {app.models.map(m=>(
                              <div key={m.model} style={{ padding:'6px 10px' }}>
                                <div style={{ fontSize:12, fontWeight:700, color:'#344054', marginBottom:4 }}>{m.model}</div>
                                <div style={{ display:'grid', gap:4 }}>
                                  {m.perms.filter(p=>{
                                    const id=`${app.app}.${p.codename}`
                                    if(permFilter && !(` ${p.codename} ${p.name} ${id}`.toLowerCase().includes(permFilter.toLowerCase()))) return false
                                    return true
                                  }).map(p=>{
                                    const id=`${app.app}.${p.codename}`
                                    const checked = userForm.user_permissions.includes(id)
                                    const inherited = effectivePerms(userForm).includes(id) && !checked
                                    return (
                                      <label key={id} style={{ display:'flex', gap:8, alignItems:'center', padding:'6px 8px', borderRadius:0, background: checked ? '#fff7ed' : inherited ? '#e8f5ee' : '#fff', border:'1px solid #f2f3f5', opacity: inherited ? .85 : 1 }}>
                                        <input type="checkbox" checked={checked} onChange={e=>{ const next = e.target.checked ? [...userForm.user_permissions, id] : userForm.user_permissions.filter(x=>x!==id); setUserForm({...userForm, user_permissions: next})}} disabled={userForm.is_superuser} />
                                        <span style={{ fontSize:12, flex:1 }}>{p.name} <span style={{ color:'#9aa1b1', fontFamily:'monospace', fontSize:11 }}>— {id}</span></span>
                                        {inherited && <span className="admin-badge success" style={{ fontSize:10, borderRadius:0 }}>via group</span>}
                                      </label>
                                    )
                                  })}
                                </div>
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {saving && progress>0 && (
                    <div style={{ marginTop:12 }}>
                      <div style={{ height:6, background:'#f2f3f5', borderRadius:0, overflow:'hidden', border:'1px solid #ffd7b8' }}><div style={{ width:`${progress}%`, height:'100%', background:'#f99652', transition:'width 0.2s' }} /></div>
                      <small style={{fontSize:11, color:'#6b7280'}}>{progress}% uploading…</small>
                    </div>
                  )}

                  <div className="admin-form-actions">
                    <button type="button" className="admin-btn" onClick={()=>{ setUserForm(null); setPhotoFile(null); setPhotoPreview(null); setProgress(0)}} disabled={saving} style={{borderRadius:0, border:'1.5px solid #e6e8ec'}}>Cancel</button>
                    <button className="admin-btn primary" type="submit" disabled={saving} style={{borderRadius:0, border:'1.5px solid #f99652'}}>{saving ? `Saving ${progress}%…` : (userForm.id ? 'Save changes' : 'Create user')}</button>
                  </div>
                </form>
          )}
        </AdminModal>

        <AdminModal open={!!confirmDeleteUser} onClose={()=>setConfirmDeleteUser(null)} title="Confirm delete" subtitle="DELETE /api/admin/auth/users/<id>/ — removes user">
          <p style={{fontSize:13, color:'#475467'}}>Are you sure you want to delete this user? This cannot be undone.</p>
          <div style={{display:'flex', gap:8, justifyContent:'flex-end', marginTop:12}}>
            <button className="admin-btn" style={{borderRadius:0, border:'1.5px solid #e6e8ec'}} onClick={()=>setConfirmDeleteUser(null)}>Cancel</button>
            <button className="admin-btn primary" style={{borderRadius:0, background:'#b42318', borderColor:'#b42318'}} onClick={()=>deleteUser(confirmDeleteUser)} disabled={saving}>{saving ? 'Deleting…' : 'Yes, delete'}</button>
          </div>
        </AdminModal>

        <FeedbackModal open={feedback.open} type={feedback.type} title={feedback.title} message={feedback.message} onClose={()=>setFeedback({...feedback, open:false})} />
      </PageMotion>
    </>
  )
}
