import { createContext, useContext, useEffect, useState } from 'react'
import { adminLogin, adminLogout, getAdminUser, isAuthenticated } from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getAdminUser())
  const [auth, setAuth] = useState(() => isAuthenticated())

  useEffect(() => {
    const onStorage = () => {
      setUser(getAdminUser())
      setAuth(isAuthenticated())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const login = async ({ username, password }) => {
    const res = await adminLogin({ username, password })
    setUser(getAdminUser())
    setAuth(true)
    return res
  }

  const logout = () => {
    adminLogout()
    setUser(null)
    setAuth(false)
  }

  return (
    <AuthContext.Provider value={{ user, auth, login, logout, isAuthenticated: auth }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
