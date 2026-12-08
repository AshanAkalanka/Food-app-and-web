/* eslint-disable react-refresh/only-export-components */
import {
  useCallback,
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'

import api from '../services/api'

const AuthContext = createContext(null)

function readSavedAuth() {
  try {
    return JSON.parse(
      localStorage.getItem('ember-auth') || 'null',
    )
  } catch {
    localStorage.removeItem('ember-auth')
    return null
  }
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readSavedAuth)

  useEffect(() => {
    const clearExpiredAuth = () => setAuth(null)
    window.addEventListener('morning-mug-auth-expired', clearExpiredAuth)
    return () => window.removeEventListener('morning-mug-auth-expired', clearExpiredAuth)
  }, [])

  const saveAuth = useCallback((authData) => {
    localStorage.setItem(
      'ember-auth',
      JSON.stringify(authData),
    )

    setAuth(authData)
  }, [])

  const login = useCallback(async (email, password) => {
    const response = await api.post('/auth/login', {
      email,
      password,
    })

    saveAuth(response.data)

    return response.data
  }, [saveAuth])

  const register = useCallback(async (
    name,
    email,
    password,
  ) => {
    const response = await api.post('/auth/register', {
      name,
      email,
      password,
    })

    saveAuth(response.data)

    return response.data
  }, [saveAuth])

  const logout = useCallback(() => {
    localStorage.removeItem('ember-auth')
    setAuth(null)
  }, [])

  const updateUser = useCallback((user) => {
    setAuth((current) => {
      if (!current) return current
      const updatedAuth = { ...current, user }
      localStorage.setItem('ember-auth', JSON.stringify(updatedAuth))
      return updatedAuth
    })
  }, [])

  const value = useMemo(
    () => ({
      token: auth?.token ?? null,
      user: auth?.user ?? null,
      isAuthenticated: Boolean(auth?.token),
      isAdmin: Boolean(auth?.user?.role === 'Admin'),
      login,
      register,
      logout,
      updateUser,
    }),
    [auth, login, logout, register, updateUser],
  )

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error(
      'useAuth must be used inside AuthProvider',
    )
  }

  return context
}
