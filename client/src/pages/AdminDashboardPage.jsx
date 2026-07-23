import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { getAdminDashboard } from '../api/admin-operations'
import './AdminOperations.css'

function formatLabel(value) {
  return value.toLowerCase().replaceAll('_', ' ').replace(/^./, (letter) => letter.toUpperCase())
}

function formatDate(value) {
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

function MetricCard({ label, value, note, to, tone = 'forest', size = '' }) {
  return (
    <Link className={`admin-metric-card admin-metric-card--${tone} ${size ? `admin-metric-card--${size}` : ''}`} to={to}>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
      <b aria-hidden="true">→</b>
    </Link>
  )
}

function AdminDashboardPage() {
  const [dashboard, setDashboard] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    let isMounted = true
    getAdminDashboard()
      .then((result) => { if (isMounted) setDashboard(result.data.dashboard) })
      .catch((error) => { if (isMounted) setLoadError(error.status ? error.message : 'Cannot connect to the Daanova server') })
      .finally(() => { if (isMounted) setIsLoading(false) })
    return () => { isMounted = false }
  }, [])

  if (isLoading) return <main className="admin-ops-main"><div className="admin-loading" role="status">Preparing the operations dashboard…</div></main>
  if (loadError || !dashboard) return <main><p className="admin-ops-message admin-ops-message--error" role="alert">{loadError || 'Dashboard unavailable'}</p></main>

  return (
    <main className="admin-ops-main">
      <section className="admin-ops-shell admin-dashboard-shell" aria-labelledby="admin-dashboard-heading">
        <header className="admin-ops-heading admin-dashboard-hero">
          <div>
            <p className="admin-ops-eyebrow">Daanova control room</p>
            <h1 id="admin-dashboard-heading">Platform operations, at a glance.</h1>
            <p>Every number leads directly to the queue where action is needed.</p>
          </div>
          <nav className="admin-dashboard-actions" aria-label="Primary Admin actions">
            <Link to="/admin/ngos?status=PENDING">Review NGO queue</Link>
            <Link to="/admin/requirements">Moderate requirements</Link>
          </nav>
        </header>

        <section className="admin-bento-grid" aria-label="Actionable platform metrics">
          <MetricCard label="Pending NGO verifications" value={dashboard.ngos.pending} note="Oldest applications first" to="/admin/ngos?status=PENDING" tone="gold" size="wide" />
          <MetricCard label="Approved NGOs" value={dashboard.ngos.approved} note={`${dashboard.ngos.suspended} currently suspended`} to="/admin/ngos?status=APPROVED" tone="forest" />
          <MetricCard label="Suspended users" value={dashboard.users.suspended} note="Review account restrictions" to="/admin/users?accountStatus=SUSPENDED" tone="red" />
          <MetricCard label="Active requirements" value={dashboard.requirements.active} note={`${dashboard.requirements.open} open · ${dashboard.requirements.inProgress} in progress`} to="/admin/requirements" tone="blue" size="wide" />
          <MetricCard label="Offers in progress" value={dashboard.donationOffers.inProgress} note={`${dashboard.donationOffers.requested} new offers waiting`} to="/admin/requirements?status=IN_PROGRESS" tone="violet" />
          <MetricCard label="Impact reports published" value={dashboard.impactReports.published} note={`${dashboard.impactReports.draft} drafts in preparation`} to="/admin/requirements?status=FULFILLED" tone="sage" />
          <MetricCard label="Reports requiring attention" value={dashboard.impactReports.requiringAttention} note="Items received; impact report due" to="/admin/requirements?status=IN_PROGRESS" tone="orange" />
        </section>

        <section className="admin-activity-panel" aria-labelledby="recent-actions-heading">
          <div className="admin-section-heading">
            <div><p className="admin-ops-eyebrow">Immutable activity trail</p><h2 id="recent-actions-heading">Recent Admin actions</h2></div>
            <span>Latest 10 decisions</span>
          </div>
          {dashboard.recentAdminActions.length === 0 ? <p>No Admin actions recorded yet.</p> : (
            <div className="admin-audit-table-wrap">
              <table className="admin-audit-table">
                <thead><tr><th>Action</th><th>Target</th><th>Reason</th><th>Administrator</th><th>Timestamp</th></tr></thead>
                <tbody>{dashboard.recentAdminActions.map((action) => (
                  <tr key={action.id}>
                    <td><strong>{formatLabel(action.action)}</strong></td>
                    <td>{formatLabel(action.targetType)}<small>{action.targetId}</small></td>
                    <td>{action.reason || 'No reason required'}</td>
                    <td>{action.admin.name}<small>{action.admin.email}</small></td>
                    <td>{formatDate(action.createdAt)}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </section>
      </section>
    </main>
  )
}

export default AdminDashboardPage
