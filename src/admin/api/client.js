// Central API client for admin UI
// Uses VITE_API_URL env or falls back to localhost:8000
const API_BASE = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')

export const apiBase = API_BASE

function getAuthHeader() {
  try {
    const token = localStorage.getItem('admin_token')
    if (token) return { Authorization: `Bearer ${token}` }
    // also support session cookie style – Django uses cookie auth
    const csrf = getCsrf()
    if (csrf) return { 'X-CSRFToken': csrf }
  } catch { /* ignore */ }
  return {}
}

function getCsrf() {
  const m = document.cookie.match(/csrftoken=([^;]+)/)
  return m ? m[1] : ''
}

async function request(path, { method = 'GET', body, headers = {}, isForm = false } = {}) {
  const url = path.startsWith('http') ? path : `${API_BASE}${path}`
  const authHeaders = getAuthHeader()
  const finalHeaders = { ...authHeaders, ...headers }
  if (!isForm && body && !(body instanceof FormData) && !finalHeaders['Content-Type']) {
    finalHeaders['Content-Type'] = 'application/json'
  }
  const opts = { method, headers: finalHeaders, credentials: 'include' }
  if (body) opts.body = isForm || body instanceof FormData ? body : JSON.stringify(body)
  const res = await fetch(url, opts)
  // 204 no content
  if (res.status === 204) return null
  const text = await res.text()
  let data
  try { data = text ? JSON.parse(text) : null } catch { data = text }
  if (!res.ok) {
    const msg = data?.error || data?.detail || data?.message || `Request failed (${res.status})`
    const err = new Error(msg)
    err.status = res.status
    err.data = data
    throw err
  }
  return data
}

export const api = {
  get: (p, opts) => request(p, { ...opts, method: 'GET' }),
  post: (p, body, opts) => request(p, { ...opts, method: 'POST', body }),
  put: (p, body, opts) => request(p, { ...opts, method: 'PUT', body }),
  patch: (p, body, opts) => request(p, { ...opts, method: 'PATCH', body }),
  del: (p, opts) => request(p, { ...opts, method: 'DELETE' }),
  upload: (p, formData, opts) => request(p, { ...opts, method: 'POST', body: formData, isForm: true }),
}

// Upload with progress (for image previews + percentage bar) — uses XHR to track upload
export function uploadWithProgress(path, formData, onProgress, method='POST'){
  const url = path.startsWith('http') ? path : `${API_BASE}${path}`
  const authHeaders = getAuthHeader()
  return new Promise((resolve, reject)=>{
    const xhr = new XMLHttpRequest()
    xhr.open(method, url, true)
    xhr.withCredentials = true
    Object.entries(authHeaders).forEach(([k,v])=> xhr.setRequestHeader(k, v))
    // Don't set Content-Type for FormData — browser sets boundary
    if(onProgress) xhr.upload.onprogress = e=>{ if(e.lengthComputable) onProgress(Math.round(e.loaded/e.total*100)) }
    xhr.onload = ()=>{
      const text = xhr.responseText
      let data
      try{ data = text ? JSON.parse(text) : null }catch{ data = text }
      if(xhr.status>=200 && xhr.status<300) resolve(data)
      else {
        const msg = data?.error || data?.detail || `Request failed (${xhr.status})`
        const err = new Error(msg); err.status=xhr.status; err.data=data; reject(err)
      }
    }
    xhr.onerror = ()=> reject(new Error('Network error'))
    xhr.send(formData)
  })
}

// Mock helpers for frontend-only development when backend is unavailable
export async function safeGet(path, fallback) {
  try {
    return await api.get(path)
  } catch (e) {
    console.warn(`[admin api] GET ${path} failed, using fallback`, e.message)
    return fallback
  }
}

// Auth helpers — uses new JSON API at /api/admin/login/ (cross-origin, no CSRF, sets session + returns token)
export async function adminLogin({ username, password }) {
  try {
    const res = await fetch(`${API_BASE}/api/admin/login/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
      credentials: 'include',
    })
    const data = await res.json().catch(()=> ({}))
    if (res.ok && data.ok) {
      const token = data.token || btoa(`${data.username || username}:${Date.now()}`)
      localStorage.setItem('admin_token', token)
      localStorage.setItem('admin_user', JSON.stringify({ username: data.username || username, role: data.is_superuser ? 'Admin' : 'Staff', email: data.email || '' }))
      return { ok: true, username: data.username || username, token }
    }
    throw new Error(data.error || 'Invalid credentials')
  } catch (e) {
    // Offline demo fallback: only admin/admin allowed
    if (username === 'admin' && password === 'admin') {
      const token = btoa(`${username}:${Date.now()}`)
      localStorage.setItem('admin_token', token)
      localStorage.setItem('admin_user', JSON.stringify({ username, role: 'Admin' }))
      return { ok: true, username, mock: true }
    }
    throw e
  }
}

export function adminLogout() {
  localStorage.removeItem('admin_token')
  localStorage.removeItem('admin_user')
}

export function getAdminUser() {
  try {
    const raw = localStorage.getItem('admin_user')
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}

export function isAuthenticated() {
  return !!localStorage.getItem('admin_token')
}
