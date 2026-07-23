import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { getPublicPlatformStats } from '../api/public-ngos'
import './HomePage.css'

const categories = [
  { icon: '01', name: 'Clothes', detail: 'Warmth and dignity' },
  { icon: '02', name: 'Books', detail: 'Tools for learning' },
  { icon: '03', name: 'Food', detail: 'Essential nourishment' },
  { icon: '04', name: 'Medicines', detail: 'Care when it matters' },
]

const steps = [
  {
    number: '01',
    title: 'Discover a real need',
    description: 'Browse item requirements posted by verified NGOs across different causes and locations.',
  },
  {
    number: '02',
    title: 'Offer what you can',
    description: 'Choose the quantity you can contribute and send a clear donation offer to the NGO.',
  },
  {
    number: '03',
    title: 'See where it helped',
    description: 'Follow the donation status and receive an impact report showing how your items were used.',
  },
]

function HomePage() {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    let isMounted = true
    getPublicPlatformStats()
      .then((result) => { if (isMounted) setStats(result.data.stats) })
      .catch(() => {})
    return () => { isMounted = false }
  }, [])

  return (
    <main className="home-page">
      <section className="home-hero">
        <div className="home-hero__copy">
          <p className="home-eyebrow">TRUSTED GIVING, VISIBLE IMPACT</p>
          <h1>Give what matters.<br /><em>Know where it goes.</em></h1>
          <p className="home-hero__intro">
            Daanova connects thoughtful donors with verified NGOs and the
            exact items their communities need today.
          </p>
          <div className="home-hero__actions">
            <Link className="home-button home-button--primary" to="/requirements">
              Explore current needs <span aria-hidden="true">→</span>
            </Link>
            <Link className="home-button home-button--secondary" to="/ngos">
              Meet verified NGOs
            </Link>
          </div>
          <div className="home-hero__trust" aria-label="Daanova trust features">
            <span>Verified organizations</span>
            <span>Trackable donations</span>
            <span>Impact confirmation</span>
          </div>
        </div>

        <div className="home-hero__visual" aria-label="Donation journey illustration">
          <div className="home-visual-card home-visual-card--main">
            <p className="home-visual-label">A SIMPLE ACT, FOLLOWED THROUGH</p>
            <div className="home-package" aria-hidden="true">
              <span>DAANOVA</span>
              <div className="home-package__heart">♡</div>
            </div>
            <div className="home-visual-progress">
              <div><span>1</span><p>Offered</p></div>
              <div><span>2</span><p>Accepted</p></div>
              <div><span>3</span><p>Delivered</p></div>
            </div>
          </div>
          <div className="home-visual-card home-visual-card--proof">
            <span className="home-proof-icon" aria-hidden="true">✓</span>
            <div><strong>Impact confirmed</strong><p>The donor receives proof of use.</p></div>
          </div>
        </div>
      </section>

      <section className="home-stats" aria-label="Daanova platform activity">
        <div><strong>{stats?.verifiedNgos ?? '—'}</strong><span>verified NGOs</span></div>
        <div><strong>{stats?.activeRequirements ?? '—'}</strong><span>active needs</span></div>
        <div><strong>{stats?.completedDonations ?? '—'}</strong><span>donations completed</span></div>
        <div><strong>{stats?.publishedImpactReports ?? '—'}</strong><span>impact reports</span></div>
      </section>

      <section className="home-purpose" id="how-it-works">
        <div>
          <p className="home-eyebrow">GIVING, WITH CLARITY</p>
          <h2>Help should feel human—not uncertain.</h2>
        </div>
        <p>
          Donors deserve confidence, and NGOs deserve to be discovered.
          Daanova brings verified organizations, specific requirements,
          donation tracking, and honest impact updates into one trusted place.
        </p>
      </section>

      <section className="home-categories" aria-labelledby="categories-title">
        <div className="home-section-heading">
          <div>
            <p className="home-eyebrow">CHOOSE HOW TO HELP</p>
            <h2 id="categories-title">Every useful item has a destination.</h2>
          </div>
          <Link to="/requirements">View all needs <span aria-hidden="true">→</span></Link>
        </div>
        <div className="home-category-grid">
          {categories.map((category) => (
            <Link key={category.name} to="/requirements" className="home-category-card">
              <span className="home-category-number">{category.icon}</span>
              <div><h3>{category.name}</h3><p>{category.detail}</p></div>
              <span className="home-category-arrow" aria-hidden="true">↗</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="home-process" aria-labelledby="process-title">
        <div className="home-process__heading">
          <p className="home-eyebrow">FROM INTENTION TO IMPACT</p>
          <h2 id="process-title">A donation journey you can follow.</h2>
          <p>No guesswork. Each contribution moves through clear, visible steps.</p>
        </div>
        <div className="home-process__steps">
          {steps.map((step) => (
            <article key={step.number}>
              <span>{step.number}</span>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="home-cta">
        <div>
          <p className="home-eyebrow">YOUR NEXT GOOD DEED CAN START HERE</p>
          <h2>Something you can give is something someone needs.</h2>
        </div>
        <div className="home-cta__actions">
          <Link className="home-button home-button--gold" to="/requirements">Find a need</Link>
          <Link className="home-text-link" to="/register">Join Daanova <span aria-hidden="true">→</span></Link>
        </div>
      </section>
    </main>
  )
}

export default HomePage
