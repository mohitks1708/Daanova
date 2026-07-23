import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import ProtectedRoute from '../components/ProtectedRoute.jsx'

function renderProtectedRoute({ currentUser, isCheckingAuth = false }) {
  return render(
    <MemoryRouter initialEntries={['/private']}>
      <Routes>
        <Route path="/login" element={<h1>Login destination</h1>} />
        <Route path="/unauthorized" element={<h1>Unauthorized destination</h1>} />
        <Route
          path="/private"
          element={
            <ProtectedRoute
              currentUser={currentUser}
              isCheckingAuth={isCheckingAuth}
              requiredRole="DONOR"
            >
              <h1>Protected Donor content</h1>
            </ProtectedRoute>
          }
        />
      </Routes>
    </MemoryRouter>,
  )
}

describe('ProtectedRoute', () => {
  it('shows a session-checking state before making a routing decision', () => {
    renderProtectedRoute({ currentUser: null, isCheckingAuth: true })

    expect(screen.getByRole('status')).toHaveTextContent('Checking your session')
  })

  it('redirects a signed-out visitor to login', () => {
    renderProtectedRoute({ currentUser: null })

    expect(screen.getByRole('heading', { name: 'Login destination' })).toBeInTheDocument()
  })

  it('redirects the wrong role to the unauthorized page', () => {
    renderProtectedRoute({ currentUser: { role: 'NGO' } })

    expect(screen.getByRole('heading', { name: 'Unauthorized destination' })).toBeInTheDocument()
  })

  it('renders the page for the required role', () => {
    renderProtectedRoute({ currentUser: { role: 'DONOR' } })

    expect(screen.getByRole('heading', { name: 'Protected Donor content' })).toBeInTheDocument()
  })
})
