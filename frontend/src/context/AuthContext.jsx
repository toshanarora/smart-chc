import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getCurrentUser, loginUser } from '../services/api.js'
import { clearAuthSession, getAuthSession, setAuthSession, UNAUTHORIZED_EVENT } from '../services/authSession.js'

const AuthContext = createContext(null)
const PROTECTED_ROUTE_PATHS = [
  '/list-equipment',
  '/my-listings',
  '/my-rental-requests',
  '/my-rentals',
  '/incoming-rental-requests',
  '/admin',
]

function isProtectedPath(pathname) {
  return PROTECTED_ROUTE_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    let active = true
    const restoredSession = getAuthSession()

    if (!restoredSession) {
      setIsLoading(false)
    } else {
      const normalizedSession = {
        ...restoredSession,
        user: { ...restoredSession.user, roles: Array.isArray(restoredSession.user.roles) ? restoredSession.user.roles : [] },
      }
      setSession(normalizedSession)
      setAuthSession(normalizedSession)

      // Refresh the profile once per restored session so role checks use current backend assignments.
      getCurrentUser().then((user) => {
        if (!active || !user || typeof user !== 'object') return
        const refreshedSession = {
          ...normalizedSession,
          user: { ...user, roles: Array.isArray(user.roles) ? user.roles : [] },
        }
        setAuthSession(refreshedSession)
        setSession(refreshedSession)
      }).catch(() => {
        // Keep the saved session available if the profile cannot be refreshed (for example, offline).
      }).finally(() => {
        if (active) setIsLoading(false)
      })
    }

    function handleUnauthorized() {
      setSession(null)
      if (typeof window !== 'undefined' && isProtectedPath(window.location.pathname)) {
        navigate('/login', { replace: true, state: null })
      }
    }

    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
    return () => {
      active = false
      window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
    }
  }, [navigate])

  const login = useCallback(async (credentials) => {
    const response = await loginUser(credentials)
    const expiresInSeconds = Number(response?.expiresInSeconds)

    if (!response?.accessToken || !response?.tokenType || !response?.user || !Number.isFinite(expiresInSeconds) || expiresInSeconds <= 0) {
      throw new Error('The login service returned an incomplete session. Please try again.')
    }

    const newSession = {
      accessToken: response.accessToken,
      tokenType: response.tokenType,
      expiresInSeconds,
      expiresAt: Date.now() + expiresInSeconds * 1000,
      user: { ...response.user, roles: Array.isArray(response.user.roles) ? response.user.roles : [] },
    }

    setAuthSession(newSession)
    setSession(newSession)
    return newSession.user
  }, [])

  const logout = useCallback(() => {
    clearAuthSession()
    setSession(null)
    if (typeof window !== 'undefined' && isProtectedPath(window.location.pathname)) {
      navigate('/login', { replace: true, state: null })
    }
  }, [navigate])

  useEffect(() => {
    if (!session?.expiresAt) return undefined

    const remainingTime = session.expiresAt - Date.now()
    if (remainingTime <= 0) {
      logout()
      return undefined
    }

    const timeout = window.setTimeout(logout, remainingTime)
    return () => window.clearTimeout(timeout)
  }, [session, logout])

  const value = useMemo(() => ({
    user: session?.user ?? null,
    accessToken: session?.accessToken ?? null,
    isAuthenticated: Boolean(session?.accessToken),
    hasRole: (role) => {
      const expected = String(role || '').replace(/^ROLE_/, '').toUpperCase()
      return expected !== '' && (Array.isArray(session?.user?.roles) ? session.user.roles : []).some((assigned) => String(assigned).replace(/^ROLE_/, '').toUpperCase() === expected)
    },
    isLoading,
    login,
    logout,
  }), [session, isLoading, login, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within an AuthProvider.')
  return context
}
