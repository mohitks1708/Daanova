import { Link } from 'react-router'

function UnauthorizedPage() {
  return (
    <main>
      <h1>403 — Access denied</h1>
      <p>You do not have permission to view this page.</p>
      <Link className="primary-link" to="/">
        Return to Home
      </Link>
    </main>
  )
}

export default UnauthorizedPage
