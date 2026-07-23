import { Link } from 'react-router'

function NotFoundPage() {
  return (
    <main>
      <h1>Page Not Found</h1>
      <p>The page you requested does not exist.</p>
      <Link className="primary-link" to="/">
        Back to Home
      </Link>
    </main>
  )
}

export default NotFoundPage
