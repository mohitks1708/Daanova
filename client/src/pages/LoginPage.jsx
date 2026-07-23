import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { login } from '../api/auth'
import './LoginPage.css'

function LoginPage({ onLogin }) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [submitError, setSubmitError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()

    setSubmitError('')
    setSuccessMessage('')

    const form = event.currentTarget
    const formData = new FormData(form)
    const loginData = {
      email: formData.get('email'),
      password: formData.get('password'),
    }

    setIsSubmitting(true)

    try {
      const result = await login(loginData)

      onLogin(result.data.user)
      setSuccessMessage(result.message)
      form.reset()

      const requestedReturnPath = searchParams.get('returnTo')
      const safeReturnPath = requestedReturnPath?.startsWith('/') && !requestedReturnPath.startsWith('//')
        ? requestedReturnPath
        : null
      const roleDestinations = {
        DONOR: '/donor/dashboard',
        NGO: '/ngo/dashboard',
        ADMIN: '/admin/dashboard',
      }

      navigate(safeReturnPath || roleDestinations[result.data.user.role] || '/')
    } catch (error) {
      if (error.status) {
        setSubmitError(error.message)
      } else {
        setSubmitError('Cannot connect to the Daanova server')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main>
      <section className="login-card" aria-labelledby="login-heading">
        <h1 id="login-heading">Login to Daanova</h1>
        <p>Access your Donor, NGO, or Admin account.</p>

        {successMessage && (
          <p className="login-success" role="status">
            {successMessage}
          </p>
        )}

        {submitError && (
          <p className="login-error" role="alert">
            {submitError}
          </p>
        )}

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </div>

          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <p>
          New to Daanova? <Link to="/register">Create an account</Link>
        </p>
      </section>
    </main>
  )
}

export default LoginPage
