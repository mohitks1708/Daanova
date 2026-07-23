import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import AdminDrawer from '../components/AdminDrawer'
import { getAdminUser, getAdminUsers, reactivateAdminUser, suspendAdminUser } from '../api/admin-operations'
import './AdminOperations.css'

const roles = ['DONOR', 'NGO', 'ADMIN']
const accountStatuses = ['ACTIVE', 'SUSPENDED', 'DEACTIVATED']

function formatLabel(value) { return value.toLowerCase().replaceAll('_', ' ').replace(/^./, (letter) => letter.toUpperCase()) }
function formatDate(value) { return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) }

function AdminUsersPage() {
  const [searchParams] = useSearchParams()
  const initialStatus = accountStatuses.includes(searchParams.get('accountStatus')) ? searchParams.get('accountStatus') : ''
  const initialRole = roles.includes(searchParams.get('role')) ? searchParams.get('role') : ''
  const [filters, setFilters] = useState({ role: initialRole, accountStatus: initialStatus, search: '' })
  const [form, setForm] = useState(filters)
  const [users, setUsers] = useState([])
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState(null)
  const [refreshVersion, setRefreshVersion] = useState(0)
  const [selectedUser, setSelectedUser] = useState(null)
  const [reason, setReason] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [activeAction, setActiveAction] = useState('')

  useEffect(() => {
    let isMounted = true
    getAdminUsers({ ...filters, page })
      .then((result) => { if (isMounted) { setUsers(result.data.users); setPagination(result.data.pagination) } })
      .catch((error) => { if (isMounted) setLoadError(error.status ? error.message : 'Cannot connect to the Daanova server') })
      .finally(() => { if (isMounted) setIsLoading(false) })
    return () => { isMounted = false }
  }, [filters, page, refreshVersion])

  async function openUser(userId) {
    setActionError(''); setActiveAction(`view-${userId}`)
    try { const result = await getAdminUser(userId); setSelectedUser(result.data.user); setReason('') }
    catch (error) { setActionError(error.status ? error.message : 'Cannot connect to the server') }
    finally { setActiveAction('') }
  }

  async function handleAccountAction(action) {
    const cleanReason = reason.trim()
    if (cleanReason.length < 5) { setActionError('Reason must contain at least 5 characters'); return }
    if (!window.confirm(`${action === 'suspend' ? 'Suspend' : 'Reactivate'} ${selectedUser.name}? This action will be recorded and the user will be notified.`)) return
    setActionError(''); setSuccessMessage(''); setActiveAction(action)
    try {
      const result = action === 'suspend' ? await suspendAdminUser(selectedUser.id, cleanReason) : await reactivateAdminUser(selectedUser.id, cleanReason)
      const refreshed = await getAdminUser(selectedUser.id)
      setSelectedUser(refreshed.data.user); setReason(''); setSuccessMessage(result.message); setRefreshVersion((value) => value + 1)
    } catch (error) { setActionError(error.status ? error.message : 'Cannot connect to the server') }
    finally { setActiveAction('') }
  }

  function applyFilters(event) { event.preventDefault(); setIsLoading(true); setLoadError(''); setPage(1); setFilters({ ...form, search: form.search.trim() }); setSelectedUser(null) }
  function resetFilters() { const reset = { role: '', accountStatus: '', search: '' }; setIsLoading(true); setLoadError(''); setForm(reset); setFilters(reset); setPage(1); setSelectedUser(null) }
  function changePage(nextPage) { setIsLoading(true); setLoadError(''); setPage(nextPage) }

  return (
    <main className="admin-ops-main">
      <section className="admin-ops-shell" aria-labelledby="admin-users-heading">
        <header className="admin-ops-heading"><div><p className="admin-ops-eyebrow">Account safety</p><h1 id="admin-users-heading">User directory</h1><p>Inspect profile context and account history without losing your place in the directory.</p></div>{pagination && <span className="admin-ops-count">{pagination.totalItems} users</span>}</header>
        <form className="admin-ops-filters" onSubmit={applyFilters}><div><label htmlFor="user-search">Search</label><input id="user-search" value={form.search} onChange={(event) => setForm({ ...form, search: event.target.value })} placeholder="Name, email, or phone" /></div><div><label htmlFor="user-role">Role</label><select id="user-role" value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}><option value="">All roles</option>{roles.map((role) => <option key={role} value={role}>{formatLabel(role)}</option>)}</select></div><div><label htmlFor="user-status">Status</label><select id="user-status" value={form.accountStatus} onChange={(event) => setForm({ ...form, accountStatus: event.target.value })}><option value="">All statuses</option>{accountStatuses.map((status) => <option key={status} value={status}>{formatLabel(status)}</option>)}</select></div><button type="submit">Apply filters</button><button className="admin-filter-clear" type="button" onClick={resetFilters}>Reset</button></form>
        {successMessage && <p className="admin-ops-message admin-ops-message--success" role="status">{successMessage}</p>}{actionError && <p className="admin-ops-message admin-ops-message--error" role="alert">{actionError}</p>}{isLoading && <div className="admin-loading" role="status">Loading users…</div>}{loadError && <p className="admin-ops-message admin-ops-message--error" role="alert">{loadError}</p>}

        {!isLoading && !loadError && users.length === 0 ? <div className="admin-empty-state"><h2>No matching users</h2><p>Change or reset the current filters.</p></div> : !isLoading && !loadError && <div className="admin-directory-table-wrap"><table className="admin-directory-table"><thead><tr><th>User</th><th>Role</th><th>Status</th><th>Profile context</th><th>Joined</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{users.map((user) => <tr key={user.id}><td data-label="User"><strong>{user.name}</strong><small>{user.email}<br />{user.phone}</small></td><td data-label="Role"><span className="admin-role-badge">{formatLabel(user.role)}</span></td><td data-label="Status"><span className={`admin-account-status admin-account-status--${user.accountStatus.toLowerCase()}`}>{formatLabel(user.accountStatus)}</span></td><td data-label="Profile">{user.ngoProfile?.organizationName || (user.donorProfile ? `${user.donorProfile.city}, ${user.donorProfile.state}` : user.role === 'ADMIN' ? 'Platform administrator' : 'NGO profile not created')}</td><td data-label="Joined">{new Date(user.createdAt).toLocaleDateString('en-IN')}</td><td data-label="Action"><button type="button" disabled={Boolean(activeAction)} onClick={() => openUser(user.id)}>{activeAction === `view-${user.id}` ? 'Loading…' : 'Inspect'}</button></td></tr>)}</tbody></table></div>}
        {pagination && pagination.totalPages > 1 && <nav className="admin-ops-pagination" aria-label="User pages"><button type="button" disabled={page === 1} onClick={() => changePage(page - 1)}>Previous</button><span>Page {page} of {pagination.totalPages}</span><button type="button" disabled={page === pagination.totalPages} onClick={() => changePage(page + 1)}>Next</button></nav>}
      </section>

      {selectedUser && <AdminDrawer eyebrow={`${formatLabel(selectedUser.role)} account`} title={selectedUser.name} onClose={() => setSelectedUser(null)}>
        <section className="admin-drawer-status-row"><span className={`admin-account-status admin-account-status--${selectedUser.accountStatus.toLowerCase()}`}>{formatLabel(selectedUser.accountStatus)}</span><span>Joined {formatDate(selectedUser.createdAt)}</span></section>
        <section className="admin-drawer-section"><h3>Account details</h3><dl className="admin-drawer-grid"><div><dt>Email</dt><dd>{selectedUser.email}</dd></div><div><dt>Phone</dt><dd>{selectedUser.phone}</dd></div><div><dt>Email verified</dt><dd>{selectedUser.emailVerified ? 'Yes' : 'No'}</dd></div><div><dt>Active sessions</dt><dd>{selectedUser._count.sessions}</dd></div><div><dt>Notifications</dt><dd>{selectedUser._count.notifications}</dd></div><div><dt>Donation offers</dt><dd>{selectedUser._count.donationOffers}</dd></div></dl></section>
        {selectedUser.donorProfile && <section className="admin-drawer-section"><h3>Donor profile</h3><p>{selectedUser.donorProfile.city}, {selectedUser.donorProfile.state}</p></section>}
        {selectedUser.ngoProfile && <section className="admin-drawer-section"><h3>NGO profile</h3><dl className="admin-drawer-grid"><div><dt>Organization</dt><dd>{selectedUser.ngoProfile.organizationName}</dd></div><div><dt>Registration</dt><dd>{selectedUser.ngoProfile.registrationNumber}</dd></div><div><dt>Verification</dt><dd>{formatLabel(selectedUser.ngoProfile.verificationStatus)}</dd></div><div><dt>Location</dt><dd>{selectedUser.ngoProfile.city}, {selectedUser.ngoProfile.state}</dd></div></dl></section>}
        <section className="admin-drawer-section"><h3>Suspension history</h3>{selectedUser.accountHistory.length === 0 ? <p>No account restriction actions recorded.</p> : <ol className="admin-history-list">{selectedUser.accountHistory.map((entry) => <li key={entry.id}><span /><div><strong>{formatLabel(entry.action)}</strong><p>{entry.reason}</p><small>{entry.admin.name} · {formatDate(entry.createdAt)}</small></div></li>)}</ol>}</section>
        {selectedUser.role !== 'ADMIN' && ['ACTIVE', 'SUSPENDED'].includes(selectedUser.accountStatus) && <section className="admin-action-panel"><h3>{selectedUser.accountStatus === 'ACTIVE' ? 'Suspend account' : 'Reactivate account'}</h3><p>{selectedUser.accountStatus === 'ACTIVE' ? 'Active sessions will be revoked immediately.' : 'The user will regain access after signing in again.'}</p><label htmlFor="account-action-reason">Required reason</label><textarea id="account-action-reason" rows="4" maxLength="1000" value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Record evidence and reasoning" />{selectedUser.accountStatus === 'ACTIVE' ? <button className="admin-danger-button" type="button" disabled={Boolean(activeAction)} onClick={() => handleAccountAction('suspend')}>{activeAction === 'suspend' ? 'Suspending…' : 'Suspend account'}</button> : <button type="button" disabled={Boolean(activeAction)} onClick={() => handleAccountAction('reactivate')}>{activeAction === 'reactivate' ? 'Reactivating…' : 'Reactivate account'}</button>}</section>}
      </AdminDrawer>}
    </main>
  )
}

export default AdminUsersPage
