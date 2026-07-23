import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { getPublicRequirements } from '../api/public-requirements'
import './PublicRequirements.css'

const categories = [
  { value: '', label: 'All needs', icon: 'heart' },
  { value: 'CLOTHES', label: 'Clothes', icon: 'clothes' },
  { value: 'BOOKS', label: 'Books', icon: 'book' },
  { value: 'FOOD', label: 'Food', icon: 'food' },
  { value: 'MEDICINES', label: 'Medicines', icon: 'medicine' },
  { value: 'STATIONERY', label: 'Stationery', icon: 'pencil' },
  { value: 'EDUCATIONAL_MATERIAL', label: 'Education', icon: 'education' },
  { value: 'OTHER', label: 'Other', icon: 'box' },
]

const urgencyLevels = ['LOW', 'MEDIUM', 'HIGH', 'EMERGENCY']

function NeedIcon({ name }) {
  const paths = {
    heart: <><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" /></>,
    clothes: <><path d="m8.2 4-5 2.5L5 11l2-1v10h10V10l2 1 1.8-4.5-5-2.5A4 4 0 0 1 12 7a4 4 0 0 1-3.8-3Z" /></>,
    book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21.5v-16Z" /><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H13v16h4.5a2.5 2.5 0 0 1 2.5 2.5v-16Z" /></>,
    food: <><path d="M6 10h12l-1 10H7L6 10Z" /><path d="M8 10V7a4 4 0 0 1 8 0v3M9 14h6" /></>,
    medicine: <><path d="m8.5 15.5 7-7a3.5 3.5 0 0 1 5 5l-7 7a3.5 3.5 0 0 1-5-5Z" /><path d="m11 13 5 5" /></>,
    pencil: <><path d="m4 20 4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20Z" /><path d="m14 7 3 3M5.5 16l3 3" /></>,
    education: <><path d="m3 9 9-5 9 5-9 5-9-5Z" /><path d="M7 12v4c2.5 2 7.5 2 10 0v-4M21 9v6" /></>,
    box: <><path d="m4 7 8-4 8 4-8 4-8-4Z" /><path d="M4 7v10l8 4 8-4V7M12 11v10" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    location: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
  }

  return (
    <svg className="need-icon" viewBox="0 0 24 24" aria-hidden="true">
      {paths[name] || paths.box}
    </svg>
  )
}

function formatLabel(value) {
  return value.toLowerCase().replaceAll('_', ' ').replace(/^./, (letter) => letter.toUpperCase())
}

function formatDate(dateValue) {
  if (!dateValue) return 'Open until fulfilled'
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(dateValue))
}

function RequirementsPage() {
  const [searchParams] = useSearchParams()
  const initialSearch = searchParams.get('search') || ''
  const [requirements, setRequirements] = useState([])
  const [filters, setFilters] = useState({ category: '', urgency: '', city: '', state: '', search: initialSearch })
  const [filterForm, setFilterForm] = useState(filters)
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    let isMounted = true
    async function loadRequirements() {
      setIsLoading(true)
      setLoadError('')
      try {
        const result = await getPublicRequirements({ ...filters, page })
        if (isMounted) {
          setRequirements(result.data.requirements)
          setPagination(result.data.pagination)
        }
      } catch (error) {
        if (isMounted) setLoadError(error.status ? error.message : 'Cannot connect to the Daanova server')
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }
    loadRequirements()
    return () => { isMounted = false }
  }, [filters, page])

  function selectCategory(category) {
    setPage(1)
    setFilterForm((current) => ({ ...current, category }))
    setFilters((current) => ({ ...current, category }))
  }

  function handleFilterChange(event) {
    const { name, value } = event.target
    setFilterForm((current) => ({ ...current, [name]: value }))
  }

  function handleFilterSubmit(event) {
    event.preventDefault()
    setPage(1)
    setFilters(filterForm)
  }

  function clearFilters() {
    const empty = { category: '', urgency: '', city: '', state: '', search: '' }
    setPage(1)
    setFilterForm(empty)
    setFilters(empty)
  }

  const activeFilterCount = Object.values(filters).filter(Boolean).length

  return (
    <main className="public-requirements-main">
      <section className="needs-hero" aria-labelledby="requirements-heading">
        <div className="needs-hero__copy">
          <p className="needs-kicker">Explore verified needs</p>
          <h1 id="requirements-heading">A useful item can become someone&apos;s <em>next chapter.</em></h1>
          <p>Discover specific, time-bound needs shared by verified NGOs—and give exactly what communities need now.</p>
        </div>
        <div className="needs-hero__stat" aria-label="Active needs on Daanova">
          <span>{pagination?.totalItems ?? '—'}</span>
          <p>active {pagination?.totalItems === 1 ? 'need' : 'needs'} ready for support</p>
        </div>
      </section>

      <section className="public-requirements-shell">
        <div className="needs-category-heading">
          <div>
            <p className="needs-kicker">Choose where to help</p>
            <h2>Browse by category</h2>
          </div>
          <p>Every listing comes from an NGO reviewed by Daanova.</p>
        </div>

        <nav className="requirement-categories" aria-label="Requirement categories">
          {categories.map((category) => (
            <button
              className={filters.category === category.value ? 'category-button category-button--active' : 'category-button'}
              type="button"
              key={category.value || 'all'}
              onClick={() => selectCategory(category.value)}
              aria-pressed={filters.category === category.value}
            >
              <span className="category-button__icon"><NeedIcon name={category.icon} /></span>
              <span>{category.label}</span>
            </button>
          ))}
        </nav>

        <form className="public-requirement-filters" onSubmit={handleFilterSubmit}>
          <div className="public-filter-intro">
            <div>
              <p className="needs-kicker">Narrow your search</p>
              <h2>Find the right need</h2>
            </div>
            {activeFilterCount > 0 && (
              <button className="public-clear-link" type="button" onClick={clearFilters}>
                Clear {activeFilterCount} {activeFilterCount === 1 ? 'filter' : 'filters'}
              </button>
            )}
          </div>
          <div className="public-filter-field public-filter-field--search">
            <label htmlFor="public-search">Search</label>
            <div className="public-input-with-icon">
              <NeedIcon name="search" />
              <input id="public-search" name="search" type="search" value={filterForm.search} onChange={handleFilterChange} placeholder="Try ‘school books’ or an NGO name" />
            </div>
          </div>
          <div className="public-filter-field">
            <label htmlFor="public-urgency">Urgency</label>
            <select id="public-urgency" name="urgency" value={filterForm.urgency} onChange={handleFilterChange}>
              <option value="">Any urgency</option>
              {urgencyLevels.map((urgency) => <option value={urgency} key={urgency}>{formatLabel(urgency)}</option>)}
            </select>
          </div>
          <div className="public-filter-field">
            <label htmlFor="public-city">City</label>
            <input id="public-city" name="city" value={filterForm.city} onChange={handleFilterChange} placeholder="Any city" />
          </div>
          <div className="public-filter-field">
            <label htmlFor="public-state">State</label>
            <input id="public-state" name="state" value={filterForm.state} onChange={handleFilterChange} placeholder="Any state" />
          </div>
          <button className="public-filter-submit" type="submit">Show matching needs</button>
        </form>

        <div className="needs-results-heading">
          <div>
            <p className="needs-kicker">Open opportunities</p>
            <h2>{filters.category ? `${formatLabel(filters.category)} needs` : 'Needs awaiting support'}</h2>
          </div>
          {pagination && <span>{pagination.totalItems} result{pagination.totalItems === 1 ? '' : 's'}</span>}
        </div>

        {isLoading && (
          <div className="public-state public-state--loading" role="status">
            <span className="public-loader" aria-hidden="true" />
            <h2>Gathering verified needs</h2>
            <p>We&apos;re checking the latest requests from NGOs.</p>
          </div>
        )}
        {loadError && (
          <div className="public-state public-state--error" role="alert">
            <h2>We couldn&apos;t load the needs</h2>
            <p>{loadError}</p>
            <button type="button" onClick={() => setFilters({ ...filters })}>Try again</button>
          </div>
        )}
        {!isLoading && !loadError && requirements.length === 0 && (
          <div className="public-state public-state--empty">
            <span className="public-state__icon"><NeedIcon name="search" /></span>
            <h2>No matching needs right now</h2>
            <p>Broaden your location or category to discover other ways to help.</p>
            <button type="button" onClick={clearFilters}>View all needs</button>
          </div>
        )}

        {!isLoading && !loadError && requirements.length > 0 && (
          <div className="public-requirement-grid">
            {requirements.map((requirement) => {
              const category = categories.find((item) => item.value === requirement.category)
              const remaining = Math.max(0, requirement.quantityNeeded - requirement.quantityFulfilled)
              return (
                <article className="public-requirement-card" key={requirement.id}>
                  <div className="public-card-heading">
                    <span className="public-category-badge"><NeedIcon name={category?.icon || 'box'} />{formatLabel(requirement.category)}</span>
                    <span className={`public-urgency public-urgency--${requirement.urgency.toLowerCase()}`}>{formatLabel(requirement.urgency)}</span>
                  </div>
                  <div className="public-card-copy">
                    <h3>{requirement.title}</h3>
                    <p className="public-ngo-name"><span aria-hidden="true">✓</span> {requirement.ngo.organizationName}</p>
                    <p className="public-description">{requirement.description}</p>
                  </div>
                  <div className="public-card-meta">
                    <span><NeedIcon name="location" />{requirement.city}, {requirement.state}</span>
                    <span><NeedIcon name="calendar" />{formatDate(requirement.deadline)}</span>
                  </div>
                  <div className="public-progress">
                    <div><span>Still needed</span><strong>{remaining} {requirement.unit}</strong></div>
                    <div className="public-progress__track" role="progressbar" aria-label={`${requirement.progressPercentage}% fulfilled`} aria-valuenow={requirement.progressPercentage} aria-valuemin="0" aria-valuemax="100">
                      <span style={{ width: `${Math.min(100, requirement.progressPercentage)}%` }} />
                    </div>
                    <small>{requirement.quantityFulfilled} of {requirement.quantityNeeded} {requirement.unit} received</small>
                  </div>
                  <Link className="public-primary-link" to={`/requirements/${requirement.id}`}>View this need <NeedIcon name="arrow" /></Link>
                </article>
              )
            })}
          </div>
        )}

        {pagination && pagination.totalPages > 1 && (
          <nav className="public-pagination" aria-label="Requirement pages">
            <button type="button" disabled={page === 1} onClick={() => setPage((current) => current - 1)}>Previous</button>
            <span>Page <strong>{page}</strong> of {pagination.totalPages}</span>
            <button type="button" disabled={page === pagination.totalPages} onClick={() => setPage((current) => current + 1)}>Next</button>
          </nav>
        )}
      </section>
    </main>
  )
}

export default RequirementsPage
