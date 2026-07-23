import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { getPublicRequirement } from '../api/public-requirements'
import { createDonorOffer } from '../api/donor-offers'
import './PublicRequirements.css'

function DetailIcon({ name }) {
  const paths = {
    back: <><path d="M19 12H5M11 18l-6-6 6-6" /></>,
    location: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    check: <><circle cx="12" cy="12" r="9" /><path d="m8 12 2.5 2.5L16 9" /></>,
    parcel: <><path d="m4 7 8-4 8 4-8 4-8-4Z" /><path d="M4 7v10l8 4 8-4V7M12 11v10" /></>,
    dropoff: <><path d="M5 20h14M7 17V8h10v9M9 8V5h6v3" /><path d="M10 13h4" /></>,
    pickup: <><path d="M3 7h12v10H3zM15 10h3l3 3v4h-6z" /><circle cx="7" cy="18" r="2" /><circle cx="17" cy="18" r="2" /></>,
    courier: <><path d="M4 6h16v12H4zM4 10h16M8 6v12" /></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
  }
  return <svg className="need-icon" viewBox="0 0 24 24" aria-hidden="true">{paths[name] || paths.parcel}</svg>
}

function formatLabel(value) {
  return value.toLowerCase().replaceAll('_', ' ').replace(/^./, (letter) => letter.toUpperCase())
}

function formatDate(dateValue) {
  if (!dateValue) return 'Open until fulfilled'
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'long' }).format(new Date(dateValue))
}

function RequirementDetailsPage({ currentUser }) {
  const { requirementId } = useParams()
  const [requirement, setRequirement] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [deliveryMethod, setDeliveryMethod] = useState('DONOR_DROP_OFF')
  const [offerError, setOfferError] = useState('')
  const [offerFieldErrors, setOfferFieldErrors] = useState([])
  const [offerSuccess, setOfferSuccess] = useState('')
  const [isSubmittingOffer, setIsSubmittingOffer] = useState(false)

  useEffect(() => {
    let isMounted = true
    async function loadRequirement() {
      try {
        const result = await getPublicRequirement(requirementId)
        if (isMounted) setRequirement(result.data.requirement)
      } catch (error) {
        if (isMounted) setLoadError(error.status ? error.message : 'Cannot connect to the Daanova server')
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }
    loadRequirement()
    return () => { isMounted = false }
  }, [requirementId])

  async function handleOfferSubmit(event) {
    event.preventDefault()
    setOfferError('')
    setOfferFieldErrors([])
    setOfferSuccess('')
    setIsSubmittingOffer(true)
    const form = event.currentTarget
    const formData = new FormData(form)
    const pickupAddress = formData.get('pickupAddress')?.trim()
    const donorMessage = formData.get('donorMessage').trim()
    const offerData = {
      requirementId,
      quantityOffered: Number(formData.get('quantityOffered')),
      itemCondition: formData.get('itemCondition'),
      itemDescription: formData.get('itemDescription'),
      deliveryMethod,
    }
    if (donorMessage) offerData.donorMessage = donorMessage
    if (deliveryMethod === 'NGO_PICKUP' && pickupAddress) offerData.pickupAddress = pickupAddress

    try {
      const result = await createDonorOffer(offerData)
      setOfferSuccess(result.message)
      form.reset()
      setDeliveryMethod('DONOR_DROP_OFF')
    } catch (error) {
      setOfferError(error.status ? error.message : 'Cannot connect to the Daanova server')
      setOfferFieldErrors(error.details || [])
    } finally {
      setIsSubmittingOffer(false)
    }
  }

  if (isLoading) {
    return (
      <main className="public-requirements-main">
        <div className="requirement-detail-loading" role="status">
          <span className="public-loader" aria-hidden="true" />
          <h1>Opening this need</h1>
          <p>Loading the latest information from the NGO.</p>
        </div>
      </main>
    )
  }

  if (loadError || !requirement) {
    return (
      <main className="public-requirements-main">
        <section className="requirement-detail-error" role="alert">
          <p className="needs-kicker">Unable to open need</p>
          <h1>{loadError || 'Donation requirement not found'}</h1>
          <p>The listing may have been closed or the server may be temporarily unavailable.</p>
          <Link className="public-secondary-link" to="/requirements"><DetailIcon name="back" /> Back to Explore Needs</Link>
        </section>
      </main>
    )
  }

  const remaining = Math.max(0, requirement.quantityNeeded - requirement.quantityFulfilled)
  const progress = Math.min(100, requirement.progressPercentage)
  const deliveryOptions = [
    { value: 'DONOR_DROP_OFF', icon: 'dropoff', title: 'Drop off', description: 'Take items to the NGO' },
    { value: 'NGO_PICKUP', icon: 'pickup', title: 'NGO pickup', description: 'Request collection' },
    { value: 'COURIER', icon: 'courier', title: 'Courier', description: 'Send the items yourself' },
  ]

  return (
    <main className="public-requirements-main requirement-detail-main">
      <article className="requirement-detail-shell">
        <header className="requirement-detail-hero">
          <Link className="public-back-link" to="/requirements"><DetailIcon name="back" /> Explore all needs</Link>
          <div className="requirement-detail-hero__content">
            <div className="requirement-detail-hero__copy">
              <div className="public-card-heading">
                <span className="public-category-badge">{formatLabel(requirement.category)}</span>
                <span className={`public-urgency public-urgency--${requirement.urgency.toLowerCase()}`}>{formatLabel(requirement.urgency)} priority</span>
              </div>
              <h1>{requirement.title}</h1>
              <p>{requirement.description}</p>
              <div className="requirement-hero-meta">
                <span><DetailIcon name="location" />{requirement.city}, {requirement.state}</span>
                <span><DetailIcon name="calendar" />{formatDate(requirement.deadline)}</span>
              </div>
            </div>
            <div className="requirement-quantity-card">
              <p>Still needed</p>
              <strong>{remaining}</strong>
              <span>{requirement.unit}</span>
              <div className="public-progress__track" role="progressbar" aria-label={`${progress}% fulfilled`} aria-valuenow={progress} aria-valuemin="0" aria-valuemax="100">
                <span style={{ width: `${progress}%` }} />
              </div>
              <small>{requirement.quantityFulfilled} received · {progress}% fulfilled</small>
            </div>
          </div>
        </header>

        <div className="requirement-detail-layout">
          <div className="requirement-detail-content">
            <section className="requirement-detail-section" aria-labelledby="need-details-heading">
              <div className="requirement-section-heading">
                <span><DetailIcon name="parcel" /></span>
                <div><p className="needs-kicker">At a glance</p><h2 id="need-details-heading">What the community needs</h2></div>
              </div>
              <dl className="requirement-detail-grid">
                <div><dt>Total requested</dt><dd>{requirement.quantityNeeded} {requirement.unit}</dd></div>
                <div><dt>Already received</dt><dd>{requirement.quantityFulfilled} {requirement.unit}</dd></div>
                <div><dt>Current status</dt><dd>{formatLabel(requirement.status)}</dd></div>
                <div><dt>Deadline</dt><dd>{formatDate(requirement.deadline)}</dd></div>
              </dl>
            </section>

            <section className="requirement-detail-section verified-ngo-panel" aria-labelledby="verified-ngo-heading">
              <div className="verified-ngo-mark"><DetailIcon name="check" /></div>
              <p className="verified-label">Daanova verified organization</p>
              <h2 id="verified-ngo-heading">{requirement.ngo.organizationName}</h2>
              <p>{requirement.ngo.description || 'This organization has completed Daanova’s verification process.'}</p>
              <dl className="requirement-detail-grid">
                <div><dt>Focus area</dt><dd>{formatLabel(requirement.ngo.category)}</dd></div>
                <div><dt>Based in</dt><dd>{requirement.ngo.city}, {requirement.ngo.state}</dd></div>
              </dl>
              <Link className="public-secondary-link" to={`/ngos/${requirement.ngo.id}`}>View verified NGO profile <DetailIcon name="arrow" /></Link>
              {requirement.ngo.websiteUrl && <a href={requirement.ngo.websiteUrl} target="_blank" rel="noreferrer">Visit organization website <DetailIcon name="arrow" /></a>}
            </section>
          </div>

          <aside className="donation-action-panel" aria-label="Donation action">
            {!currentUser && (
              <div className="donation-action-intro">
                <span className="donation-action-icon"><DetailIcon name="parcel" /></span>
                <p className="needs-kicker">Make this need smaller</p>
                <h2>You can help with any quantity.</h2>
                <p>Log in with a donor account to tell the NGO what you can contribute.</p>
                <Link className="public-primary-link" to={`/login?returnTo=${encodeURIComponent(`/requirements/${requirement.id}`)}`}>Log in to donate <DetailIcon name="arrow" /></Link>
                <small>Submitting an offer does not require online payment.</small>
              </div>
            )}

            {currentUser?.role === 'DONOR' && (
              <>
                <div className="donation-action-intro">
                  <p className="needs-kicker">Your donation offer</p>
                  <h2>Tell the NGO what you can provide.</h2>
                  <p>The organization will review your offer and confirm the next step.</p>
                </div>
                {offerSuccess ? (
                  <div className="offer-success-message" role="status">
                    <span><DetailIcon name="check" /></span>
                    <h3>Offer sent successfully</h3>
                    <p>{offerSuccess}</p>
                    <Link className="public-primary-link" to="/donor/offers">Track my offer <DetailIcon name="arrow" /></Link>
                  </div>
                ) : (
                  <form className="donation-offer-form" onSubmit={handleOfferSubmit}>
                    <div className="donation-offer-field">
                      <label htmlFor="quantityOffered">Quantity offered</label>
                      <input id="quantityOffered" name="quantityOffered" type="number" min="1" max={Math.max(1, remaining)} placeholder={`Up to ${Math.max(1, remaining)}`} required />
                    </div>
                    <div className="donation-offer-field">
                      <label htmlFor="itemCondition">Item condition</label>
                      <select id="itemCondition" name="itemCondition" defaultValue="" required>
                        <option value="" disabled>Select condition</option>
                        <option value="NEW">New</option><option value="LIKE_NEW">Like new</option><option value="GOOD">Good</option><option value="USABLE">Usable</option>
                      </select>
                    </div>
                    <div className="donation-offer-field donation-offer-field--full">
                      <label htmlFor="itemDescription">Describe your items</label>
                      <textarea id="itemDescription" name="itemDescription" rows="4" maxLength="1000" placeholder="Include sizes, packaging, expiry dates, book condition, or other useful details" required />
                    </div>
                    <fieldset className="donation-methods donation-offer-field--full">
                      <legend>How will the items reach the NGO?</legend>
                      <div className="donation-method-grid">
                        {deliveryOptions.map((option) => (
                          <label className={deliveryMethod === option.value ? 'donation-method donation-method--active' : 'donation-method'} key={option.value}>
                            <input type="radio" name="deliveryMethod" value={option.value} checked={deliveryMethod === option.value} onChange={(event) => setDeliveryMethod(event.target.value)} />
                            <span><DetailIcon name={option.icon} /></span>
                            <strong>{option.title}</strong><small>{option.description}</small>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    {deliveryMethod === 'NGO_PICKUP' && (
                      <div className="donation-offer-field donation-offer-field--full">
                        <label htmlFor="pickupAddress">Pickup address</label>
                        <textarea id="pickupAddress" name="pickupAddress" rows="3" maxLength="300" placeholder="Full address where the NGO can collect the items" required />
                      </div>
                    )}
                    <div className="donation-offer-field donation-offer-field--full">
                      <label htmlFor="donorMessage">Message to the NGO <span>(optional)</span></label>
                      <textarea id="donorMessage" name="donorMessage" rows="3" maxLength="500" placeholder="Share a preferred time or any other helpful note" />
                    </div>
                    {offerError && (
                      <div className="offer-error-message donation-offer-field--full" role="alert">
                        <strong>{offerError}</strong>
                        {offerFieldErrors.length > 0 && <ul>{offerFieldErrors.map((error, index) => <li key={`${error.field}-${index}`}>{error.field}: {error.message}</li>)}</ul>}
                      </div>
                    )}
                    <button className="donation-submit-button" type="submit" disabled={isSubmittingOffer}>
                      {isSubmittingOffer ? 'Sending your offer…' : 'Send donation offer'}
                    </button>
                    <p className="donation-form-note">The NGO will accept or decline this offer before delivery is arranged.</p>
                  </form>
                )}
              </>
            )}

            {currentUser && currentUser.role !== 'DONOR' && (
              <div className="donation-action-intro">
                <span className="donation-action-icon"><DetailIcon name="parcel" /></span>
                <p className="needs-kicker">Donor access</p>
                <h2>A donor account is required.</h2>
                <p>Only registered donors can submit offers. You can still share this need with someone who may be able to help.</p>
              </div>
            )}
          </aside>
        </div>
      </article>
    </main>
  )
}

export default RequirementDetailsPage
