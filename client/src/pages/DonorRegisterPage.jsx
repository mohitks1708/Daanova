import { useState } from 'react'
import { Link } from 'react-router'
import { registerDonor } from '../api/auth'
import './RegistrationForm.css'
import './DonorRegisterPage.css'

function DonorRegisterPage() {
  const [passwordError, setPasswordError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [fieldErrors, setFieldErrors] = useState([])
  const [successMessage, setSuccessMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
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

    const donorData = {
      fullName: formData.get('fullName'),
      email: formData.get('email'),
      phone: formData.get('phone'),
      city: formData.get('city'),
      state: formData.get('state'),
      password,
      confirmPassword,
    }

    setIsSubmitting(true)

    try {
      const result = await registerDonor(donorData)

      setSuccessMessage(result.message)
      form.reset()
      setPasswordValue('')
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
    <main className="donor-register-main">
      <section className="donor-register-trust" aria-label="Why join Daanova">
        <Link to="/" className="donor-register-brand">Daanova</Link>
        <div><p className="donor-register-kicker">A clearer way to contribute</p><h1>Give useful items.<br /><em>Follow their impact.</em></h1><p>Join a trusted space where every need belongs to a verified NGO and every donation has a visible journey.</p></div>
        <ul><li><span>✓</span><div><strong>Verified organizations</strong><p>Browse needs only from NGOs approved by Daanova.</p></div></li><li><span>✓</span><div><strong>Track every donation</strong><p>Follow your offer from request through delivery and completion.</p></div></li><li><span>✓</span><div><strong>See how items were used</strong><p>Receive published usage details and supporting evidence.</p></div></li></ul>
        <small>Your profile is private. Item donations do not require online payment.</small>
      </section>

      <section className="registration-card donor-registration-card" aria-labelledby="donor-register-heading">
        <div className="donor-registration-heading"><p className="donor-register-kicker">Donor registration</p><h2 id="donor-register-heading">Create your account</h2><p>Seven details are all we need to begin.</p></div>

        {successMessage && <div className="donor-register-success" role="status"><strong>{successMessage}</strong><Link to="/login">Continue to login →</Link></div>}

        {submitError && (
          <p className="form-error" role="alert">
            {submitError}
          </p>
        )}

        {fieldErrors.length > 0 && (
          <ul className="form-error" aria-label="Registration errors">
            {fieldErrors.map((error) => (
              <li key={`${error.field}-${error.message}`}>
                {error.field}: {error.message}
              </li>
            ))}
          </ul>
        )}

        <form className="registration-form" onSubmit={handleSubmit}>
          <div className="registration-field">
            <label htmlFor="fullName">Full name</label>
            <input
              id="fullName"
              name="fullName"
              type="text"
              autoComplete="name"
              required
            />
          </div>

          <div className="registration-field">
            <label htmlFor="donorEmail">Email address</label>
            <input
              id="donorEmail"
              name="email"
              type="email"
              autoComplete="email"
              required
            />
          </div>

          <div className="registration-field">
            <label htmlFor="phone">Phone number</label>
            <input
              id="phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              required
            />
          </div>

          <div className="registration-field">
            <label htmlFor="city">City</label>
            <input
              id="city"
              name="city"
              type="text"
              autoComplete="address-level2"
              required
            />
          </div>

          <div className="registration-field">
            <label htmlFor="state">State</label>
            <input
              id="state"
              name="state"
              type="text"
              autoComplete="address-level1"
              required
            />
          </div>

          <div className="registration-field">
            <label htmlFor="donorPassword">Password</label>
            <input
              id="donorPassword"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              minLength="8"
              aria-invalid={Boolean(passwordError)}
              aria-describedby={
                passwordError ? 'confirm-password-error' : undefined
              }
              required
              value={passwordValue}
              onChange={(event) => setPasswordValue(event.target.value)}
            />
            <small className="donor-password-help">Use at least 8 characters with an uppercase letter and number.</small>
            {passwordError && (
              <p
                id="confirm-password-error"
                className="form-error"
                role="alert"
              >
                {passwordError}
              </p>
            )}
          </div>

          <div className="registration-field">
            <label htmlFor="confirmPassword">Confirm password</label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              minLength="8"
              required
            />
          </div>

          <label className="donor-show-password"><input type="checkbox" checked={showPassword} onChange={(event) => setShowPassword(event.target.checked)} /> Show passwords</label>

          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Creating account...' : 'Create Donor Account'}
          </button>
        </form>
        <p className="donor-register-login">Already registered? <Link to="/login">Login to Daanova</Link></p>
      </section>
    </main>
  )
}

export default DonorRegisterPage
