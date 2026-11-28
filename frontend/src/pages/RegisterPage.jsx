import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import AuthPageLayout from '../components/auth/AuthPageLayout.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { registerUser } from '../services/api.js'

function RegisterPage() {
  const { isAuthenticated, isLoading } = useAuth()
  const navigate = useNavigate()
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  async function handleSubmit(event) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)

    try {
      await registerUser({
        displayName: displayName.trim(),
        email: email.trim(),
        phone: phone.trim() || null,
        password,
      })
      setPassword('')
      navigate('/login', { replace: true, state: { registered: true } })
    } catch (registrationError) {
      const isConflict = registrationError?.status === 409
      setError({
        message: isConflict
          ? 'An account with this email or phone may already exist. Try logging in or use different details.'
          : registrationError?.message || 'Unable to create your account right now. Please try again.',
        fields: registrationError?.fields ?? {},
      })
    } finally {
      setSubmitting(false)
    }
  }

  if (isLoading) {
    return <AuthPageLayout eyebrow="Smart CHC account" title="Checking your session" description="Please wait while we restore your session." footerText="Already registered?" footerLinkText="Log in" footerLinkTo="/login"><p role="status">Loading...</p></AuthPageLayout>
  }

  if (isAuthenticated) return <Navigate to="/equipment" replace />

  return (
    <AuthPageLayout
      eyebrow="Join Smart CHC"
      title="Create your account"
      description="Register to get started with the Smart CHC community."
      footerText="Already registered?"
      footerLinkText="Log in"
      footerLinkTo="/login"
    >
      {error && <p className="auth-error" role="alert">{error.message}</p>}
      <form className="auth-form" onSubmit={handleSubmit}>
        <label className="auth-field">
          <span>Full name</span>
          <input type="text" name="displayName" autoComplete="name" maxLength={120} value={displayName} onChange={(event) => setDisplayName(event.target.value)} required />
          {error?.fields?.displayName && <small className="auth-field-error">{error.fields.displayName}</small>}
        </label>
        <label className="auth-field">
          <span>Email address</span>
          <input type="email" name="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          {error?.fields?.email && <small className="auth-field-error">{error.fields.email}</small>}
        </label>
        <label className="auth-field">
          <span>Phone <small>(optional)</small></span>
          <input type="tel" name="phone" autoComplete="tel" maxLength={20} value={phone} onChange={(event) => setPhone(event.target.value)} />
          {error?.fields?.phone && <small className="auth-field-error">{error.fields.phone}</small>}
        </label>
        <label className="auth-field">
          <span>Password</span>
          <span className="auth-password-field">
            <input type={showPassword ? 'text' : 'password'} name="password" autoComplete="new-password" minLength={10} maxLength={72} value={password} onChange={(event) => setPassword(event.target.value)} required />
            <button className="auth-password-toggle" type="button" aria-pressed={showPassword} onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? 'Hide' : 'Show'}</button>
          </span>
          {error?.fields?.password && <small className="auth-field-error">{error.fields.password}</small>}
          <small className="auth-help">Use 10 to 72 characters.</small>
        </label>
        <button className="button button-dark auth-submit" type="submit" disabled={submitting}>
          {submitting ? 'Creating account...' : 'Create account'}
        </button>
      </form>
      <p className="auth-legal-note">Registration creates your account but does not sign you in. We will take you to log in after registration.</p>
    </AuthPageLayout>
  )
}

export default RegisterPage
