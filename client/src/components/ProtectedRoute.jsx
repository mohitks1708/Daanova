import { Navigate } from 'react-router'

function ProtectedRoute({
  currentUser,
  isCheckingAuth,
  requiredRole,
  children,
}) {
  if (isCheckingAuth) {
    return (
      <main>
        <p role="status">Checking your session...</p>
      </main>
    )
  }

  if (!currentUser) {
    return <Navigate to="/login" replace />
  }

  if (currentUser.role !== requiredRole) {
    return <Navigate to="/unauthorized" replace />
  }

  return children
}

export default ProtectedRoute
