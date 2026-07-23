import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { cancelDonorOffer, getDonorOffers } from '../api/donor-offers'
import './DonorOffersPage.css'

const offerStatuses = [
  'REQUESTED',
  'ACCEPTED',
  'IN_PROGRESS',
  'RECEIVED',
  'COMPLETED',
  'REJECTED',
  'CANCELLED',
]

function formatLabel(value) {
  return value
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/^./, (firstLetter) => firstLetter.toUpperCase())
}

function formatDate(dateValue) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(dateValue))
}

function DonorOffersPage() {
  const [offers, setOffers] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [searchFilter, setSearchFilter] = useState('')
  const [searchForm, setSearchForm] = useState('')
  const [sort, setSort] = useState('NEWEST')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState(null)
  const [refreshVersion, setRefreshVersion] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [activeOfferId, setActiveOfferId] = useState('')

  useEffect(() => {
    let isMounted = true

    async function loadOffers() {
      setIsLoading(true)
      setLoadError('')

      try {
        const result = await getDonorOffers({ status: statusFilter, search: searchFilter, sort, page })

        if (isMounted) {
          setOffers(result.data.offers)
          setPagination(result.data.pagination)
        }
      } catch (error) {
        if (isMounted) {
          setLoadError(
            error.status ? error.message : 'Cannot connect to the Daanova server',
          )
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    loadOffers()

    return () => {
      isMounted = false
    }
  }, [page, refreshVersion, searchFilter, sort, statusFilter])

  async function handleCancel(offerId) {
    setActionError('')
    setSuccessMessage('')
    setActiveOfferId(offerId)

    try {
      const result = await cancelDonorOffer(offerId)

      setSuccessMessage(result.message)
      setRefreshVersion((currentVersion) => currentVersion + 1)
    } catch (error) {
      setActionError(
        error.status ? error.message : 'Cannot connect to the Daanova server',
      )
    } finally {
      setActiveOfferId('')
    }
  }

  function handleStatusChange(status) {
    setPage(1)
    setStatusFilter(status)
  }

  function handleSearchSubmit(event) {
    event.preventDefault()
    setPage(1)
    setSearchFilter(searchForm.trim())
  }

  function clearFilters() {
    setPage(1)
    setStatusFilter('')
    setSearchFilter('')
    setSearchForm('')
    setSort('NEWEST')
  }

  return (
    <main className="donor-offers-main">
      <section className="donor-offers-shell" aria-labelledby="donor-offers-heading">
        <div className="donor-offers-heading">
          <div>
            <p className="donor-offers-eyebrow">Donor workspace</p>
            <h1 id="donor-offers-heading">My Donations</h1>
            <p>Track every item donation offered through Daanova.</p>
          </div>
          {pagination && (
            <span className="donor-offer-count">
              {pagination.totalItems} offer{pagination.totalItems === 1 ? '' : 's'}
            </span>
          )}
        </div>

        <nav className="donor-offer-status-filters" aria-label="Donation status filters">
          <button type="button" aria-pressed={statusFilter === ''} onClick={() => handleStatusChange('')}>All</button>
          {offerStatuses.map((status) => <button type="button" key={status} aria-pressed={statusFilter === status} onClick={() => handleStatusChange(status)}>{formatLabel(status)}</button>)}
        </nav>

        <form className="donor-offer-filter" onSubmit={handleSearchSubmit}>
          <label><span>Search donations</span><input type="search" value={searchForm} onChange={(event) => setSearchForm(event.target.value)} placeholder="NGO, requirement, or item" /></label>
          <label><span>Sort by</span><select value={sort} onChange={(event) => { setPage(1); setSort(event.target.value) }}><option value="NEWEST">Newest first</option><option value="OLDEST">Oldest first</option></select></label>
          <button type="submit">Search</button>
          {(statusFilter || searchFilter || sort !== 'NEWEST') && <button className="donor-offer-clear" type="button" onClick={clearFilters}>Clear filters</button>}
        </form>

        {successMessage && <p className="donor-offer-message donor-offer-message--success" role="status">{successMessage}</p>}
        {actionError && <p className="donor-offer-message donor-offer-message--error" role="alert">{actionError}</p>}
        {isLoading && <p role="status">Loading donation history...</p>}
        {loadError && <p className="donor-offer-message donor-offer-message--error" role="alert">{loadError}</p>}

        {!isLoading && !loadError && offers.length === 0 && (
          <div className="donor-offers-empty">
            <h2>No donation offers found</h2>
            <p>Browse active NGO requirements and offer items that you can donate.</p>
            <Link className="donor-primary-link" to="/requirements">Browse requirements</Link>
          </div>
        )}

        {!isLoading && !loadError && offers.length > 0 && (
          <div className="donor-offer-list">
            {offers.map((offer) => {
              const canCancel = ['REQUESTED', 'ACCEPTED'].includes(offer.status)

              return (
                <article className="donor-offer-card" key={offer.id}>
                  <div className="donor-offer-card-heading">
                    <div>
                      <p className="donor-ngo-name">✓ {offer.requirement.ngo.organizationName}</p>
                      <h2>{offer.requirement.title}</h2>
                    </div>
                    <span className={`donor-offer-status donor-offer-status--${offer.status.toLowerCase()}`}>
                      {formatLabel(offer.status)}
                    </span>
                  </div>

                  <dl className="donor-offer-details">
                    <div><dt>Offered</dt><dd>{offer.quantityOffered} {offer.requirement.unit}</dd></div>
                    <div><dt>Condition</dt><dd>{formatLabel(offer.itemCondition)}</dd></div>
                    <div><dt>Delivery</dt><dd>{formatLabel(offer.deliveryMethod)}</dd></div>
                    <div><dt>Submitted</dt><dd>{formatDate(offer.createdAt)}</dd></div>
                  </dl>

                  <p className="donor-item-description">{offer.itemDescription}</p>
                  {offer.ngoResponseRemarks && (
                    <p className="donor-response-remarks">NGO response: {offer.ngoResponseRemarks}</p>
                  )}
                  <div className="donor-offer-actions">
                    <Link className="donor-primary-link" to={`/donor/offers/${offer.id}`}>
                      View donation details
                    </Link>
                    <Link className="donor-secondary-link" to={`/requirements/${offer.requirement.id}`}>
                      View requirement
                    </Link>
                    {canCancel && (
                      <button
                        className="donor-danger-button"
                        type="button"
                        disabled={Boolean(activeOfferId)}
                        onClick={() => handleCancel(offer.id)}
                      >
                        {activeOfferId === offer.id ? 'Cancelling...' : 'Cancel offer'}
                      </button>
                    )}
                    {offer.status === 'COMPLETED' && (
                      <Link className="donor-primary-link" to={`/donor/offers/${offer.id}/impact-report`}>
                        View impact report
                      </Link>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}

        {pagination && pagination.totalPages > 1 && (
          <nav className="donor-offer-pagination" aria-label="Donation history pages">
            <button type="button" disabled={page === 1} onClick={() => setPage((currentPage) => currentPage - 1)}>Previous</button>
            <span>Page {page} of {pagination.totalPages}</span>
            <button type="button" disabled={page === pagination.totalPages} onClick={() => setPage((currentPage) => currentPage + 1)}>Next</button>
          </nav>
        )}
      </section>
    </main>
  )
}

export default DonorOffersPage
