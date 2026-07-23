import { Link } from 'react-router'
import './RegisterPage.css'

function RegisterPage() {
  return (
    <main>
      <section
        className="registration-choice"
        aria-labelledby="register-heading"
      >
        <h1 id="register-heading">Join Daanova</h1>
        <p>Choose how you want to use the platform.</p>

        <div className="role-options">
          <section className="role-card">
            <h2>Register as Donor</h2>
            <p>Discover verified needs and contribute useful items.</p>
            <Link className="role-link" to="/register/donor">
              Choose Donor
            </Link>
          </section>

          <section className="role-card">
            <h2>Register as NGO</h2>
            <p>Create an organization profile and request needed items.</p>
            <Link className="role-link" to="/register/ngo">
              Choose NGO
            </Link>
          </section>
        </div>
      </section>
    </main>
  )
}

export default RegisterPage
