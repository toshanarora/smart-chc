const AUTH_SESSION_KEY = 'smart-chc.auth-session'
export const UNAUTHORIZED_EVENT = 'smart-chc:unauthorized'

export function getAuthSession() {
  try {
    const storedSession = window.sessionStorage.getItem(AUTH_SESSION_KEY)
    if (!storedSession) return null

    const session = JSON.parse(storedSession)
    if (!session?.accessToken || !session?.user || !Number.isFinite(session.expiresAt)) {
      clearAuthSession()
      return null
    }

    if (Date.now() >= session.expiresAt) {
      clearAuthSession()
      return null
    }

    return session
  } catch {
    clearAuthSession()
    return null
  }
}

export function setAuthSession(session) {
  window.sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session))
}

export function clearAuthSession() {
  try {
    window.sessionStorage.removeItem(AUTH_SESSION_KEY)
  } catch {
    // Storage may be unavailable in restricted browser contexts.
  }
}

export function notifyUnauthorized() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
}
