import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { getDonorOffers } from '../api/donor-offers'
import { getNotifications } from '../api/notifications'
import './DonorDashboardPage.css'

const ACTIVE_STATUSES = ['REQUESTED', 'ACCEPTED', 'IN_PROGRESS', 'RECEIVED']
const JOURNEY_STEPS = ['REQUESTED', 'ACCEPTED', 'IN_PROGRESS', 'RECEIVED', 'COMPLETED']

function Icon({ name }) {
  const paths = {
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
    box: <><path d="m21 8-9 5-9-5" /><path d="m3 8 9-5 9 5v8l-9 5-9-5Z" /><path d="M12 13v8" /></>,
    check: <><path d="M20 6 9 17l-5-5" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.7-7.5a5.5 5.5 0 0 0 1.1-8.9Z" />,
    spark: <><path d="m12 3 1.4 4.1L17.5 8.5l-4.1 1.4L12 14l-1.4-4.1-4.1-1.4 4.1-1.4Z" /><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8Z" /></>,
  }

  return (
    <svg aria-hidden="true" className="donor-dashboard-icon" viewBox="0 0 24 24">
      {paths[name]}
    </svg>
  )
}

function formatLabel(value) {
  return value
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/^./, (firstLetter) => firstLetter.toUpperCase())
}

function formatDate(dateValue, includeTime = false) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    ...(includeTime ? { timeStyle: 'short' } : {}),
  }).format(new Date(dateValue))
}

function getFirstName(name) {
  return name?.trim().split(/\s+/)[0] || 'Donor'
}

function DonorDashboardPage({ currentUser }) {
  const [recentOffers, setRecentOffers] = useState([])
  const [statusCounts, setStatusCounts] = useState({})
  const [totalOffers, setTotalOffers] = useState(0)
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    let isMounted = true

    async function loadDashboard() {
      setIsLoading(true)
      setLoadError('')

      try {
        const [recentResult, notificationResult, ...statusResults] = await Promise.all([
          getDonorOffers({ limit: 5 }),
          getNotifications({ limit: 5 }),
          ...[...ACTIVE_STATUSES, 'COMPLETED'].map((status) =>
            getDonorOffers({ status, limit: 1 }),
          ),
        ])

        if (!isMounted) return

        const nextCounts = {}
        ;[...ACTIVE_STATUSES, 'COMPLETED'].forEach((status, index) => {
          nextCounts[status] = statusResults[index].data.pagination.totalItems
        })

        setRecentOffers(recentResult.data.offers)
        setTotalOffers(recentResult.data.pagination.totalItems)
        setStatusCounts(nextCounts)
        setNotifications(notificationResult.data.notifications)
        setUnreadCount(notificationResult.data.unreadCount)
      } catch (error) {
        if (isMounted) {
          setLoadError(
            error.status ? error.message : 'Cannot connect to the Daanova server',
          )
        }
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    loadDashboard()

    return () => {
      isMounted = false
    }
  }, [])

  const activeCount = useMemo(
    () => ACTIVE_STATUSES.reduce((total, status) => total + (statusCounts[status] || 0), 0),
    [statusCounts],
  )

  const impactNotifications = notifications.filter(
    (notification) => notification.type === 'IMPACT_REPORT_PUBLISHED',
  )
  const highlightedOffer = recentOffers.find((offer) =>
    ACTIVE_STATUSES.includes(offer.status),
  ) || recentOffers[0]

  if (isLoading) {
    return (
      <main className="donor-dashboard-main">
        <div className="donor-dashboard-loading" role="status">
          <span />
          <p>Preparing your giving dashboard…</p>
        </div>
      </main>
    )
  }

  return (
    <main className="donor-dashboard-main">
      <section className="donor-dashboard-shell" aria-labelledby="donor-dashboard-heading">
        <header className="donor-dashboard-hero">
          <div className="donor-dashboard-hero-copy">
            <p className="donor-dashboard-kicker">Your giving space</p>
            <h1 id="donor-dashboard-heading">
              Welcome back, <span>{getFirstName(currentUser?.name)}.</span>
            </h1>
            <p>
              Every useful item can move from your home to a place where it matters.
              Here is what your giving journey looks like today.
            </p>
            <div className="donor-dashboard-hero-actions">
              <Link className="donor-dashboard-primary-link" to="/requirements">
                Find a cause <Icon name="arrow" />
              </Link>
              <Link className="donor-dashboard-text-link" to="/donor/offers">
                View donation history
              </Link>
            </div>
          </div>
          <div className="donor-dashboard-hero-mark" aria-hidden="true">
            <div><Icon name="heart" /></div>
            <p><strong>{statusCounts.COMPLETED || 0}</strong> completed contributions</p>
          </div>
        </header>

        {loadError && (
          <div className="donor-dashboard-error" role="alert">
            <strong>We could not load your dashboard.</strong>
            <span>{loadError}</span>
          </div>
        )}

        {!loadError && (
          <>
            <section className="donor-dashboard-metrics" aria-label="Donation summary">
              <article>
                <span className="donor-dashboard-metric-icon"><Icon name="box" /></span>
                <div><strong>{totalOffers}</strong><span>Offers made</span></div>
                <small>Your full giving history</small>
              </article>
              <article>
                <span className="donor-dashboard-metric-icon donor-dashboard-metric-icon--gold"><Icon name="clock" /></span>
                <div><strong>{activeCount}</strong><span>In motion</span></div>
                <small>Awaiting or being delivered</small>
              </article>
              <article>
                <span className="donor-dashboard-metric-icon donor-dashboard-metric-icon--sage"><Icon name="check" /></span>
                <div><strong>{statusCounts.COMPLETED || 0}</strong><span>Completed</span></div>
                <small>Donations marked complete</small>
              </article>
              <article>
                <span className="donor-dashboard-metric-icon donor-dashboard-metric-icon--clay"><Icon name="spark" /></span>
                <div><strong>{impactNotifications.length}</strong><span>Recent impact updates</span></div>
                <small>Shared in your latest updates</small>
              </article>
            </section>

            <div className="donor-dashboard-grid">
              <section className="donor-dashboard-activity" aria-labelledby="recent-donations-heading">
                <div className="donor-dashboard-section-heading">
                  <div>
                    <p>Donation activity</p>
                    <h2 id="recent-donations-heading">Your recent contributions</h2>
                  </div>
                  <Link to="/donor/offers">View all <span aria-hidden="true">→</span></Link>
                </div>

                {recentOffers.length === 0 ? (
                  <div className="donor-dashboard-empty">
                    <span><Icon name="heart" /></span>
                    <h3>Your first contribution starts here</h3>
                    <p>Explore verified NGO needs and offer an item you can share.</p>
                    <Link to="/requirements">Browse current needs</Link>
                  </div>
                ) : (
                  <div className="donor-dashboard-offer-list">
                    {recentOffers.slice(0, 4).map((offer) => (
                      <article key={offer.id}>
                        <div className="donor-dashboard-offer-symbol" aria-hidden="true">
                          {offer.requirement.title.charAt(0).toUpperCase()}
                        </div>
                        <div className="donor-dashboard-offer-copy">
                          <p>{offer.requirement.ngo.organizationName}</p>
                          <h3><Link to={`/donor/offers/${offer.id}`}>{offer.requirement.title}</Link></h3>
                          <span>{offer.quantityOffered} {offer.requirement.unit} · {formatDate(offer.createdAt)}</span>
                        </div>
                        <span className={`donor-dashboard-status donor-dashboard-status--${offer.status.toLowerCase()}`}>
                          {formatLabel(offer.status)}
                        </span>
                      </article>
                    ))}
                  </div>
                )}
              </section>

              <aside className="donor-dashboard-side-column">
                <section className="donor-dashboard-next-step" aria-labelledby="donation-journey-heading">
                  <p className="donor-dashboard-small-label">Latest journey</p>
                  <h2 id="donation-journey-heading">
                    {highlightedOffer ? highlightedOffer.requirement.title : 'Ready when you are'}
                  </h2>
                  {highlightedOffer ? (
                    <>
                      <p className="donor-dashboard-journey-ngo">
                        With {highlightedOffer.requirement.ngo.organizationName}
                      </p>
                      <ol className="donor-dashboard-timeline">
                        {JOURNEY_STEPS.map((step, index) => {
                          const currentIndex = JOURNEY_STEPS.indexOf(highlightedOffer.status)
                          const isInterrupted = ['REJECTED', 'CANCELLED'].includes(highlightedOffer.status)
                          const isReached = !isInterrupted && index <= currentIndex

                          return (
                            <li className={isReached ? 'is-reached' : ''} key={step}>
                              <span>{isReached ? <Icon name="check" /> : index + 1}</span>
                              <div>
                                <strong>{formatLabel(step)}</strong>
                                {step === highlightedOffer.status && <small>Current stage</small>}
                              </div>
                            </li>
                          )
                        })}
                      </ol>
                      {['REJECTED', 'CANCELLED'].includes(highlightedOffer.status) && (
                        <p className="donor-dashboard-interrupted">
                          This offer was {highlightedOffer.status.toLowerCase()}.
                        </p>
                      )}
                      <Link to={`/donor/offers/${highlightedOffer.id}`}>See full details <span aria-hidden="true">→</span></Link>
                    </>
                  ) : (
                    <>
                      <p>There are verified causes waiting for the things you no longer need.</p>
                      <Link to="/requirements">Explore requirements <span aria-hidden="true">→</span></Link>
                    </>
                  )}
                </section>

                <section className="donor-dashboard-updates" aria-labelledby="donor-updates-heading">
                  <div className="donor-dashboard-section-heading donor-dashboard-section-heading--compact">
                    <div>
                      <p>From your NGOs</p>
                      <h2 id="donor-updates-heading">Latest updates</h2>
                    </div>
                    {unreadCount > 0 && <span>{unreadCount} new</span>}
                  </div>
                  {notifications.length === 0 ? (
                    <p className="donor-dashboard-no-updates">Updates about your donations will appear here.</p>
                  ) : (
                    <div className="donor-dashboard-update-list">
                      {notifications.slice(0, 3).map((notification) => (
                        <article key={notification.id}>
                          <span className={notification.isRead ? '' : 'is-unread'}><Icon name="bell" /></span>
                          <div>
                            <h3>{notification.title}</h3>
                            <p>{notification.message}</p>
                            <time dateTime={notification.createdAt}>{formatDate(notification.createdAt, true)}</time>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                  <Link className="donor-dashboard-all-updates" to="/notifications">
                    Open notification centre <span aria-hidden="true">→</span>
                  </Link>
                </section>
              </aside>
            </div>

            <section className="donor-dashboard-callout" aria-labelledby="donor-callout-heading">
              <div className="donor-dashboard-callout-mark"><Icon name="spark" /></div>
              <div>
                <p className="donor-dashboard-small-label">Make room. Make a difference.</p>
                <h2 id="donor-callout-heading">Someone may need what you already have.</h2>
                <p>Browse current requests for clothes, books, medicines, food, and learning material.</p>
              </div>
              <Link to="/requirements">See what is needed <Icon name="arrow" /></Link>
            </section>
          </>
        )}
      </section>
    </main>
  )
}

export default DonorDashboardPage
