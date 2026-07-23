import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { getPublicNgo } from '../api/public-ngos'
import './PublicNgos.css'

function formatLabel(value) {
  return value.toLowerCase().replaceAll('_', ' ').replace(/^./, (letter) => letter.toUpperCase())
}

function formatDate(value) {
  if (!value) return 'Not available'
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(value))
}

function PublicNgoProfilePage() {
  const { ngoId } = useParams()
  const [ngo, setNgo] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    let isMounted = true
    getPublicNgo(ngoId)
      .then((result) => { if (isMounted) setNgo(result.data.ngo) })
      .catch((error) => { if (isMounted) setErrorMessage(error.status ? error.message : 'Cannot connect to the Daanova server') })
      .finally(() => { if (isMounted) setIsLoading(false) })
    return () => { isMounted = false }
  }, [ngoId])

  if (isLoading) return <main className="public-ngo-profile-main"><div className="public-ngo-state" role="status"><span className="public-ngo-loader" /><h1>Opening verified profile</h1><p>Gathering the organization&apos;s public record.</p></div></main>
  if (errorMessage || !ngo) return <main className="public-ngo-profile-main"><div className="public-ngo-state public-ngo-state--error" role="alert"><h1>{errorMessage || 'Verified NGO not found'}</h1><p>This profile may no longer be publicly available.</p><Link to="/ngos">Back to verified NGOs</Link></div></main>

  const metrics = ngo.trustMetrics
  const hasHistory = metrics.totalRequirements > 0

  return (
    <main className="public-ngo-profile-main">
      <header className="public-ngo-profile-hero">
        <Link to="/ngos" className="public-ngo-profile-back">← Verified NGOs</Link>
        <div className="public-ngo-profile-identity">
          <span className="public-ngo-mark public-ngo-mark--large" aria-hidden="true">{ngo.organizationName.charAt(0)}</span>
          <div><span className="public-ngo-verified">✓ Daanova verified</span><p>{formatLabel(ngo.category)} · {ngo.city}, {ngo.state}</p><h1>{ngo.organizationName}</h1><p>{ngo.description || 'A verified organization supporting its community through accountable work.'}</p></div>
        </div>
      </header>

      <div className="public-ngo-profile-layout">
        <div className="public-ngo-profile-content">
          <section className="public-ngo-profile-section">
            <p className="public-ngos-kicker">Organization overview</p><h2>About their work</h2>
            <p>{ngo.description || 'This organization has completed the Daanova profile and verification process.'}</p>
            <dl className="public-ngo-profile-facts">
              <div><dt>Focus area</dt><dd>{formatLabel(ngo.category)}</dd></div>
              <div><dt>Location</dt><dd>{ngo.city}, {ngo.state}</dd></div>
              <div><dt>Established</dt><dd>{ngo.yearEstablished || 'Not provided'}</dd></div>
              <div><dt>Verified on</dt><dd>{formatDate(ngo.verifiedAt)}</dd></div>
            </dl>
            {ngo.websiteUrl && <a className="public-ngo-website" href={ngo.websiteUrl} target="_blank" rel="noreferrer">Visit official website ↗</a>}
          </section>

          <section className="public-ngo-profile-section">
            <div className="public-ngo-profile-section__heading"><div><p className="public-ngos-kicker">Help where it is needed</p><h2>Active requirements</h2></div><Link to={`/requirements?search=${encodeURIComponent(ngo.organizationName)}`}>Explore all needs →</Link></div>
            {ngo.donationRequirements.length === 0 ? <div className="public-ngo-inline-empty"><h3>No active requirements right now</h3><p>This NGO has no public item requests awaiting support.</p></div> : (
              <div className="public-ngo-need-list">
                {ngo.donationRequirements.map((requirement) => (
                  <Link key={requirement.id} to={`/requirements/${requirement.id}`}>
                    <span>{formatLabel(requirement.category)}</span><h3>{requirement.title}</h3><p>{requirement.quantityFulfilled} of {requirement.quantityNeeded} {requirement.unit} received</p><div><i style={{ width: `${requirement.progressPercentage}%` }} /></div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="public-ngo-trust-panel">
          <p className="public-ngos-kicker">Transparent record</p><h2>{hasHistory ? 'Trust built through action' : 'Newly verified organization'}</h2>
          <p>{hasHistory ? 'These figures come from completed activity recorded on Daanova—not from a subjective star rating.' : 'This NGO has passed verification but does not yet have enough platform history for performance metrics.'}</p>
          <dl>
            <div><dt>Requirements completed</dt><dd>{metrics.completedRequirements}</dd></div>
            <div><dt>Completed donations</dt><dd>{metrics.completedDonations}</dd></div>
            <div><dt>Impact reports published</dt><dd>{metrics.publishedImpactReports}</dd></div>
            <div><dt>Requirement completion rate</dt><dd>{metrics.requirementCompletionRate === null ? 'New' : `${metrics.requirementCompletionRate}%`}</dd></div>
          </dl>
          <div className="public-ngo-trust-explainer"><strong>How Daanova verification works</strong><p>Administrators review profile information and required documents before approving public access. Continued accountability is represented by actual platform activity.</p><Link to="/ngos#verification">Read verification details →</Link></div>
        </aside>
      </div>
    </main>
  )
}

export default PublicNgoProfilePage
