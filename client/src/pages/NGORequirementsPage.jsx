import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import {
  closeNgoRequirement,
  createNgoRequirement,
  getNgoRequirements,
  updateNgoRequirement,
} from '../api/ngo-requirements'
import './NGORequirementsPage.css'

const categories = [
  'CLOTHES',
  'BOOKS',
  'FOOD',
  'MEDICINES',
  'STATIONERY',
  'EDUCATIONAL_MATERIAL',
  'OTHER',
]

const urgencyLevels = ['LOW', 'MEDIUM', 'HIGH', 'EMERGENCY']
const requirementStatuses = ['OPEN', 'IN_PROGRESS', 'FULFILLED', 'CLOSED']

function formatLabel(value) {
  return value
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/^./, (firstLetter) => firstLetter.toUpperCase())
}

function formatDate(dateValue) {
  if (!dateValue) {
    return 'No deadline'
  }

  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
  }).format(new Date(dateValue))
}

function getFormData(form, includeCategory) {
  const formData = new FormData(form)
  const deadline = formData.get('deadline')
  const requirementData = {
    title: formData.get('title'),
    description: formData.get('description'),
    quantityNeeded: Number(formData.get('quantityNeeded')),
    unit: formData.get('unit'),
    urgency: formData.get('urgency'),
    deadline: deadline || null,
    deliveryAddress: formData.get('deliveryAddress'),
    city: formData.get('city'),
    state: formData.get('state'),
  }

  if (includeCategory) {
    requirementData.category = formData.get('category')
  }

  return requirementData
}

function NGORequirementsPage() {
  const [requirements, setRequirements] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('NEWEST')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState(null)
  const [refreshVersion, setRefreshVersion] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [fieldErrors, setFieldErrors] = useState([])
  const [successMessage, setSuccessMessage] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [editingRequirementId, setEditingRequirementId] = useState(null)
  const [activeAction, setActiveAction] = useState('')

  useEffect(() => {
    let isMounted = true

    async function loadRequirements() {
      setIsLoading(true)
      setLoadError('')

      try {
        const result = await getNgoRequirements({
          status: statusFilter,
          search,
          sort,
          page,
        })

        if (isMounted) {
          setRequirements(result.data.requirements)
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

    loadRequirements()

    return () => {
      isMounted = false
    }
  }, [page, refreshVersion, search, sort, statusFilter])

  function clearMessages() {
    setActionError('')
    setFieldErrors([])
    setSuccessMessage('')
  }

  function refreshRequirements(message) {
    setSuccessMessage(message)
    setRefreshVersion((currentVersion) => currentVersion + 1)
  }

  async function handleCreate(event) {
    event.preventDefault()
    clearMessages()
    setIsCreating(true)

    const form = event.currentTarget

    try {
      const result = await createNgoRequirement(getFormData(form, true))

      form.reset()
      refreshRequirements(result.message)
    } catch (error) {
      setActionError(
        error.status ? error.message : 'Cannot connect to the Daanova server',
      )
      setFieldErrors(error.details || [])
    } finally {
      setIsCreating(false)
    }
  }

  async function handleUpdate(event, requirementId) {
    event.preventDefault()
    clearMessages()
    setActiveAction(`update-${requirementId}`)

    try {
      const result = await updateNgoRequirement(
        requirementId,
        getFormData(event.currentTarget, false),
      )

      setEditingRequirementId(null)
      refreshRequirements(result.message)
    } catch (error) {
      setActionError(
        error.status ? error.message : 'Cannot connect to the Daanova server',
      )
      setFieldErrors(error.details || [])
    } finally {
      setActiveAction('')
    }
  }

  async function handleClose(requirementId) {
    if (!window.confirm('Close this requirement? Donors will no longer be able to submit new offers.')) {
      return
    }

    clearMessages()
    setActiveAction(`close-${requirementId}`)

    try {
      const result = await closeNgoRequirement(requirementId)

      setEditingRequirementId(null)
      refreshRequirements(result.message)
    } catch (error) {
      setActionError(
        error.status ? error.message : 'Cannot connect to the Daanova server',
      )
    } finally {
      setActiveAction('')
    }
  }

  function handleStatusFilter(event) {
    setPage(1)
    setStatusFilter(event.target.value)
  }

  function handleSearch(event) {
    event.preventDefault()
    setPage(1)
    setSearch(searchInput.trim())
  }

  return (
    <main className="ngo-requirements-main">
      <section
        className="ngo-requirements-shell"
        aria-labelledby="ngo-requirements-heading"
      >
        <div className="ngo-requirements-heading">
          <div>
            <p className="requirements-eyebrow">NGO workspace</p>
            <h1 id="ngo-requirements-heading">Donation Requirements</h1>
            <p>Create and manage the useful items your organization needs.</p>
          </div>
          {pagination && (
            <span className="requirements-count">
              {pagination.totalItems} requirement
              {pagination.totalItems === 1 ? '' : 's'}
            </span>
          )}
        </div>

        {successMessage && (
          <p className="requirements-message requirements-message--success" role="status">
            {successMessage}
          </p>
        )}
        {actionError && (
          <div className="requirements-message requirements-message--error" role="alert">
            <p>{actionError}</p>
            {fieldErrors.length > 0 && (
              <ul>
                {fieldErrors.map((error, index) => (
                  <li key={`${error.field}-${index}`}>
                    {error.field}: {error.message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <section className="requirement-create-panel" aria-labelledby="create-requirement-heading">
          <h2 id="create-requirement-heading">Post a new requirement</h2>
          <p>Only approved NGO profiles can publish requirements.</p>

          <form className="requirement-form" onSubmit={handleCreate}>
            <div className="requirement-field requirement-field--full">
              <label htmlFor="create-title">Requirement title</label>
              <input id="create-title" name="title" maxLength="150" required />
            </div>

            <div className="requirement-field">
              <label htmlFor="create-category">Item category</label>
              <select id="create-category" name="category" defaultValue="" required>
                <option value="" disabled>Select a category</option>
                {categories.map((category) => (
                  <option key={category} value={category}>{formatLabel(category)}</option>
                ))}
              </select>
            </div>

            <div className="requirement-field">
              <label htmlFor="create-urgency">Urgency</label>
              <select id="create-urgency" name="urgency" defaultValue="MEDIUM">
                {urgencyLevels.map((urgency) => (
                  <option key={urgency} value={urgency}>{formatLabel(urgency)}</option>
                ))}
              </select>
            </div>

            <div className="requirement-field">
              <label htmlFor="create-quantity">Quantity needed</label>
              <input id="create-quantity" name="quantityNeeded" type="number" min="1" max="1000000" required />
            </div>

            <div className="requirement-field">
              <label htmlFor="create-unit">Unit</label>
              <input id="create-unit" name="unit" placeholder="items, boxes, kg" maxLength="40" required />
            </div>

            <div className="requirement-field requirement-field--full">
              <label htmlFor="create-description">Description</label>
              <textarea id="create-description" name="description" rows="4" maxLength="2000" required />
            </div>

            <div className="requirement-field">
              <label htmlFor="create-deadline">Deadline (optional)</label>
              <input id="create-deadline" name="deadline" type="date" />
            </div>

            <div className="requirement-field">
              <label htmlFor="create-city">City</label>
              <input id="create-city" name="city" maxLength="100" required />
            </div>

            <div className="requirement-field">
              <label htmlFor="create-state">State</label>
              <input id="create-state" name="state" maxLength="100" required />
            </div>

            <div className="requirement-field requirement-field--full">
              <label htmlFor="create-address">Delivery address</label>
              <textarea id="create-address" name="deliveryAddress" rows="3" maxLength="300" required />
            </div>

            <button type="submit" disabled={isCreating}>
              {isCreating ? 'Creating requirement...' : 'Post requirement'}
            </button>
          </form>
        </section>

        <section className="requirement-list-panel" aria-labelledby="my-requirements-heading">
          <div className="requirement-list-heading">
            <h2 id="my-requirements-heading">My requirements</h2>
            <div className="requirement-list-controls">
              <form className="requirement-search" onSubmit={handleSearch}>
                <label htmlFor="requirement-search">Search</label>
                <div>
                  <input id="requirement-search" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Title, description, or city" />
                  <button type="submit">Search</button>
                </div>
              </form>
              <div>
              <label htmlFor="requirement-status-filter">Status</label>
              <select
                id="requirement-status-filter"
                value={statusFilter}
                onChange={handleStatusFilter}
              >
                <option value="">All statuses</option>
                {requirementStatuses.map((status) => (
                  <option key={status} value={status}>{formatLabel(status)}</option>
                ))}
              </select>
              </div>
              <div>
                <label htmlFor="requirement-sort">Order</label>
                <select id="requirement-sort" value={sort} onChange={(event) => { setPage(1); setSort(event.target.value) }}>
                  <option value="NEWEST">Newest first</option>
                  <option value="OLDEST">Oldest first</option>
                </select>
              </div>
            </div>
          </div>

          {isLoading && <p role="status">Loading requirements...</p>}
          {loadError && (
            <p className="requirements-message requirements-message--error" role="alert">
              {loadError}
            </p>
          )}
          {!isLoading && !loadError && requirements.length === 0 && (
            <div className="requirements-empty-state">
              <h3>No requirements found</h3>
              <p>Create a requirement or choose another status.</p>
            </div>
          )}

          {!isLoading && !loadError && requirements.length > 0 && (
            <div className="requirement-list">
              {requirements.map((requirement) => {
                const progress = Math.min(
                  100,
                  Math.round(
                    (requirement.quantityFulfilled / requirement.quantityNeeded) * 100,
                  ),
                )
                const canManage = ['OPEN', 'IN_PROGRESS'].includes(requirement.status)
                const isEditing = editingRequirementId === requirement.id

                return (
                  <article className="requirement-card" key={requirement.id}>
                    <div className="requirement-card-heading">
                      <div>
                        <span className="requirement-category">{formatLabel(requirement.category)}</span>
                        <h3>{requirement.title}</h3>
                      </div>
                      <span className={`requirement-status requirement-status--${requirement.status.toLowerCase()}`}>
                        {formatLabel(requirement.status)}
                      </span>
                    </div>

                    <p>{requirement.description}</p>
                    <dl className="requirement-details">
                      <div><dt>Urgency</dt><dd>{formatLabel(requirement.urgency)}</dd></div>
                      <div><dt>Deadline</dt><dd>{formatDate(requirement.deadline)}</dd></div>
                      <div><dt>Location</dt><dd>{requirement.city}, {requirement.state}</dd></div>
                      <div><dt>Delivery</dt><dd>{requirement.deliveryAddress}</dd></div>
                    </dl>

                    <div className="requirement-progress">
                      <div>
                        <span>Fulfillment progress</span>
                        <strong>
                          {requirement.quantityFulfilled} / {requirement.quantityNeeded} {requirement.unit}
                        </strong>
                      </div>
                      <progress value={progress} max="100">{progress}%</progress>
                    </div>

                    <div className="requirement-card-meta">
                      <span>{requirement._count?.donationOffers || 0} donor offer{requirement._count?.donationOffers === 1 ? '' : 's'}</span>
                      <Link to={`/ngo/requirements/${requirement.id}`}>View full details →</Link>
                    </div>

                    {canManage && !isEditing && (
                      <div className="requirement-actions">
                        <button type="button" onClick={() => setEditingRequirementId(requirement.id)}>
                          Edit requirement
                        </button>
                        <button
                          className="requirement-danger-button"
                          type="button"
                          disabled={Boolean(activeAction)}
                          onClick={() => handleClose(requirement.id)}
                        >
                          {activeAction === `close-${requirement.id}` ? 'Closing...' : 'Close requirement'}
                        </button>
                      </div>
                    )}

                    {canManage && isEditing && (
                      <form
                        className="requirement-form requirement-edit-form"
                        onSubmit={(event) => handleUpdate(event, requirement.id)}
                      >
                        <div className="requirement-field requirement-field--full">
                          <label htmlFor={`edit-title-${requirement.id}`}>Title</label>
                          <input id={`edit-title-${requirement.id}`} name="title" defaultValue={requirement.title} maxLength="150" required />
                        </div>
                        <div className="requirement-field requirement-field--full">
                          <label htmlFor={`edit-description-${requirement.id}`}>Description</label>
                          <textarea id={`edit-description-${requirement.id}`} name="description" defaultValue={requirement.description} rows="4" maxLength="2000" required />
                        </div>
                        <div className="requirement-field">
                          <label htmlFor={`edit-quantity-${requirement.id}`}>Quantity needed</label>
                          <input id={`edit-quantity-${requirement.id}`} name="quantityNeeded" type="number" min={Math.max(1, requirement.quantityFulfilled)} max="1000000" defaultValue={requirement.quantityNeeded} required />
                        </div>
                        <div className="requirement-field">
                          <label htmlFor={`edit-unit-${requirement.id}`}>Unit</label>
                          <input id={`edit-unit-${requirement.id}`} name="unit" defaultValue={requirement.unit} maxLength="40" required />
                        </div>
                        <div className="requirement-field">
                          <label htmlFor={`edit-urgency-${requirement.id}`}>Urgency</label>
                          <select id={`edit-urgency-${requirement.id}`} name="urgency" defaultValue={requirement.urgency}>
                            {urgencyLevels.map((urgency) => (
                              <option key={urgency} value={urgency}>{formatLabel(urgency)}</option>
                            ))}
                          </select>
                        </div>
                        <div className="requirement-field">
                          <label htmlFor={`edit-deadline-${requirement.id}`}>Deadline</label>
                          <input id={`edit-deadline-${requirement.id}`} name="deadline" type="date" defaultValue={requirement.deadline?.slice(0, 10) || ''} />
                        </div>
                        <div className="requirement-field">
                          <label htmlFor={`edit-city-${requirement.id}`}>City</label>
                          <input id={`edit-city-${requirement.id}`} name="city" defaultValue={requirement.city} maxLength="100" required />
                        </div>
                        <div className="requirement-field">
                          <label htmlFor={`edit-state-${requirement.id}`}>State</label>
                          <input id={`edit-state-${requirement.id}`} name="state" defaultValue={requirement.state} maxLength="100" required />
                        </div>
                        <div className="requirement-field requirement-field--full">
                          <label htmlFor={`edit-address-${requirement.id}`}>Delivery address</label>
                          <textarea id={`edit-address-${requirement.id}`} name="deliveryAddress" defaultValue={requirement.deliveryAddress} rows="3" maxLength="300" required />
                        </div>
                        <div className="requirement-actions requirement-field--full">
                          <button type="submit" disabled={Boolean(activeAction)}>
                            {activeAction === `update-${requirement.id}` ? 'Saving...' : 'Save changes'}
                          </button>
                          <button className="requirement-secondary-button" type="button" onClick={() => setEditingRequirementId(null)}>
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}
                  </article>
                )
              })}
            </div>
          )}

          {pagination && pagination.totalPages > 1 && (
            <nav className="requirement-pagination" aria-label="Requirement pages">
              <button type="button" disabled={page === 1} onClick={() => setPage((currentPage) => currentPage - 1)}>Previous</button>
              <span>Page {page} of {pagination.totalPages}</span>
              <button type="button" disabled={page === pagination.totalPages} onClick={() => setPage((currentPage) => currentPage + 1)}>Next</button>
            </nav>
          )}
        </section>
      </section>
    </main>
  )
}

export default NGORequirementsPage
