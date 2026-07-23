import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import AdminDrawer from '../components/AdminDrawer'
import { closeAdminRequirement, getAdminRequirement, getAdminRequirements } from '../api/admin-operations'
import './AdminOperations.css'

const statuses = ['OPEN', 'IN_PROGRESS', 'FULFILLED', 'CLOSED']
const categories = ['CLOTHES', 'BOOKS', 'FOOD', 'MEDICINES', 'STATIONERY', 'EDUCATIONAL_MATERIAL', 'OTHER']
function formatLabel(value) { return value.toLowerCase().replaceAll('_', ' ').replace(/^./, (letter) => letter.toUpperCase()) }
function formatDate(value) { return value ? new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : 'Not set' }

function AdminRequirementsPage() {
  const [searchParams] = useSearchParams()
  const initialStatus = statuses.includes(searchParams.get('status')) ? searchParams.get('status') : ''
  const [filters, setFilters] = useState({ status: initialStatus, category: '', search: '' })
  const [form, setForm] = useState(filters)
  const [requirements, setRequirements] = useState([])
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState(null)
  const [refreshVersion, setRefreshVersion] = useState(0)
  const [selectedRequirement, setSelectedRequirement] = useState(null)
  const [closeReason, setCloseReason] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [activeAction, setActiveAction] = useState('')

  useEffect(() => {
    let isMounted = true
    getAdminRequirements({ ...filters, page })
      .then((result) => { if (isMounted) { setRequirements(result.data.requirements); setPagination(result.data.pagination) } })
      .catch((error) => { if (isMounted) setLoadError(error.status ? error.message : 'Cannot connect to the Daanova server') })
      .finally(() => { if (isMounted) setIsLoading(false) })
    return () => { isMounted = false }
  }, [filters, page, refreshVersion])

  async function openRequirement(requirementId) {
    setActionError(''); setActiveAction(`view-${requirementId}`)
    try { const result = await getAdminRequirement(requirementId); setSelectedRequirement(result.data.requirement); setCloseReason('') }
    catch (error) { setActionError(error.status ? error.message : 'Cannot connect to the server') }
    finally { setActiveAction('') }
  }

  async function handleCloseRequirement() {
    const reason = closeReason.trim()
    if (reason.length < 5) { setActionError('Closure reason must contain at least 5 characters'); return }
    const requested = selectedRequirement.donationOffers.filter((offer) => offer.status === 'REQUESTED').length
    const ongoing = selectedRequirement.donationOffers.filter((offer) => ['ACCEPTED', 'IN_PROGRESS'].includes(offer.status)).length
    if (!window.confirm(`Close ${selectedRequirement.title}? ${requested} pending offer(s) will be cancelled; ${ongoing} accepted or in-progress commitment(s) will remain active.`)) return
    setActionError(''); setSuccessMessage(''); setActiveAction('close')
    try {
      const result = await closeAdminRequirement(selectedRequirement.id, reason)
      const refreshed = await getAdminRequirement(selectedRequirement.id)
      setSelectedRequirement(refreshed.data.requirement); setCloseReason('')
      setSuccessMessage(`${result.message}. ${result.data.requirement.pendingOffersCancelled} pending offer(s) cancelled; ${result.data.requirement.ongoingOffersPreserved} ongoing commitment(s) preserved.`)
      setRefreshVersion((value) => value + 1)
    } catch (error) { setActionError(error.status ? error.message : 'Cannot connect to the server') }
    finally { setActiveAction('') }
  }

  function applyFilters(event) { event.preventDefault(); setIsLoading(true); setLoadError(''); setPage(1); setFilters({ ...form, search: form.search.trim() }); setSelectedRequirement(null) }
  function resetFilters() { const reset = { status: '', category: '', search: '' }; setIsLoading(true); setLoadError(''); setForm(reset); setFilters(reset); setPage(1); setSelectedRequirement(null) }
  function changePage(nextPage) { setIsLoading(true); setLoadError(''); setPage(nextPage) }

  return (
    <main className="admin-ops-main">
      <section className="admin-ops-shell" aria-labelledby="admin-requirements-heading">
        <header className="admin-ops-heading"><div><p className="admin-ops-eyebrow">Content safety</p><h1 id="admin-requirements-heading">Requirement oversight</h1><p>Inspect the full donation context before intervening in an active requirement.</p></div>{pagination && <span className="admin-ops-count">{pagination.totalItems} requirements</span>}</header>
        <form className="admin-ops-filters" onSubmit={applyFilters}><div><label htmlFor="admin-requirement-search">Search</label><input id="admin-requirement-search" value={form.search} onChange={(event) => setForm({ ...form, search: event.target.value })} placeholder="Requirement or NGO name" /></div><div><label htmlFor="admin-requirement-category">Category</label><select id="admin-requirement-category" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}><option value="">All categories</option>{categories.map((category) => <option key={category} value={category}>{formatLabel(category)}</option>)}</select></div><div><label htmlFor="admin-requirement-status">Status</label><select id="admin-requirement-status" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}><option value="">All statuses</option>{statuses.map((status) => <option key={status} value={status}>{formatLabel(status)}</option>)}</select></div><button type="submit">Apply filters</button><button className="admin-filter-clear" type="button" onClick={resetFilters}>Reset</button></form>
        {successMessage && <p className="admin-ops-message admin-ops-message--success" role="status">{successMessage}</p>}{actionError && <p className="admin-ops-message admin-ops-message--error" role="alert">{actionError}</p>}{isLoading && <div className="admin-loading" role="status">Loading requirements…</div>}{loadError && <p className="admin-ops-message admin-ops-message--error" role="alert">{loadError}</p>}

        {!isLoading && !loadError && requirements.length === 0 ? <div className="admin-empty-state"><h2>No matching requirements</h2><p>Adjust or reset the moderation filters.</p></div> : !isLoading && !loadError && <div className="admin-requirement-grid">{requirements.map((requirement) => { const progress = Math.min(100, Math.round((requirement.quantityFulfilled / requirement.quantityNeeded) * 100)); return <article className="admin-requirement-card" key={requirement.id}><div className="admin-card-heading"><div><p className="admin-card-kicker">{formatLabel(requirement.category)} · {formatLabel(requirement.urgency)}</p><h2>{requirement.title}</h2><p>{requirement.ngo.organizationName}</p></div><span className={`admin-account-status admin-account-status--${requirement.status.toLowerCase()}`}>{formatLabel(requirement.status)}</span></div><div className="admin-requirement-progress"><div><span>Fulfilment</span><strong>{progress}%</strong></div><div><span style={{ width: `${progress}%` }} /></div></div><dl><div><dt>Quantity</dt><dd>{requirement.quantityFulfilled} / {requirement.quantityNeeded} {requirement.unit}</dd></div><div><dt>Offers</dt><dd>{requirement._count.donationOffers}</dd></div><div><dt>Location</dt><dd>{requirement.city}, {requirement.state}</dd></div><div><dt>NGO status</dt><dd>{formatLabel(requirement.ngo.verificationStatus)}</dd></div></dl><button type="button" disabled={Boolean(activeAction)} onClick={() => openRequirement(requirement.id)}>{activeAction === `view-${requirement.id}` ? 'Loading…' : 'Inspect context'}</button></article> })}</div>}
        {pagination && pagination.totalPages > 1 && <nav className="admin-ops-pagination" aria-label="Requirement pages"><button type="button" disabled={page === 1} onClick={() => changePage(page - 1)}>Previous</button><span>Page {page} of {pagination.totalPages}</span><button type="button" disabled={page === pagination.totalPages} onClick={() => changePage(page + 1)}>Next</button></nav>}
      </section>

      {selectedRequirement && <AdminDrawer eyebrow={`${formatLabel(selectedRequirement.category)} requirement`} title={selectedRequirement.title} onClose={() => setSelectedRequirement(null)}>
        <section className="admin-drawer-status-row"><span className={`admin-account-status admin-account-status--${selectedRequirement.status.toLowerCase()}`}>{formatLabel(selectedRequirement.status)}</span><span>Created {formatDate(selectedRequirement.createdAt)}</span></section>
        <section className="admin-drawer-section"><h3>Requirement context</h3><p className="admin-drawer-description">{selectedRequirement.description}</p><dl className="admin-drawer-grid"><div><dt>NGO</dt><dd>{selectedRequirement.ngo.organizationName}</dd></div><div><dt>NGO verification</dt><dd>{formatLabel(selectedRequirement.ngo.verificationStatus)}</dd></div><div><dt>Registration</dt><dd>{selectedRequirement.ngo.registrationNumber}</dd></div><div><dt>Urgency</dt><dd>{formatLabel(selectedRequirement.urgency)}</dd></div><div><dt>Progress</dt><dd>{selectedRequirement.quantityFulfilled} / {selectedRequirement.quantityNeeded} {selectedRequirement.unit}</dd></div><div><dt>Remaining</dt><dd>{Math.max(0, selectedRequirement.quantityNeeded - selectedRequirement.quantityFulfilled)} {selectedRequirement.unit}</dd></div><div><dt>Deadline</dt><dd>{formatDate(selectedRequirement.deadline)}</dd></div><div><dt>Last updated</dt><dd>{formatDate(selectedRequirement.updatedAt)}</dd></div><div className="admin-drawer-full"><dt>Delivery location</dt><dd>{selectedRequirement.deliveryAddress}<br />{selectedRequirement.city}, {selectedRequirement.state}</dd></div></dl></section>
        <section className="admin-drawer-section"><h3>Donor offer context</h3><div className="admin-offer-summary"><strong>{selectedRequirement._count.donationOffers}</strong><span>Total offers</span><strong>{selectedRequirement.donationOffers.filter((offer) => offer.status === 'REQUESTED').length}</strong><span>Pending</span><strong>{selectedRequirement.donationOffers.filter((offer) => ['ACCEPTED', 'IN_PROGRESS'].includes(offer.status)).length}</strong><span>Ongoing</span></div>{selectedRequirement.donationOffers.length === 0 ? <p>No donor offers received.</p> : <ul className="admin-recent-offers">{selectedRequirement.donationOffers.map((offer) => <li key={offer.id}><div><strong>{offer.donor.name}</strong><small>{offer.donor.email}</small></div><span>{offer.quantityOffered} {selectedRequirement.unit}</span><i className={`admin-account-status admin-account-status--${offer.status.toLowerCase()}`}>{formatLabel(offer.status)}</i></li>)}</ul>}</section>
        {['OPEN', 'IN_PROGRESS'].includes(selectedRequirement.status) && <section className="admin-action-panel"><h3>Force-close requirement</h3><p>New offers will stop. Pending offers will be cancelled and their donors notified. Accepted or in-progress commitments remain active and are preserved.</p><label htmlFor="requirement-close-reason">Required moderation reason</label><textarea id="requirement-close-reason" rows="4" maxLength="1000" value={closeReason} onChange={(event) => setCloseReason(event.target.value)} placeholder="Describe the policy, safety, or authenticity concern" /><button className="admin-danger-button" type="button" disabled={Boolean(activeAction)} onClick={handleCloseRequirement}>{activeAction === 'close' ? 'Closing…' : 'Close requirement'}</button></section>}
      </AdminDrawer>}
    </main>
  )
}

export default AdminRequirementsPage
