import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { cancelDonorOffer, getDonorOffer } from '../api/donor-offers'
import './DonorOfferDetailsPage.css'

const journey = [
  ['REQUESTED', 'Offer sent', 'createdAt'],
  ['ACCEPTED', 'Accepted by NGO', 'acceptedAt'],
  ['IN_PROGRESS', 'Delivery in progress', 'inProgressAt'],
  ['RECEIVED', 'Items received', 'receivedAt'],
  ['COMPLETED', 'Donation completed', 'completedAt'],
]

function formatLabel(value) {
  return value.toLowerCase().replaceAll('_', ' ').replace(/^./, (letter) => letter.toUpperCase())
}

function formatDate(value, includeTime = false) {
  if (!value) return 'Pending'
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', ...(includeTime ? { timeStyle: 'short' } : {}) }).format(new Date(value))
}

function DonorOfferDetailsPage() {
  const { offerId } = useParams()
  const [offer, setOffer] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionMessage, setActionMessage] = useState('')
  const [actionError, setActionError] = useState('')
  const [isCancelling, setIsCancelling] = useState(false)

  useEffect(() => {
    let isMounted = true
    getDonorOffer(offerId)
      .then((result) => { if (isMounted) setOffer(result.data.offer) })
      .catch((error) => { if (isMounted) setLoadError(error.status ? error.message : 'Cannot connect to the Daanova server') })
      .finally(() => { if (isMounted) setIsLoading(false) })
    return () => { isMounted = false }
  }, [offerId])

  async function handleCancel() {
    setIsCancelling(true)
    setActionError('')
    try {
      const result = await cancelDonorOffer(offerId)
      setOffer(result.data.offer)
      setActionMessage(result.message)
    } catch (error) {
      setActionError(error.status ? error.message : 'Cannot connect to the Daanova server')
    } finally {
      setIsCancelling(false)
    }
  }

  if (isLoading) return <main className="donor-detail-main"><div className="donor-detail-state" role="status"><span /><h1>Opening donation details</h1><p>Loading the latest update from the NGO.</p></div></main>
  if (loadError || !offer) return <main className="donor-detail-main"><div className="donor-detail-state donor-detail-state--error" role="alert"><h1>{loadError || 'Donation not found'}</h1><p>This donation may not exist or may belong to another account.</p><Link to="/donor/offers">Back to My Donations</Link></div></main>

  const currentIndex = journey.findIndex(([status]) => status === offer.status)
  const isStopped = ['REJECTED', 'CANCELLED'].includes(offer.status)
  const canCancel = ['REQUESTED', 'ACCEPTED'].includes(offer.status)

  return (
    <main className="donor-detail-main">
      <article className="donor-detail-shell">
        <Link className="donor-detail-back" to="/donor/offers">← My Donations</Link>
        <header className="donor-detail-hero">
          <div><p className="donor-detail-kicker">Donation record</p><span className={`donor-detail-status donor-detail-status--${offer.status.toLowerCase()}`}>{formatLabel(offer.status)}</span><h1>{offer.requirement.title}</h1><p>With ✓ {offer.requirement.ngo.organizationName}</p></div>
          <div className="donor-detail-quantity"><span>You offered</span><strong>{offer.quantityOffered}</strong><small>{offer.requirement.unit}</small></div>
        </header>

        {actionMessage && <p className="donor-detail-message donor-detail-message--success" role="status">{actionMessage}</p>}
        {actionError && <p className="donor-detail-message donor-detail-message--error" role="alert">{actionError}</p>}

        <div className="donor-detail-layout">
          <div className="donor-detail-content">
            <section className="donor-detail-card">
              <p className="donor-detail-kicker">Donation journey</p><h2>Where your contribution stands</h2>
              {isStopped && <div className="donor-detail-stopped"><strong>This donation was {offer.status.toLowerCase()}.</strong><p>{offer.ngoResponseRemarks || 'The successful delivery journey has stopped for this offer.'}</p></div>}
              <ol className="donor-detail-timeline">
                {journey.map(([status, label, dateField], index) => {
                  const reached = !isStopped && index <= currentIndex
                  return <li className={reached ? 'is-reached' : ''} key={status}><span>{reached ? '✓' : index + 1}</span><div><strong>{label}</strong><time>{reached ? formatDate(offer[dateField], true) : 'Not reached yet'}</time></div></li>
                })}
              </ol>
            </section>

            <section className="donor-detail-card">
              <p className="donor-detail-kicker">What you offered</p><h2>Item and delivery details</h2>
              <dl className="donor-detail-grid">
                <div><dt>Quantity</dt><dd>{offer.quantityOffered} {offer.requirement.unit}</dd></div>
                <div><dt>Condition</dt><dd>{formatLabel(offer.itemCondition)}</dd></div>
                <div><dt>Delivery method</dt><dd>{formatLabel(offer.deliveryMethod)}</dd></div>
                <div><dt>Submitted</dt><dd>{formatDate(offer.createdAt, true)}</dd></div>
              </dl>
              <div className="donor-detail-note"><strong>Item description</strong><p>{offer.itemDescription}</p></div>
              {offer.donorMessage && <div className="donor-detail-note"><strong>Your message</strong><p>{offer.donorMessage}</p></div>}
              {offer.ngoResponseRemarks && <div className="donor-detail-note donor-detail-note--ngo"><strong>NGO response</strong><p>{offer.ngoResponseRemarks}</p></div>}
              {offer.pickupAddress && <div className="donor-detail-note"><strong>Pickup address</strong><p>{offer.pickupAddress}</p></div>}
              {offer.requirement.deliveryAddress && <div className="donor-detail-note"><strong>NGO delivery address</strong><p>{offer.requirement.deliveryAddress}</p></div>}
            </section>
          </div>

          <aside className="donor-detail-side">
            <section><p className="donor-detail-kicker">Verified organization</p><h2>{offer.requirement.ngo.organizationName}</h2><p>{formatLabel(offer.requirement.ngo.category)} · {offer.requirement.city}, {offer.requirement.state}</p><Link to={`/ngos/${offer.requirement.ngo.id}`}>View public NGO profile →</Link></section>
            <section><p className="donor-detail-kicker">Requirement</p><h2>{offer.requirement.title}</h2><p>{offer.requirement.description}</p><Link to={`/requirements/${offer.requirement.id}`}>View original need →</Link></section>
            {offer.status === 'COMPLETED' && <Link className="donor-detail-impact" to={`/donor/offers/${offer.id}/impact-report`}>Open impact report <span>→</span></Link>}
            {canCancel && <div className="donor-detail-cancel"><strong>Need to withdraw?</strong><p>Cancellation is permanent. The NGO will see that this offer is no longer available.</p><button type="button" disabled={isCancelling} onClick={handleCancel}>{isCancelling ? 'Cancelling…' : 'Cancel this offer'}</button></div>}
          </aside>
        </div>
      </article>
    </main>
  )
}

export default DonorOfferDetailsPage
