import { useEffect, useState } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import { getCurrentUser, logout } from './api/auth'
import { getNotifications } from './api/notifications'
import Header from './components/Header.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import PublicFooter from './components/PublicFooter.jsx'
import AdminNgoDetailsPage from './pages/AdminNgoDetailsPage.jsx'
import AdminNgoListPage from './pages/AdminNgoListPage.jsx'
import AdminDashboardPage from './pages/AdminDashboardPage.jsx'
import AdminRequirementsPage from './pages/AdminRequirementsPage.jsx'
import AdminUsersPage from './pages/AdminUsersPage.jsx'
import DonorRegisterPage from './pages/DonorRegisterPage.jsx'
import DonorDashboardPage from './pages/DonorDashboardPage.jsx'
import DonorOffersPage from './pages/DonorOffersPage.jsx'
import DonorOfferDetailsPage from './pages/DonorOfferDetailsPage.jsx'
import DonorImpactReportPage from './pages/DonorImpactReportPage.jsx'
import HomePage from './pages/HomePage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import NGORegisterPage from './pages/NGORegisterPage.jsx'
import NGODashboardPage from './pages/NGODashboardPage.jsx'
import NGOProfileSetupPage from './pages/NGOProfileSetupPage.jsx'
import NGOOffersPage from './pages/NGOOffersPage.jsx'
import NGOImpactReportPage from './pages/NGOImpactReportPage.jsx'
import NGORequirementsPage from './pages/NGORequirementsPage.jsx'
import NGORequirementDetailsPage from './pages/NGORequirementDetailsPage.jsx'
import NGOsPage from './pages/NGOsPage.jsx'
import PublicNgoProfilePage from './pages/PublicNgoProfilePage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import NotificationsPage from './pages/NotificationsPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import RequirementDetailsPage from './pages/RequirementDetailsPage.jsx'
import RequirementsPage from './pages/RequirementsPage.jsx'
import UnauthorizedPage from './pages/UnauthorizedPage.jsx'
import './App.css'

function App() {
  const location = useLocation()
  const [currentUser, setCurrentUser] = useState(null)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true)
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0)
  const showPublicFooter = [
    '/',
    '/ngos',
    '/requirements',
    '/login',
    '/register',
    '/unauthorized',
  ].some((path) => location.pathname === path || location.pathname.startsWith(`${path}/`))

  useEffect(() => {
    let isMounted = true

    async function checkCurrentUser() {
      try {
        const result = await getCurrentUser()

        if (isMounted) {
          setCurrentUser(result.data.user)
        }
      } catch {
        if (isMounted) {
          setCurrentUser(null)
        }
      } finally {
        if (isMounted) {
          setIsCheckingAuth(false)
        }
      }
    }

    checkCurrentUser()

    return () => {
      isMounted = false
    }
  }, [])

  useEffect(() => {
    let isMounted = true

    async function loadUnreadNotificationCount() {
      if (!currentUser) {
        setUnreadNotificationCount(0)
        return
      }

      try {
        const result = await getNotifications({ limit: 1 })

        if (isMounted) {
          setUnreadNotificationCount(result.data.unreadCount)
        }
      } catch {
        if (isMounted) {
          setUnreadNotificationCount(0)
        }
      }
    }

    loadUnreadNotificationCount()

    return () => {
      isMounted = false
    }
  }, [currentUser])

  function handleLogin(user) {
    setCurrentUser(user)
  }

  async function handleLogout() {
    await logout()
    setCurrentUser(null)
    setUnreadNotificationCount(0)
  }

  return (
    <>
      <Header
        currentUser={currentUser}
        isCheckingAuth={isCheckingAuth}
        onLogout={handleLogout}
        unreadNotificationCount={unreadNotificationCount}
      />

      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage onLogin={handleLogin} />} />
        <Route path="/ngos" element={<NGOsPage />} />
        <Route path="/ngos/:ngoId" element={<PublicNgoProfilePage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/register/donor" element={<DonorRegisterPage />} />
        <Route path="/register/ngo" element={<NGORegisterPage />} />
        <Route
          path="/ngo/dashboard"
          element={
            <ProtectedRoute
              currentUser={currentUser}
              isCheckingAuth={isCheckingAuth}
              requiredRole="NGO"
            >
              <NGODashboardPage currentUser={currentUser} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/ngo/profile/setup"
          element={
            <ProtectedRoute
              currentUser={currentUser}
              isCheckingAuth={isCheckingAuth}
              requiredRole="NGO"
            >
              <NGOProfileSetupPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/ngo/requirements"
          element={
            <ProtectedRoute
              currentUser={currentUser}
              isCheckingAuth={isCheckingAuth}
              requiredRole="NGO"
            >
              <NGORequirementsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/ngo/requirements/:requirementId"
          element={
            <ProtectedRoute currentUser={currentUser} isCheckingAuth={isCheckingAuth} requiredRole="NGO">
              <NGORequirementDetailsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/ngo/offers"
          element={
            <ProtectedRoute
              currentUser={currentUser}
              isCheckingAuth={isCheckingAuth}
              requiredRole="NGO"
            >
              <NGOOffersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/ngo/offers/:offerId/impact-report"
          element={
            <ProtectedRoute
              currentUser={currentUser}
              isCheckingAuth={isCheckingAuth}
              requiredRole="NGO"
            >
              <NGOImpactReportPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/ngos"
          element={
            <ProtectedRoute
              currentUser={currentUser}
              isCheckingAuth={isCheckingAuth}
              requiredRole="ADMIN"
            >
              <AdminNgoListPage />
            </ProtectedRoute>
          }
        />
        <Route path="/admin/dashboard" element={<ProtectedRoute currentUser={currentUser} isCheckingAuth={isCheckingAuth} requiredRole="ADMIN"><AdminDashboardPage /></ProtectedRoute>} />
        <Route path="/admin/users" element={<ProtectedRoute currentUser={currentUser} isCheckingAuth={isCheckingAuth} requiredRole="ADMIN"><AdminUsersPage /></ProtectedRoute>} />
        <Route path="/admin/requirements" element={<ProtectedRoute currentUser={currentUser} isCheckingAuth={isCheckingAuth} requiredRole="ADMIN"><AdminRequirementsPage /></ProtectedRoute>} />
        <Route
          path="/admin/ngos/:ngoId"
          element={
            <ProtectedRoute
              currentUser={currentUser}
              isCheckingAuth={isCheckingAuth}
              requiredRole="ADMIN"
            >
              <AdminNgoDetailsPage />
            </ProtectedRoute>
          }
        />
        <Route path="/requirements" element={<RequirementsPage />} />
        <Route
          path="/requirements/:requirementId"
          element={<RequirementDetailsPage currentUser={currentUser} />}
        />
        <Route
          path="/donor/dashboard"
          element={
            <ProtectedRoute
              currentUser={currentUser}
              isCheckingAuth={isCheckingAuth}
              requiredRole="DONOR"
            >
              <DonorDashboardPage currentUser={currentUser} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/donor/offers"
          element={
            <ProtectedRoute
              currentUser={currentUser}
              isCheckingAuth={isCheckingAuth}
              requiredRole="DONOR"
            >
              <DonorOffersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/donor/offers/:offerId"
          element={
            <ProtectedRoute currentUser={currentUser} isCheckingAuth={isCheckingAuth} requiredRole="DONOR">
              <DonorOfferDetailsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/donor/offers/:offerId/impact-report"
          element={
            <ProtectedRoute
              currentUser={currentUser}
              isCheckingAuth={isCheckingAuth}
              requiredRole="DONOR"
            >
              <DonorImpactReportPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/notifications"
          element={
            <ProtectedRoute
              currentUser={currentUser}
              isCheckingAuth={isCheckingAuth}
              requiredRole={currentUser?.role}
            >
              <NotificationsPage
                onUnreadCountChange={setUnreadNotificationCount}
              />
            </ProtectedRoute>
          }
        />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      {showPublicFooter && <PublicFooter />}
    </>
  )
}

export default App
