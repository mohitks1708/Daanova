import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { getPublicNgos } from '../api/public-ngos'
import './PublicNgos.css'

const ngoCategories = [
  ['', 'All causes'],
  ['EDUCATION', 'Education'],
  ['HEALTHCARE', 'Healthcare'],
  ['ANIMAL_WELFARE', 'Animal welfare'],
  ['DISASTER_RELIEF', 'Disaster relief'],
  ['COMMUNITY_DEVELOPMENT', 'Community'],
  ['ENVIRONMENT', 'Environment'],
  ['OTHER', 'Other'],
]

function formatLabel(value) {
  return value.toLowerCase().replaceAll('_', ' ').replace(/^./, (letter) => letter.toUpperCase())
}

function NgoMark({ name }) {
  return <span className="public-ngo-mark" aria-hidden="true">{name?.trim().charAt(0).toUpperCase() || 'N'}</span>
}

function NGOsPage() {
  const [ngos, setNgos] = useState([])
  const [filters, setFilters] = useState({ category: '', search: '', city: '', state: '' })
  const [form, setForm] = useState(filters)
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    let isMounted = true
    async function loadNgos() {
      setIsLoading(true)
      setErrorMessage('')
      try {
        const result = await getPublicNgos({ ...filters, page })
        if (isMounted) {
          setNgos(result.data.ngos)
          setPagination(result.data.pagination)
        }
      } catch (error) {
        if (isMounted) setErrorMessage(error.status ? error.message : 'Cannot connect to the Daanova server')
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }
    loadNgos()
    return () => { isMounted = false }
  }, [filters, page])

  function submitFilters(event) {
    event.preventDefault()
    setPage(1)
    setFilters(form)
  }

  function selectCategory(category) {
    setPage(1)
    setForm((current) => ({ ...current, category }))
    setFilters((current) => ({ ...current, category }))
  }

  function clearFilters() {
    const empty = { category: '', search: '', city: '', state: '' }
    setPage(1)
    setForm(empty)
    setFilters(empty)
  }

  return (
    <main className="public-ngos-main">
      <section className="public-ngos-hero">
        <p className="public-ngos-kicker">Organizations you can know and trust</p>
        <h1>Meet the people turning generosity into <em>lasting work.</em></h1>
        <p>Every organization shown here has been reviewed by Daanova before it can publish a need.</p>
      </section>

      <section className="public-ngos-shell">
        <form className="public-ngo-search" onSubmit={submitFilters}>
          <label className="public-ngo-search__main">
            <span>Search verified NGOs</span>
            <input name="search" type="search" value={form.search} onChange={(event) => setForm((current) => ({ ...current, search: event.target.value }))} placeholder="Organization, cause, city, or state" />
          </label>
          <label><span>City</span><input name="city" value={form.city} onChange={(event) => setForm((current) => ({ ...current, city: event.target.value }))} placeholder="Any city" /></label>
          <label><span>State</span><input name="state" value={form.state} onChange={(event) => setForm((current) => ({ ...current, state: event.target.value }))} placeholder="Any state" /></label>
          <button type="submit">Search NGOs</button>
        </form>

        <nav className="public-ngo-categories" aria-label="NGO categories">
          {ngoCategories.map(([value, label]) => (
            <button key={value || 'all'} type="button" aria-pressed={filters.category === value} onClick={() => selectCategory(value)}>{label}</button>
          ))}
        </nav>

        <div className="public-ngo-results-heading">
          <div><p className="public-ngos-kicker">Verified directory</p><h2>{filters.category ? `${formatLabel(filters.category)} organizations` : 'NGOs doing accountable work'}</h2></div>
          {pagination && <span>{pagination.totalItems} verified {pagination.totalItems === 1 ? 'organization' : 'organizations'}</span>}
        </div>

        {isLoading && <div className="public-ngo-state" role="status"><span className="public-ngo-loader" /><h2>Loading verified organizations</h2><p>Checking the latest approved profiles.</p></div>}
        {errorMessage && <div className="public-ngo-state public-ngo-state--error" role="alert"><h2>We couldn&apos;t load the NGO directory</h2><p>{errorMessage}</p><button type="button" onClick={() => setFilters({ ...filters })}>Try again</button></div>}
        {!isLoading && !errorMessage && ngos.length === 0 && <div className="public-ngo-state"><h2>No matching NGOs found</h2><p>Try a different cause or broaden the location.</p><button type="button" onClick={clearFilters}>View every verified NGO</button></div>}

        {!isLoading && !errorMessage && ngos.length > 0 && (
          <div className="public-ngo-grid">
            {ngos.map((ngo) => (
              <article className="public-ngo-card" key={ngo.id}>
                <div className="public-ngo-card__top">
                  {ngo.logoUrl ? <img src={ngo.logoUrl} alt={`${ngo.organizationName} logo`} /> : <NgoMark name={ngo.organizationName} />}
                  <span className="public-ngo-verified">✓ Daanova verified</span>
                </div>
                <div className="public-ngo-card__copy">
                  <p>{formatLabel(ngo.category)}</p>
                  <h3>{ngo.organizationName}</h3>
                  <span>{ngo.city}, {ngo.state}</span>
                  <p>{ngo.description || 'A verified organization working to support its community.'}</p>
                </div>
                <div className="public-ngo-card__footer">
                  <span><strong>{ngo.activeRequirementsCount}</strong> active {ngo.activeRequirementsCount === 1 ? 'need' : 'needs'}</span>
                  <Link to={`/ngos/${ngo.id}`}>View profile <span aria-hidden="true">→</span></Link>
                </div>
              </article>
            ))}
          </div>
        )}

        {pagination?.totalPages > 1 && <nav className="public-ngo-pagination" aria-label="NGO directory pages"><button type="button" disabled={page === 1} onClick={() => setPage((current) => current - 1)}>Previous</button><span>Page <strong>{page}</strong> of {pagination.totalPages}</span><button type="button" disabled={page === pagination.totalPages} onClick={() => setPage((current) => current + 1)}>Next</button></nav>}
      </section>

      <section className="public-verification-note" id="verification">
        <div><p className="public-ngos-kicker">What verified means</p><h2>Reviewed before being recommended.</h2></div>
        <div className="public-verification-steps">
          <article><span>01</span><h3>Identity and registration</h3><p>Administrators review the organization profile and submitted registration evidence.</p></article>
          <article><span>02</span><h3>Document review</h3><p>Required documents are individually approved or rejected before the NGO receives public visibility.</p></article>
          <article><span>03</span><h3>Ongoing accountability</h3><p>Requirements, donation completion, and published impact reports build the organization&apos;s visible record.</p></article>
        </div>
        <p className="public-verification-disclaimer">Verification confirms that Daanova reviewed the submitted information. It is not a financial guarantee. Never send money or items outside the agreed Daanova donation process.</p>
      </section>
    </main>
  )
}

export default NGOsPage
