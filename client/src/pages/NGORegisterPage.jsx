import { useState } from 'react'
import { Link } from 'react-router'
import { registerNgo } from '../api/auth'
import './NGORegisterPage.css'

function NGORegisterPage() {
  const [passwordError, setPasswordError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [fieldErrors, setFieldErrors] = useState([])
  const [successMessage, setSuccessMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [passwordValue, setPasswordValue] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()

    setSubmitError('')
    setFieldErrors([])
    setSuccessMessage('')

    const form = event.currentTarget
    const formData = new FormData(form)
    const password = formData.get('password')
    const confirmPassword = formData.get('confirmPassword')

    if (password !== confirmPassword) {
      setPasswordError('Passwords do not match.')
      return
    }

    setPasswordError('')

    const ngoData = {
      authorizedPersonName: formData.get('authorizedPersonName'),
      email: formData.get('email'),
      phone: formData.get('phone'),
      password,
      confirmPassword,
    }

    setIsSubmitting(true)

    try {
      const result = await registerNgo(ngoData)

      setSuccessMessage(result.message)
      form.reset()
    } catch (error) {
      if (error.status) {
        setSubmitError(error.message)
        setFieldErrors(error.details)
      } else {
        setSubmitError('Cannot connect to the Daanova server')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="ngo-register-main">
      <section className="ngo-register-layout" aria-labelledby="ngo-register-heading">
        <aside className="ngo-register-story">
          <Link className="ngo-register-brand" to="/">Daanova</Link>
          <div>
            <p className="ngo-register-eyebrow">For verified organizations</p>
            <h1 id="ngo-register-heading">Turn real needs into visible impact.</h1>
            <p>Create your organization account first. Your public profile and verification documents come next.</p>
          </div>
          <ol className="ngo-register-steps">
            <li><span>01</span><div><strong>Create account</strong><small>Add the authorized contact details.</small></div></li>
            <li><span>02</span><div><strong>Build NGO profile</strong><small>Share registration and organization information.</small></div></li>
            <li><span>03</span><div><strong>Get verified</strong><small>Upload documents for the Admin review.</small></div></li>
          </ol>
          <p className="ngo-register-trust">Verification protects both your organization and every donor using Daanova.</p>
        </aside>

        <div className="ngo-register-form-panel">
          <div className="ngo-register-heading">
            <p className="ngo-register-eyebrow">Step 1 of 3</p>
            <h2>Create NGO account</h2>
            <p>Use the details of the person authorized to manage this account.</p>
          </div>

        {successMessage && <div className="ngo-register-success" role="status"><strong>{successMessage}</strong><Link to="/login">Continue to login →</Link></div>}

        {submitError && (
          <p className="ngo-register-error" role="alert">
            {submitError}
          </p>
        )}

        {fieldErrors.length > 0 && (
          <ul className="ngo-register-error" aria-label="Registration errors">
            {fieldErrors.map((error) => (
              <li key={`${error.field}-${error.message}`}>
                {error.field}: {error.message}
              </li>
            ))}
          </ul>
        )}

        <form className="ngo-register-form" onSubmit={handleSubmit}>
          <div className="ngo-register-field ngo-register-field--full">
            <label htmlFor="authorizedPersonName">
              Authorized person&apos;s name
            </label>
            <input
              id="authorizedPersonName"
              name="authorizedPersonName"
              type="text"
              autoComplete="name"
              required
            />
          </div>

          <div className="ngo-register-field">
            <label htmlFor="ngoEmail">Official email address</label>
            <input
              id="ngoEmail"
              name="email"
              type="email"
              autoComplete="email"
              required
            />
          </div>

          <div className="ngo-register-field">
            <label htmlFor="ngoPhone">Phone number</label>
            <input
              id="ngoPhone"
              name="phone"
              type="tel"
              autoComplete="tel"
              required
            />
          </div>

          <div className="ngo-register-field">
            <label htmlFor="ngoPassword">Password</label>
            <input
              id="ngoPassword"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength="8"
              value={passwordValue}
              onChange={(event) => setPasswordValue(event.target.value)}
              required
            />
            <small className={passwordValue.length >= 8 ? 'is-valid' : ''}>At least 8 characters</small>
          </div>

          <div className="ngo-register-field">
            <label htmlFor="ngoConfirmPassword">Confirm password</label>
            <input
              id="ngoConfirmPassword"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              minLength="8"
              aria-invalid={Boolean(passwordError)}
              aria-describedby={
                passwordError ? 'ngo-confirm-password-error' : undefined
              }
              required
            />
            {passwordError && (
              <p
                id="ngo-confirm-password-error"
                className="ngo-register-inline-error"
                role="alert"
              >
                {passwordError}
              </p>
            )}
          </div>

          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Creating account...' : 'Create NGO Account'}
          </button>
        </form>
        <p className="ngo-register-login">Already registered? <Link to="/login">Sign in to your workspace</Link></p>
        </div>
      </section>
    </main>
  )
}

export default NGORegisterPage
