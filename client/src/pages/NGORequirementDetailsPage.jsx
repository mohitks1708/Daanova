import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { closeNgoRequirement, getNgoRequirement } from '../api/ngo-requirements'
import './NGORequirementDetailsPage.css'

function formatLabel(value) {
  return value.toLowerCase().replaceAll('_', ' ').replace(/^./, (letter) => letter.toUpperCase())
}

function formatDate(value) {
  if (!value) return 'No deadline'
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'long' }).format(new Date(value))
}

function NGORequirementDetailsPage() {
  const { requirementId } = useParams()
  const [requirement, setRequirement] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [isClosing, setIsClosing] = useState(false)

  useEffect(() => {
    let isMounted = true

    getNgoRequirement(requirementId)
      .then((result) => { if (isMounted) setRequirement(result.data.requirement) })
      .catch((requestError) => { if (isMounted) setError(requestError.status ? requestError.message : 'Cannot connect to the Daanova server') })
      .finally(() => { if (isMounted) setIsLoading(false) })

    return () => { isMounted = false }
  }, [requirementId])

  async function handleClose() {
    if (!window.confirm('Close this requirement? New donor offers will be stopped.')) return
    setIsClosing(true)
    setError('')

    try {
      const result = await closeNgoRequirement(requirementId)
      setRequirement(result.data.requirement)
      setMessage(result.message)
    } catch (requestError) {
      setError(requestError.status ? requestError.message : 'Cannot connect to the Daanova server')
    } finally {
      setIsClosing(false)
    }
  }

  if (isLoading) return <main className="ngo-requirement-detail-main"><p role="status">Loading requirement…</p></main>

  if (error && !requirement) {
    return <main className="ngo-requirement-detail-main"><section className="ngo-requirement-detail-shell"><p className="ngo-detail-alert" role="alert">{error}</p><Link to="/ngo/requirements">← Back to requirements</Link></section></main>
  }

  const progress = Math.min(100, Math.round((requirement.quantityFulfilled / requirement.quantityNeeded) * 100))
  const remaining = Math.max(0, requirement.quantityNeeded - requirement.quantityFulfilled)
  const canClose = ['OPEN', 'IN_PROGRESS'].includes(requirement.status)

  return (
    <main className="ngo-requirement-detail-main">
      <section className="ngo-requirement-detail-shell">
        <Link className="ngo-detail-back" to="/ngo/requirements">← Back to all requirements</Link>
        <header className="ngo-detail-hero">
          <div>
            <p className="ngo-detail-eyebrow">{formatLabel(requirement.category)} · {formatLabel(requirement.urgency)} priority</p>
            <h1>{requirement.title}</h1>
            <p>{requirement.description}</p>
          </div>
          <span className={`ngo-detail-status ngo-detail-status--${requirement.status.toLowerCase()}`}>{formatLabel(requirement.status)}</span>
        </header>

        {message && <p className="ngo-detail-success" role="status">{message}</p>}
        {error && <p className="ngo-detail-alert" role="alert">{error}</p>}

        <div className="ngo-detail-layout">
          <div className="ngo-detail-primary">
            <section className="ngo-detail-progress-card">
              <div><span>Fulfilment progress</span><strong>{progress}%</strong></div>
              <div className="ngo-detail-progress" role="progressbar" aria-valuenow={progress} aria-valuemin="0" aria-valuemax="100"><span style={{ width: `${progress}%` }} /></div>
              <dl>
                <div><dt>Received</dt><dd>{requirement.quantityFulfilled} {requirement.unit}</dd></div>
                <div><dt>Still needed</dt><dd>{remaining} {requirement.unit}</dd></div>
                <div><dt>Target</dt><dd>{requirement.quantityNeeded} {requirement.unit}</dd></div>
                <div><dt>Donor offers</dt><dd>{requirement._count?.donationOffers || 0}</dd></div>
              </dl>
            </section>

            <section className="ngo-detail-information">
              <h2>Delivery and timing</h2>
              <dl>
                <div><dt>Deadline</dt><dd>{formatDate(requirement.deadline)}</dd></div>
                <div><dt>Location</dt><dd>{requirement.city}, {requirement.state}</dd></div>
                <div className="ngo-detail-full"><dt>Delivery address</dt><dd>{requirement.deliveryAddress}</dd></div>
                <div><dt>Published</dt><dd>{formatDate(requirement.createdAt)}</dd></div>
                <div><dt>Last updated</dt><dd>{formatDate(requirement.updatedAt)}</dd></div>
              </dl>
            </section>
          </div>

          <aside className="ngo-detail-actions">
            <p className="ngo-detail-eyebrow">Next actions</p>
            <h2>Keep this need moving</h2>
            <Link to={`/ngo/offers?requirementId=${requirement.id}`}>Review related offers</Link>
            <Link className="ngo-detail-secondary" to="/ngo/requirements">Edit from requirements list</Link>
            {canClose && <button type="button" disabled={isClosing} onClick={handleClose}>{isClosing ? 'Closing…' : 'Close requirement'}</button>}
            <p className="ngo-detail-note">Quantity and unit changes are protected once donor commitments exist.</p>
          </aside>
        </div>
      </section>
    </main>
  )
}

export default NGORequirementDetailsPage
