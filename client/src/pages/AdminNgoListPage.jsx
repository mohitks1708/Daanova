import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { getAdminNgos } from '../api/admin-ngos'
import './AdminNgoPages.css'

const statuses = ['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED']
const categories = ['EDUCATION', 'HEALTHCARE', 'ANIMAL_WELFARE', 'DISASTER_RELIEF', 'COMMUNITY_DEVELOPMENT', 'ENVIRONMENT', 'OTHER']

function formatLabel(value) {
  return value.toLowerCase().replaceAll('_', ' ').replace(/^./, (letter) => letter.toUpperCase())
}

function daysWaiting(value) {
  return Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 86400000))
}

function AdminNgoListPage() {
  const [searchParams] = useSearchParams()
  const initialStatus = statuses.includes(searchParams.get('status')) ? searchParams.get('status') : 'PENDING'
  const [filters, setFilters] = useState({ status: initialStatus, category: '', state: '', dateFrom: '', dateTo: '', search: '' })
  const [form, setForm] = useState(filters)
  const [ngos, setNgos] = useState([])
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    let isMounted = true
    getAdminNgos({ ...filters, page })
      .then((result) => { if (isMounted) { setNgos(result.data.ngos); setPagination(result.data.pagination) } })
      .catch((error) => { if (isMounted) setLoadError(error.status ? error.message : 'Cannot connect to the Daanova server') })
      .finally(() => { if (isMounted) setIsLoading(false) })
    return () => { isMounted = false }
  }, [filters, page])

  function applyFilters(event) {
    event.preventDefault()
    setIsLoading(true); setLoadError('')
    setPage(1)
    setFilters({ ...form, search: form.search.trim(), state: form.state.trim() })
  }

  function clearFilters() {
    const cleared = { status: 'PENDING', category: '', state: '', dateFrom: '', dateTo: '', search: '' }
    setIsLoading(true); setLoadError(''); setPage(1); setForm(cleared); setFilters(cleared)
  }

  function changePage(nextPage) { setIsLoading(true); setLoadError(''); setPage(nextPage) }

  return (
    <main className="admin-ngo-main">
      <section className="admin-ngo-shell" aria-labelledby="admin-ngos-heading">
        <header className="admin-page-heading">
          <div><p className="admin-eyebrow">Verification operations</p><h1 id="admin-ngos-heading">NGO application queue</h1><p>Prioritize older pending applications and inspect document readiness before review.</p></div>
          {pagination && <span className="admin-result-count">{pagination.totalItems} result{pagination.totalItems === 1 ? '' : 's'}</span>}
        </header>

        <form className="admin-filter-bar admin-filter-bar--expanded" onSubmit={applyFilters}>
          <div className="admin-search-field"><label htmlFor="ngo-search">Search</label><input id="ngo-search" type="search" value={form.search} onChange={(event) => setForm({ ...form, search: event.target.value })} placeholder="Name or registration number" /></div>
          <div><label htmlFor="ngo-status">Status</label><select id="ngo-status" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>{statuses.map((status) => <option key={status} value={status}>{status === 'ALL' ? 'All statuses' : formatLabel(status)}</option>)}</select></div>
          <div><label htmlFor="ngo-category">Category</label><select id="ngo-category" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}><option value="">All categories</option>{categories.map((category) => <option key={category} value={category}>{formatLabel(category)}</option>)}</select></div>
          <div><label htmlFor="ngo-state">State</label><input id="ngo-state" value={form.state} onChange={(event) => setForm({ ...form, state: event.target.value })} placeholder="Any state" /></div>
          <div><label htmlFor="ngo-from">Applied from</label><input id="ngo-from" type="date" value={form.dateFrom} onChange={(event) => setForm({ ...form, dateFrom: event.target.value })} /></div>
          <div><label htmlFor="ngo-to">Applied to</label><input id="ngo-to" type="date" value={form.dateTo} onChange={(event) => setForm({ ...form, dateTo: event.target.value })} /></div>
          <button type="submit">Apply filters</button><button className="admin-filter-clear" type="button" onClick={clearFilters}>Reset</button>
        </form>

        {isLoading && <div className="admin-loading" role="status">Loading NGO applications…</div>}
        {loadError && <p className="admin-message admin-message--error" role="alert">{loadError}</p>}
        {!isLoading && !loadError && ngos.length === 0 && <div className="admin-empty-state"><h2>No matching applications</h2><p>Adjust the filters or return to the pending queue.</p></div>}

        {!isLoading && !loadError && ngos.length > 0 && (
          <div className="admin-ngo-grid">
            {ngos.map((ngo) => {
              const approvedDocuments = ngo.documents.filter((document) => document.reviewStatus === 'APPROVED').length
              const rejectedDocuments = ngo.documents.filter((document) => document.reviewStatus === 'REJECTED').length
              const hasRegistration = ngo.documents.some((document) => document.documentType === 'REGISTRATION_CERTIFICATE')
              const waiting = daysWaiting(ngo.createdAt)
              return (
                <article className="admin-ngo-card" key={ngo.id}>
                  <div className="admin-card-heading"><div><p className="admin-card-kicker">{formatLabel(ngo.category)}</p><h2>{ngo.organizationName}</h2><p>{ngo.registrationNumber}</p></div><span className={`admin-status admin-status--${ngo.verificationStatus.toLowerCase()}`}>{formatLabel(ngo.verificationStatus)}</span></div>
                  <div className="admin-queue-meta"><span>{ngo.city}, {ngo.state}</span><span>Applied {new Date(ngo.createdAt).toLocaleDateString('en-IN')}</span>{ngo.verificationStatus === 'PENDING' && <strong className={waiting >= 7 ? 'is-overdue' : ''}>Waiting {waiting} day{waiting === 1 ? '' : 's'}</strong>}</div>
                  <div className="admin-document-readiness">
                    <div><span>Document readiness</span><strong>{approvedDocuments}/{ngo.documents.length} approved</strong></div>
                    <div className="admin-readiness-track"><span style={{ width: `${ngo.documents.length ? (approvedDocuments / ngo.documents.length) * 100 : 0}%` }} /></div>
                    <p>{hasRegistration ? 'Registration certificate uploaded' : 'Registration certificate missing'}{rejectedDocuments > 0 ? ` · ${rejectedDocuments} rejected` : ''}</p>
                  </div>
                  <div className="admin-ngo-card-footer"><span>Contact: {ngo.user.name}</span><Link className="admin-primary-link" to={`/admin/ngos/${ngo.id}`}>{ngo.verificationStatus === 'PENDING' ? 'Review application' : 'Open record'} →</Link></div>
                </article>
              )
            })}
          </div>
        )}

        {pagination && pagination.totalPages > 1 && <nav className="admin-pagination" aria-label="NGO application pages"><button type="button" disabled={page === 1} onClick={() => changePage(page - 1)}>Previous</button><span>Page {page} of {pagination.totalPages}</span><button type="button" disabled={page === pagination.totalPages} onClick={() => changePage(page + 1)}>Next</button></nav>}
      </section>
    </main>
  )
}

export default AdminNgoListPage
