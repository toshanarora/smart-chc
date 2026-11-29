import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import AuthPageLayout from '../components/auth/AuthPageLayout.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const DEFAULT_POST_LOGIN_PATH = '/'

function getSafeReturnPath(destination) {
  const pathname = typeof destination?.pathname === 'string' ? destination.pathname : ''
  if (!pathname.startsWith('/') || pathname.startsWith('//')) return DEFAULT_POST_LOGIN_PATH
  if (pathname === '/login' || pathname === '/register') return DEFAULT_POST_LOGIN_PATH

  const search = typeof destination?.search === 'string' ? destination.search : ''
  const hash = typeof destination?.hash === 'string' ? destination.hash : ''
  return `${pathname}${search}${hash}`
}

function LoginPage() {
  const { login, isAuthenticated, isLoading } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const returnPath = getSafeReturnPath(location.state?.from)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      await login({ email: email.trim(), password })
      setPassword('')
      navigate(returnPath, { replace: true, state: null })
    } catch (loginError) {
      setError(loginError?.status === 401
        ? 'Email or password was not accepted. Check your details and try again.'
        : loginError?.message || 'Unable to sign in right now. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (isLoading) {
    return <AuthPageLayout eyebrow="Smart CHC account" title="Checking your session" description="Please wait while we restore your session." footerText="New to Smart CHC?" footerLinkText="Create an account" footerLinkTo="/register"><p role="status">Loading...</p></AuthPageLayout>
  }

  if (isAuthenticated) return <Navigate to={returnPath} replace state={null} />

  return (
    <AuthPageLayout
      eyebrow="Welcome back"
      title="Log in to Smart CHC"
      description="Sign in to continue to your Smart CHC account."
      footerText="New to Smart CHC?"
      footerLinkText="Create an account"
      footerLinkTo="/register"
    >
      {location.state?.registered && <p className="auth-success" role="status">Your account was created. Log in to continue.</p>}
      {error && <p className="auth-error" role="alert">{error}</p>}
      <form className="auth-form" onSubmit={handleSubmit}>
        <label className="auth-field">
          <span>Email address</span>
          <input type="email" name="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </label>
        <label className="auth-field">
          <span>Password</span>
          <span className="auth-password-field">
            <input type={showPassword ? 'text' : 'password'} name="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
            <button className="auth-password-toggle" type="button" aria-pressed={showPassword} onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? 'Hide' : 'Show'}</button>
          </span>
        </label>
        <button className="button button-dark auth-submit" type="submit" disabled={submitting}>
          {submitting ? 'Signing in...' : 'Log in'}
        </button>
      </form>
      <p className="auth-legal-note">Your password is used for sign-in and is never saved in this browser session.</p>
    </AuthPageLayout>
  )
}

export default LoginPage
