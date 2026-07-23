import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import {
  acceptNgoOffer,
  confirmNgoOfferReceived,
  getNgoOffers,
  markNgoOfferInProgress,
  rejectNgoOffer,
} from '../api/ngo-offers'
import './NGOOffersPage.css'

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
  if (!dateValue) {
    return 'Not reached'
  }

  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(dateValue))
}

function NGOOffersPage() {
  const [searchParams] = useSearchParams()
  const [offers, setOffers] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [requirementFilterInput, setRequirementFilterInput] = useState(() => searchParams.get('requirementId') || '')
  const [requirementFilter, setRequirementFilter] = useState(() => searchParams.get('requirementId') || '')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState(null)
  const [refreshVersion, setRefreshVersion] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [activeAction, setActiveAction] = useState('')
  const [remarks, setRemarks] = useState({})

  useEffect(() => {
    let isMounted = true

    async function loadOffers() {
      setIsLoading(true)
      setLoadError('')

      try {
        const result = await getNgoOffers({
          requirementId: requirementFilter,
          status: statusFilter,
          page,
        })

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
  }, [page, refreshVersion, requirementFilter, statusFilter])

  function beginAction(actionName, offerId) {
    setActionError('')
    setSuccessMessage('')
    setActiveAction(`${actionName}-${offerId}`)
  }

  function finishAction(message, offerId) {
    setSuccessMessage(message)
    setRemarks((currentRemarks) => ({
      ...currentRemarks,
      [offerId]: '',
    }))
    setRefreshVersion((currentVersion) => currentVersion + 1)
  }

  function failAction(error) {
    setActionError(
      error.status ? error.message : 'Cannot connect to the Daanova server',
    )
  }

  async function handleAccept(offerId) {
    beginAction('accept', offerId)

    try {
      const result = await acceptNgoOffer(offerId, remarks[offerId]?.trim())
      finishAction(result.message, offerId)
    } catch (error) {
      failAction(error)
    } finally {
      setActiveAction('')
    }
  }

  async function handleReject(offerId) {
    const rejectionRemarks = remarks[offerId]?.trim() || ''

    if (rejectionRemarks.length < 5) {
      setActionError('Rejection remarks must contain at least 5 characters')
      return
    }

    beginAction('reject', offerId)

    try {
      const result = await rejectNgoOffer(offerId, rejectionRemarks)
      finishAction(result.message, offerId)
    } catch (error) {
      failAction(error)
    } finally {
      setActiveAction('')
    }
  }

  async function handleInProgress(offerId) {
    beginAction('progress', offerId)

    try {
      const result = await markNgoOfferInProgress(offerId)
      finishAction(result.message, offerId)
    } catch (error) {
      failAction(error)
    } finally {
      setActiveAction('')
    }
  }

  async function handleReceived(offerId) {
    beginAction('received', offerId)

    try {
      const result = await confirmNgoOfferReceived(offerId)
      finishAction(result.message, offerId)
    } catch (error) {
      failAction(error)
    } finally {
      setActiveAction('')
    }
  }

  function handleFilterSubmit(event) {
    event.preventDefault()
    setPage(1)
    setRequirementFilter(requirementFilterInput)
  }

  function clearRequirementFilter() {
    setPage(1)
    setRequirementFilterInput('')
    setRequirementFilter('')
  }

  return (
    <main className="ngo-offers-main">
      <section className="ngo-offers-shell" aria-labelledby="ngo-offers-heading">
        <div className="ngo-offers-heading">
          <div>
            <p className="ngo-offers-eyebrow">NGO workspace</p>
            <h1 id="ngo-offers-heading">Incoming Offers</h1>
            <p>Review donations offered for your organization’s requirements.</p>
          </div>
          {pagination && (
            <span className="ngo-offers-count">
              {pagination.totalItems} offer{pagination.totalItems === 1 ? '' : 's'}
            </span>
          )}
        </div>

        <section className="ngo-offer-workflow" aria-label="Donation offer workflow">
          <span><strong>1</strong> Review request</span><i>→</i><span><strong>2</strong> Accept & coordinate</span><i>→</i><span><strong>3</strong> Start delivery</span><i>→</i><span><strong>4</strong> Confirm receipt</span><i>→</i><span><strong>5</strong> Publish impact</span>
        </section>

        <form className="ngo-offer-filters" onSubmit={handleFilterSubmit}>
          <div>
            <label htmlFor="ngo-offer-status">Status</label>
            <select
              id="ngo-offer-status"
              value={statusFilter}
              onChange={(event) => {
                setPage(1)
                setStatusFilter(event.target.value)
              }}
            >
              <option value="">All statuses</option>
              {offerStatuses.map((status) => (
                <option key={status} value={status}>{formatLabel(status)}</option>
              ))}
            </select>
          </div>
          <div className="ngo-offer-requirement-filter">
            <label htmlFor="ngo-offer-requirement">Requirement ID (optional)</label>
            <input
              id="ngo-offer-requirement"
              value={requirementFilterInput}
              onChange={(event) => setRequirementFilterInput(event.target.value)}
              placeholder="Paste a requirement UUID"
            />
          </div>
          <button type="submit">Apply</button>
          <button className="ngo-offer-secondary-button" type="button" onClick={clearRequirementFilter}>Clear ID</button>
        </form>

        {successMessage && <p className="ngo-offer-message ngo-offer-message--success" role="status">{successMessage}</p>}
        {actionError && <p className="ngo-offer-message ngo-offer-message--error" role="alert">{actionError}</p>}
        {isLoading && <p role="status">Loading incoming offers...</p>}
        {loadError && <p className="ngo-offer-message ngo-offer-message--error" role="alert">{loadError}</p>}

        {!isLoading && !loadError && offers.length === 0 && (
          <div className="ngo-offers-empty">
            <h2>No offers found</h2>
            <p>New Donor offers for your active requirements will appear here.</p>
          </div>
        )}

        {!isLoading && !loadError && offers.length > 0 && (
          <div className="ngo-offer-list">
            {offers.map((offer) => (
              <article className="ngo-offer-card" key={offer.id}>
                <div className="ngo-offer-card-heading">
                  <div>
                    <p className="ngo-offer-category">{formatLabel(offer.requirement.category)}</p>
                    <h2>{offer.requirement.title}</h2>
                  </div>
                  <span className={`ngo-offer-status ngo-offer-status--${offer.status.toLowerCase()}`}>
                    {formatLabel(offer.status)}
                  </span>
                </div>

                <div className="ngo-offer-information">
                  <section aria-labelledby={`donor-${offer.id}`}>
                    <h3 id={`donor-${offer.id}`}>Donor</h3>
                    <dl>
                      <div><dt>Name</dt><dd>{offer.donor.name}</dd></div>
                      <div><dt>Email</dt><dd>{offer.donor.email}</dd></div>
                      <div><dt>Phone</dt><dd>{offer.donor.phone}</dd></div>
                      <div><dt>Location</dt><dd>{offer.donor.donorProfile ? `${offer.donor.donorProfile.city}, ${offer.donor.donorProfile.state}` : 'Not provided'}</dd></div>
                    </dl>
                  </section>
                  <section aria-labelledby={`items-${offer.id}`}>
                    <h3 id={`items-${offer.id}`}>Offered items</h3>
                    <dl>
                      <div><dt>Quantity</dt><dd>{offer.quantityOffered} {offer.requirement.unit}</dd></div>
                      <div><dt>Condition</dt><dd>{formatLabel(offer.itemCondition)}</dd></div>
                      <div><dt>Delivery</dt><dd>{formatLabel(offer.deliveryMethod)}</dd></div>
                      <div><dt>Submitted</dt><dd>{formatDate(offer.createdAt)}</dd></div>
                    </dl>
                  </section>
                </div>

                <div className="ngo-offer-notes">
                  <p><strong>Item description:</strong> {offer.itemDescription}</p>
                  {offer.donorMessage && <p><strong>Donor message:</strong> {offer.donorMessage}</p>}
                  {offer.pickupAddress && <p><strong>Pickup address:</strong> {offer.pickupAddress}</p>}
                  <p><strong>Your delivery address:</strong> {offer.requirement.deliveryAddress}</p>
                  {offer.ngoResponseRemarks && <p><strong>NGO response:</strong> {offer.ngoResponseRemarks}</p>}
                </div>

                <ol className="ngo-offer-timeline" aria-label="Donation status timeline">
                  <li className="timeline-complete"><strong>Requested</strong><span>{formatDate(offer.createdAt)}</span></li>
                  <li className={offer.acceptedAt ? 'timeline-complete' : ''}><strong>Accepted</strong><span>{formatDate(offer.acceptedAt)}</span></li>
                  <li className={offer.inProgressAt ? 'timeline-complete' : ''}><strong>In progress</strong><span>{formatDate(offer.inProgressAt)}</span></li>
                  <li className={offer.receivedAt ? 'timeline-complete' : ''}><strong>Received</strong><span>{formatDate(offer.receivedAt)}</span></li>
                  <li className={offer.completedAt ? 'timeline-complete' : ''}><strong>Impact completed</strong><span>{formatDate(offer.completedAt)}</span></li>
                </ol>

                {offer.status === 'REQUESTED' && (
                  <div className="ngo-offer-decision-panel">
                    <label htmlFor={`remarks-${offer.id}`}>Coordination or rejection remarks</label>
                    <textarea
                      id={`remarks-${offer.id}`}
                      rows="3"
                      maxLength="1000"
                      value={remarks[offer.id] || ''}
                      onChange={(event) => setRemarks((currentRemarks) => ({
                        ...currentRemarks,
                        [offer.id]: event.target.value,
                      }))}
                      placeholder="Optional for acceptance; required for rejection"
                    />
                    <div className="ngo-offer-actions">
                      <button type="button" disabled={Boolean(activeAction)} onClick={() => handleAccept(offer.id)}>
                        {activeAction === `accept-${offer.id}` ? 'Accepting...' : 'Accept offer'}
                      </button>
                      <button className="ngo-offer-danger-button" type="button" disabled={Boolean(activeAction)} onClick={() => handleReject(offer.id)}>
                        {activeAction === `reject-${offer.id}` ? 'Rejecting...' : 'Reject offer'}
                      </button>
                    </div>
                  </div>
                )}

                {offer.status === 'ACCEPTED' && (
                  <div className="ngo-offer-actions">
                    <button type="button" disabled={Boolean(activeAction)} onClick={() => handleInProgress(offer.id)}>
                      {activeAction === `progress-${offer.id}` ? 'Updating...' : 'Start delivery'}
                    </button>
                  </div>
                )}

                {offer.status === 'IN_PROGRESS' && (
                  <div className="ngo-receipt-panel">
                    <p><strong>Important:</strong> Confirm only after physically receiving the items. This increases the requirement’s fulfilled quantity.</p>
                    <button type="button" disabled={Boolean(activeAction)} onClick={() => handleReceived(offer.id)}>
                      {activeAction === `received-${offer.id}` ? 'Confirming...' : 'Confirm items received'}
                    </button>
                  </div>
                )}

                {offer.status === 'RECEIVED' && (
                  <div className="ngo-impact-reminder">
                    <p>Items received. The next step is to publish where these donated items were used.</p>
                    <Link to={`/ngo/offers/${offer.id}/impact-report`}>Create impact report</Link>
                  </div>
                )}
                {offer.status === 'COMPLETED' && (
                  <div className="ngo-impact-reminder">
                    <p>The impact report has been published and the Donor was notified.</p>
                    <Link to={`/ngo/offers/${offer.id}/impact-report`}>View published report</Link>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}

        {pagination && pagination.totalPages > 1 && (
          <nav className="ngo-offer-pagination" aria-label="Incoming offer pages">
            <button type="button" disabled={page === 1} onClick={() => setPage((currentPage) => currentPage - 1)}>Previous</button>
            <span>Page {page} of {pagination.totalPages}</span>
            <button type="button" disabled={page === pagination.totalPages} onClick={() => setPage((currentPage) => currentPage + 1)}>Next</button>
          </nav>
        )}
      </section>
    </main>
  )
}

export default NGOOffersPage
