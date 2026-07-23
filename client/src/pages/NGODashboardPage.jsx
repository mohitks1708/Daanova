import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { getNgoOffers } from '../api/ngo-offers'
import { getNgoProfile } from '../api/ngo-profile'
import { getNgoRequirements } from '../api/ngo-requirements'
import './NGODashboardPage.css'

function formatLabel(value) {
  return value
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/^./, (firstLetter) => firstLetter.toUpperCase())
}

function formatDate(dateValue) {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
  }).format(new Date(dateValue))
}

function Icon({ name }) {
  const paths = {
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
    box: <><path d="m21 8-9 5-9-5" /><path d="m3 8 9-5 9 5v8l-9 5-9-5Z" /><path d="M12 13v8" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" /><path d="M14 2v6h6" /><path d="M8 13h8M8 17h5" /></>,
    gift: <><path d="M20 12v10H4V12M2 7h20v5H2Z" /><path d="M12 22V7M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7Zm0 0h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7Z" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    shield: <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" /><path d="m9 12 2 2 4-4" /></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
  }

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  )
}

function StatCard({ icon, label, value, note, tone }) {
  return (
    <article className={`ngo-dashboard-stat ngo-dashboard-stat--${tone}`}>
      <span className="ngo-dashboard-stat__icon"><Icon name={icon} /></span>
      <div>
        <strong>{value}</strong>
        <span>{label}</span>
        <small>{note}</small>
      </div>
    </article>
  )
}

function NGODashboardPage({ currentUser }) {
  const [profile, setProfile] = useState(null)
  const [dashboard, setDashboard] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    let isMounted = true

    async function loadDashboard() {
      setIsLoading(true)
      setLoadError('')

      try {
        const profileResult = await getNgoProfile()
        const ngoProfile = profileResult.data.ngoProfile

        if (!isMounted) return
        setProfile(ngoProfile)

        if (ngoProfile.verificationStatus !== 'APPROVED') {
          setDashboard(null)
          return
        }

        const [
          allRequirements,
          openRequirements,
          progressRequirements,
          fulfilledRequirements,
          recentOffers,
          requestedOffers,
          receivedOffers,
          completedOffers,
        ] = await Promise.all([
          getNgoRequirements({ limit: 5 }),
          getNgoRequirements({ status: 'OPEN', limit: 1 }),
          getNgoRequirements({ status: 'IN_PROGRESS', limit: 1 }),
          getNgoRequirements({ status: 'FULFILLED', limit: 1 }),
          getNgoOffers({ limit: 5 }),
          getNgoOffers({ status: 'REQUESTED', limit: 1 }),
          getNgoOffers({ status: 'RECEIVED', limit: 1 }),
          getNgoOffers({ status: 'COMPLETED', limit: 1 }),
        ])

        if (isMounted) {
          setDashboard({
            requirements: allRequirements.data,
            openRequirements: openRequirements.data.pagination.totalItems,
            progressRequirements: progressRequirements.data.pagination.totalItems,
            fulfilledRequirements: fulfilledRequirements.data.pagination.totalItems,
            offers: recentOffers.data,
            requestedOffers: requestedOffers.data.pagination.totalItems,
            receivedOffers: receivedOffers.data.pagination.totalItems,
            completedOffers: completedOffers.data.pagination.totalItems,
          })
        }
      } catch (error) {
        if (isMounted) {
          if (error.status === 404) {
            setProfile(null)
          } else {
            setLoadError(error.status ? error.message : 'Cannot connect to the Daanova server')
          }
        }
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    loadDashboard()
    return () => { isMounted = false }
  }, [])

  if (isLoading) {
    return (
      <main className="ngo-dashboard-main">
        <div className="ngo-dashboard-loading" role="status">
          <span aria-hidden="true" />
          <p>Preparing your organization workspace…</p>
        </div>
      </main>
    )
  }

  const organizationName = profile?.organizationName || currentUser?.name || 'Your organization'
  const firstName = organizationName.split(' ')[0]
  const verificationStatus = profile?.verificationStatus || 'PROFILE_NEEDED'

  return (
    <main className="ngo-dashboard-main">
      <div className="ngo-dashboard-shell">
        <header className="ngo-dashboard-hero">
          <div className="ngo-dashboard-hero__copy">
            <p className="ngo-dashboard-eyebrow">Organization workspace</p>
            <h1>Good to see you, {firstName}.</h1>
            <p>
              {profile
                ? `Keep ${organizationName} moving—from an urgent need to visible impact.`
                : 'Build your organization profile to begin connecting with donors.'}
            </p>
          </div>
          <div className={`ngo-dashboard-verification ngo-dashboard-verification--${verificationStatus.toLowerCase()}`}>
            <span><Icon name="shield" /></span>
            <div>
              <small>Verification</small>
              <strong>{formatLabel(verificationStatus)}</strong>
            </div>
          </div>
        </header>

        {loadError && (
          <div className="ngo-dashboard-alert ngo-dashboard-alert--error" role="alert">
            <strong>We could not load the full dashboard.</strong>
            <span>{loadError}</span>
          </div>
        )}

        {!profile && (
          <section className="ngo-dashboard-onboarding" aria-labelledby="profile-needed-heading">
            <span className="ngo-dashboard-onboarding__number">01</span>
            <div>
              <p className="ngo-dashboard-eyebrow">Your first step</p>
              <h2 id="profile-needed-heading">Tell donors who you are</h2>
              <p>Create your NGO profile, add registration details, and upload supporting documents for Admin review.</p>
            </div>
            <Link to="/ngo/profile/setup">Set up profile <Icon name="arrow" /></Link>
          </section>
        )}

        {profile && verificationStatus !== 'APPROVED' && verificationStatus !== 'SUSPENDED' && (
          <section className="ngo-dashboard-onboarding" aria-labelledby="verification-heading">
            <span className="ngo-dashboard-onboarding__number">02</span>
            <div>
              <p className="ngo-dashboard-eyebrow">Verification in progress</p>
              <h2 id="verification-heading">
                {verificationStatus === 'REJECTED' ? 'Your profile needs attention' : 'Your application is under review'}
              </h2>
              <p>
                {verificationStatus === 'REJECTED'
                  ? profile.verificationRemarks || 'Review your profile and verification documents before submitting again.'
                  : 'You can review your organization details and documents while the Daanova Admin team completes its checks.'}
              </p>
            </div>
            <Link to="/ngo/profile/setup">Review profile <Icon name="arrow" /></Link>
          </section>
        )}

        {profile && verificationStatus === 'SUSPENDED' && (
          <section className="ngo-dashboard-onboarding ngo-dashboard-onboarding--suspended" aria-labelledby="suspended-heading">
            <span className="ngo-dashboard-onboarding__number">!</span>
            <div>
              <p className="ngo-dashboard-eyebrow">Workspace restricted</p>
              <h2 id="suspended-heading">Your NGO verification is suspended</h2>
              <p>{profile.verificationRemarks || 'Daanova has temporarily restricted requirement and donation management. Review your organization records and contact the Admin team.'}</p>
            </div>
            <Link to="/ngo/profile/setup">Review records <Icon name="arrow" /></Link>
          </section>
        )}

        {dashboard && (
          <>
            <section className="ngo-dashboard-stats" aria-label="Organization summary">
              <StatCard icon="file" label="Active requirements" value={dashboard.openRequirements + dashboard.progressRequirements} note={`${dashboard.fulfilledRequirements} fulfilled`} tone="forest" />
              <StatCard icon="users" label="New donor offers" value={dashboard.requestedOffers} note="Waiting for your review" tone="amber" />
              <StatCard icon="box" label="Items received" value={dashboard.receivedOffers} note="Ready for impact reporting" tone="blue" />
              <StatCard icon="check" label="Impact completed" value={dashboard.completedOffers} note="Donors kept informed" tone="sage" />
            </section>

            <div className="ngo-dashboard-layout">
              <div className="ngo-dashboard-primary">
                <section className="ngo-dashboard-panel" aria-labelledby="requirements-overview-heading">
                  <div className="ngo-dashboard-panel__heading">
                    <div>
                      <p className="ngo-dashboard-eyebrow">Needs at a glance</p>
                      <h2 id="requirements-overview-heading">Requirement progress</h2>
                    </div>
                    <Link to="/ngo/requirements">Manage all <Icon name="arrow" /></Link>
                  </div>

                  {dashboard.requirements.requirements.length === 0 ? (
                    <div className="ngo-dashboard-empty">
                      <span><Icon name="file" /></span>
                      <h3>Ready to share your first need?</h3>
                      <p>Post a clear requirement so donors know exactly how they can help.</p>
                      <Link to="/ngo/requirements">Create a requirement</Link>
                    </div>
                  ) : (
                    <div className="ngo-dashboard-requirements">
                      {dashboard.requirements.requirements.map((requirement) => {
                        const progress = Math.min(100, Math.round((requirement.quantityFulfilled / requirement.quantityNeeded) * 100))
                        return (
                          <article key={requirement.id}>
                            <div className="ngo-dashboard-requirement__topline">
                              <span>{formatLabel(requirement.category)}</span>
                              <span className={`ngo-dashboard-status ngo-dashboard-status--${requirement.status.toLowerCase()}`}>{formatLabel(requirement.status)}</span>
                            </div>
                            <div className="ngo-dashboard-requirement__title">
                              <h3>{requirement.title}</h3>
                              <strong>{progress}%</strong>
                            </div>
                            <div className="ngo-dashboard-progress" role="progressbar" aria-label={`${requirement.title} fulfilment`} aria-valuenow={progress} aria-valuemin="0" aria-valuemax="100">
                              <span style={{ width: `${progress}%` }} />
                            </div>
                            <p>{requirement.quantityFulfilled} of {requirement.quantityNeeded} {requirement.unit} received</p>
                          </article>
                        )
                      })}
                    </div>
                  )}
                </section>

                <section className="ngo-dashboard-panel" aria-labelledby="recent-offers-heading">
                  <div className="ngo-dashboard-panel__heading">
                    <div>
                      <p className="ngo-dashboard-eyebrow">Donor activity</p>
                      <h2 id="recent-offers-heading">Recent offers</h2>
                    </div>
                    <Link to="/ngo/offers">View all <Icon name="arrow" /></Link>
                  </div>

                  {dashboard.offers.offers.length === 0 ? (
                    <div className="ngo-dashboard-empty ngo-dashboard-empty--compact">
                      <span><Icon name="gift" /></span>
                      <h3>No offers yet</h3>
                      <p>New donor offers will appear here as soon as they arrive.</p>
                    </div>
                  ) : (
                    <div className="ngo-dashboard-offers">
                      {dashboard.offers.offers.map((offer) => (
                        <article key={offer.id}>
                          <div className="ngo-dashboard-donor-avatar" aria-hidden="true">{offer.donor.name.charAt(0).toUpperCase()}</div>
                          <div className="ngo-dashboard-offer__details">
                            <h3>{offer.donor.name}</h3>
                            <p>{offer.quantityOffered} {offer.requirement.unit} for {offer.requirement.title}</p>
                          </div>
                          <div className="ngo-dashboard-offer__meta">
                            <span className={`ngo-dashboard-status ngo-dashboard-status--${offer.status.toLowerCase()}`}>{formatLabel(offer.status)}</span>
                            <time dateTime={offer.createdAt}>{formatDate(offer.createdAt)}</time>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              <aside className="ngo-dashboard-aside" aria-label="Organization actions">
                <section className="ngo-dashboard-action-card">
                  <span className="ngo-dashboard-action-card__icon"><Icon name="plus" /></span>
                  <p className="ngo-dashboard-eyebrow">Start something useful</p>
                  <h2>What does your community need today?</h2>
                  <p>Publish a specific, measurable requirement donors can confidently support.</p>
                  <Link to="/ngo/requirements">Post a requirement <Icon name="arrow" /></Link>
                </section>

                <section className="ngo-dashboard-next" aria-labelledby="next-actions-heading">
                  <div className="ngo-dashboard-panel__heading">
                    <h2 id="next-actions-heading">Needs your attention</h2>
                  </div>
                  <Link to="/ngo/offers">
                    <span className="ngo-dashboard-next__icon ngo-dashboard-next__icon--amber"><Icon name="users" /></span>
                    <span><strong>{dashboard.requestedOffers} offer{dashboard.requestedOffers === 1 ? '' : 's'} to review</strong><small>Respond while donor interest is fresh</small></span>
                    <Icon name="arrow" />
                  </Link>
                  <Link to="/ngo/offers">
                    <span className="ngo-dashboard-next__icon ngo-dashboard-next__icon--blue"><Icon name="box" /></span>
                    <span><strong>{dashboard.receivedOffers} impact report{dashboard.receivedOffers === 1 ? '' : 's'} due</strong><small>Show donors where items were used</small></span>
                    <Icon name="arrow" />
                  </Link>
                  <Link to="/notifications">
                    <span className="ngo-dashboard-next__icon ngo-dashboard-next__icon--green"><Icon name="bell" /></span>
                    <span><strong>Open notifications</strong><small>Stay current with platform updates</small></span>
                    <Icon name="arrow" />
                  </Link>
                </section>

                <section className="ngo-dashboard-trust">
                  <span><Icon name="shield" /></span>
                  <div>
                    <h2>Trust is built in the follow-through.</h2>
                    <p>Confirm deliveries promptly and publish a clear impact report after every completed donation.</p>
                  </div>
                </section>
              </aside>
            </div>
          </>
        )}
      </div>
    </main>
  )
}

export default NGODashboardPage
