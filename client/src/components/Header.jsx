import { useState } from 'react'
import { NavLink } from 'react-router'
import './Header.css'

function Header({
  currentUser,
  isCheckingAuth,
  onLogout,
  unreadNotificationCount,
}) {
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  function handleNavigationClick(event) {
    if (event.target.closest('a')) {
      setIsMenuOpen(false)
    }
  }

  async function handleLogout() {
    setLogoutError('')
    setIsLoggingOut(true)

    try {
      await onLogout()
    } catch {
      setLogoutError('Logout failed. Please try again.')
    } finally {
      setIsLoggingOut(false)
    }
  }

  return (
    <header className="site-header">
      <NavLink className="brand" to="/" aria-label="Daanova home">
        Daanova
      </NavLink>

      <button
        className="mobile-menu-button"
        type="button"
        aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={isMenuOpen}
        aria-controls="main-navigation"
        onClick={() => setIsMenuOpen((isOpen) => !isOpen)}
      >
        <span />
        <span />
        <span />
      </button>

      <nav
        id="main-navigation"
        className={`main-navigation${isMenuOpen ? ' menu-open' : ''}`}
        aria-label="Main navigation"
        onClick={handleNavigationClick}
      >
        {!currentUser && (
          <>
            <NavLink to="/">Home</NavLink>
            <NavLink to="/ngos">NGOs</NavLink>
            <NavLink to="/requirements">Explore needs</NavLink>
          </>
        )}
        {!isCheckingAuth && currentUser?.role === 'NGO' && (
          <>
            <NavLink to="/ngo/dashboard">Dashboard</NavLink>
            <NavLink to="/ngo/profile/setup">Profile</NavLink>
            <NavLink to="/ngo/requirements">Requirements</NavLink>
            <NavLink to="/ngo/offers">Offers</NavLink>
          </>
        )}
        {!isCheckingAuth && currentUser?.role === 'ADMIN' && (
          <>
            <NavLink to="/admin/dashboard">Dashboard</NavLink>
            <NavLink to="/admin/ngos">NGO Verification</NavLink>
            <NavLink to="/admin/users">Users</NavLink>
            <NavLink to="/admin/requirements">Requirements</NavLink>
          </>
        )}
        {!isCheckingAuth && currentUser?.role === 'DONOR' && (
          <>
            <NavLink to="/donor/dashboard">Dashboard</NavLink>
            <NavLink to="/requirements">Explore needs</NavLink>
            <NavLink to="/ngos">Verified NGOs</NavLink>
            <NavLink to="/donor/offers">My donations</NavLink>
          </>
        )}
        {!isCheckingAuth && currentUser && (
          <NavLink className="notification-link" to="/notifications">
            Notifications
            {unreadNotificationCount > 0 && (
              <span className="notification-count" aria-label={`${unreadNotificationCount} unread notifications`}>
                {unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}
              </span>
            )}
          </NavLink>
        )}
        {isCheckingAuth && <span className="auth-status">Checking session...</span>}
        {!isCheckingAuth && !currentUser && <NavLink to="/login">Login</NavLink>}
        {!isCheckingAuth && currentUser && (
          <>
            <span className="user-greeting">Hello, {currentUser.name}</span>
            <button
              className="logout-button"
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
            >
              {isLoggingOut ? 'Logging out...' : 'Logout'}
            </button>
          </>
        )}
      </nav>
      {logoutError && (
        <p className="header-error" role="alert">
          {logoutError}
        </p>
      )}
    </header>
  )
}

export default Header
