import { useEffect, useState } from 'react'
import { createNgoProfile, getNgoProfile } from '../api/ngo-profile'
import { getNgoDocuments, uploadNgoDocument } from '../api/ngo-documents'
import './NGOProfileSetupPage.css'

const ngoCategories = [
  { value: 'EDUCATION', label: 'Education' },
  { value: 'HEALTHCARE', label: 'Healthcare' },
  { value: 'ANIMAL_WELFARE', label: 'Animal welfare' },
  { value: 'DISASTER_RELIEF', label: 'Disaster relief' },
  { value: 'COMMUNITY_DEVELOPMENT', label: 'Community development' },
  { value: 'ENVIRONMENT', label: 'Environment' },
  { value: 'OTHER', label: 'Other' },
]

const ngoDocumentTypes = [
  { value: 'REGISTRATION_CERTIFICATE', label: 'Registration certificate' },
  { value: 'TAX_EXEMPTION_CERTIFICATE', label: 'Tax-exemption certificate' },
  { value: 'IDENTITY_PROOF', label: 'Identity proof' },
  { value: 'ADDRESS_PROOF', label: 'Address proof' },
  { value: 'ANNUAL_REPORT', label: 'Annual report' },
  { value: 'OTHER', label: 'Other' },
]

const MAX_DOCUMENT_SIZE = 5 * 1024 * 1024

function formatDocumentType(documentType) {
  return documentType
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/^./, (firstLetter) => firstLetter.toUpperCase())
}

function formatFileSize(fileSize) {
  return `${(fileSize / 1024).toFixed(1)} KB`
}

function NGOProfileSetupPage() {
  const [submitError, setSubmitError] = useState('')
  const [fieldErrors, setFieldErrors] = useState([])
  const [createdProfile, setCreatedProfile] = useState(null)
  const [successMessage, setSuccessMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isLoadingProfile, setIsLoadingProfile] = useState(true)
  const [profileLoadError, setProfileLoadError] = useState('')
  const [ngoDocuments, setNgoDocuments] = useState([])
  const [isLoadingDocuments, setIsLoadingDocuments] = useState(false)
  const [documentLoadError, setDocumentLoadError] = useState('')
  const [documentUploadError, setDocumentUploadError] = useState('')
  const [documentUploadSuccess, setDocumentUploadSuccess] = useState('')
  const [isUploadingDocument, setIsUploadingDocument] = useState(false)

  useEffect(() => {
    let isMounted = true

    async function loadNgoProfile() {
      try {
        const result = await getNgoProfile()

        if (isMounted) {
          setCreatedProfile(result.data.ngoProfile)
        }
      } catch (error) {
        if (isMounted && error.status !== 404) {
          setProfileLoadError(error.message)
        }
      } finally {
        if (isMounted) {
          setIsLoadingProfile(false)
        }
      }
    }

    loadNgoProfile()

    return () => {
      isMounted = false
    }
  }, [])

  useEffect(() => {
    if (!createdProfile) {
      return
    }

    let isMounted = true

    async function loadNgoDocuments() {
      setIsLoadingDocuments(true)
      setDocumentLoadError('')

      try {
        const result = await getNgoDocuments()

        if (isMounted) {
          setNgoDocuments(result.data.ngoDocuments)
        }
      } catch (error) {
        if (isMounted) {
          setDocumentLoadError(error.message)
        }
      } finally {
        if (isMounted) {
          setIsLoadingDocuments(false)
        }
      }
    }

    loadNgoDocuments()

    return () => {
      isMounted = false
    }
  }, [createdProfile])

  async function handleDocumentUpload(event) {
    event.preventDefault()

    setDocumentUploadError('')
    setDocumentUploadSuccess('')

    const form = event.currentTarget
    const formData = new FormData(form)
    const documentType = formData.get('documentType')
    const file = formData.get('document')

    if (!(file instanceof File) || !file.name) {
      setDocumentUploadError('Select a document to upload')
      return
    }

    if (file.size > MAX_DOCUMENT_SIZE) {
      setDocumentUploadError('Document must not exceed 5 MB')
      return
    }

    setIsUploadingDocument(true)

    try {
      const result = await uploadNgoDocument(documentType, file)

      setNgoDocuments((currentDocuments) => [
        result.data.ngoDocument,
        ...currentDocuments,
      ])
      setDocumentUploadSuccess(result.message)
      form.reset()
    } catch (error) {
      setDocumentUploadError(
        error.status ? error.message : 'Cannot connect to the Daanova server',
      )
    } finally {
      setIsUploadingDocument(false)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()

    setSubmitError('')
    setFieldErrors([])
    setSuccessMessage('')

    const form = event.currentTarget
    const formData = new FormData(form)
    const yearEstablished = formData.get('yearEstablished')
    const description = formData.get('description').trim()
    const websiteUrl = formData.get('websiteUrl').trim()

    const profileData = {
      organizationName: formData.get('organizationName'),
      registrationNumber: formData.get('registrationNumber'),
      category: formData.get('category'),
      address: formData.get('address'),
      city: formData.get('city'),
      state: formData.get('state'),
    }

    if (yearEstablished) {
      profileData.yearEstablished = Number(yearEstablished)
    }

    if (description) {
      profileData.description = description
    }

    if (websiteUrl) {
      profileData.websiteUrl = websiteUrl
    }

    setIsSubmitting(true)

    try {
      const result = await createNgoProfile(profileData)

      setCreatedProfile(result.data.ngoProfile)
      setSuccessMessage(result.message)
      form.reset()
    } catch (error) {
      if (error.status) {
        setSubmitError(error.message)
        setFieldErrors(error.details)
      } else {
        setSubmitError('Cannot connect to the Daanova server')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main>
      <section
        className="ngo-profile-card"
        aria-labelledby="ngo-profile-heading"
      >
        <h1 id="ngo-profile-heading">Set Up NGO Profile</h1>
        <p>Tell donors about your organization and submit it for verification.</p>

        {isLoadingProfile && <p role="status">Loading NGO profile...</p>}

        {profileLoadError && (
          <p className="profile-error" role="alert">
            {profileLoadError}
          </p>
        )}

        {successMessage && (
          <p className="profile-success" role="status">
            {successMessage}
          </p>
        )}

        {!isLoadingProfile && !profileLoadError && createdProfile && (
          <section className="profile-summary" aria-label="Saved NGO profile">
            <div className="profile-summary-heading">
              <h2>{createdProfile.organizationName}</h2>
              <span className="verification-badge">
                {createdProfile.verificationStatus}
              </span>
            </div>

            <dl>
              <div>
                <dt>Registration number</dt>
                <dd>{createdProfile.registrationNumber}</dd>
              </div>
              <div>
                <dt>Category</dt>
                <dd>{createdProfile.category.replaceAll('_', ' ')}</dd>
              </div>
              <div>
                <dt>Year established</dt>
                <dd>{createdProfile.yearEstablished || 'Not provided'}</dd>
              </div>
              <div>
                <dt>Location</dt>
                <dd>
                  {createdProfile.city}, {createdProfile.state}
                </dd>
              </div>
              <div className="profile-summary-full">
                <dt>Address</dt>
                <dd>{createdProfile.address}</dd>
              </div>
              <div className="profile-summary-full">
                <dt>Description</dt>
                <dd>{createdProfile.description || 'Not provided'}</dd>
              </div>
              <div className="profile-summary-full">
                <dt>Website</dt>
                <dd>{createdProfile.websiteUrl || 'Not provided'}</dd>
              </div>
            </dl>

            <p className="verification-note">
              {createdProfile.verificationStatus === 'APPROVED'
                ? 'Your organization is verified and visible to donors.'
                : createdProfile.verificationStatus === 'REJECTED'
                  ? createdProfile.verificationRemarks || 'Your profile needs corrections before it can be approved.'
                  : createdProfile.verificationStatus === 'SUSPENDED'
                    ? createdProfile.verificationRemarks || 'Your organization workspace is temporarily restricted.'
                    : 'Your profile is awaiting Admin verification. Upload clear supporting documents below.'}
            </p>
          </section>
        )}

        {!isLoadingProfile && !profileLoadError && createdProfile && (
          <section className="profile-visibility-panel" aria-labelledby="profile-visibility-heading">
            <div>
              <p className="profile-section-eyebrow">Information visibility</p>
              <h2 id="profile-visibility-heading">What donors can see</h2>
            </div>
            <div className="profile-visibility-grid">
              <article><strong>Public after approval</strong><p>Organization name, category, description, city, state, website, verification status, and impact activity.</p></article>
              <article><strong>Kept private</strong><p>Registration documents, identity proof, private files, and Admin review records are never shown in the public directory.</p></article>
            </div>
          </section>
        )}

        {!isLoadingProfile && !profileLoadError && createdProfile && (
          <section
            className="document-panel"
            aria-labelledby="verification-documents-heading"
          >
            <h2 id="verification-documents-heading">
              Verification Documents
            </h2>
            <p>
              Upload PDF, JPEG, or PNG files. Each document must be 5 MB or
              smaller.
            </p>

            <form className="document-upload-form" onSubmit={handleDocumentUpload}>
              <div className="ngo-profile-field">
                <label htmlFor="documentType">Document type</label>
                <select
                  id="documentType"
                  name="documentType"
                  defaultValue=""
                  required
                >
                  <option value="" disabled>
                    Select a document type
                  </option>
                  {ngoDocumentTypes.map((documentType) => (
                    <option key={documentType.value} value={documentType.value}>
                      {documentType.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="ngo-profile-field">
                <label htmlFor="document">Choose document</label>
                <input
                  id="document"
                  name="document"
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                  required
                />
              </div>

              <button type="submit" disabled={isUploadingDocument}>
                {isUploadingDocument ? 'Uploading...' : 'Upload Document'}
              </button>
            </form>

            {documentUploadSuccess && (
              <p className="profile-success" role="status">
                {documentUploadSuccess}
              </p>
            )}

            {documentUploadError && (
              <p className="profile-error" role="alert">
                {documentUploadError}
              </p>
            )}

            <div className="document-list">
              <h3>Uploaded Documents</h3>

              {isLoadingDocuments && (
                <p role="status">Loading documents...</p>
              )}

              {documentLoadError && (
                <p className="profile-error" role="alert">
                  {documentLoadError}
                </p>
              )}

              {!isLoadingDocuments &&
                !documentLoadError &&
                ngoDocuments.length === 0 && (
                  <p>No verification documents uploaded yet.</p>
                )}

              {ngoDocuments.map((document) => (
                <article className="document-card" key={document.id}>
                  <div>
                    <h4>{document.originalFileName}</h4>
                    <p>{formatDocumentType(document.documentType)}</p>
                  </div>
                  <dl>
                    <div>
                      <dt>Size</dt>
                      <dd>{formatFileSize(document.fileSize)}</dd>
                    </div>
                    <div>
                      <dt>Uploaded</dt>
                      <dd>
                        {new Date(document.uploadedAt).toLocaleDateString()}
                      </dd>
                    </div>
                  </dl>
                  <span
                    className={`document-status document-status--${document.reviewStatus.toLowerCase()}`}
                  >
                    {document.reviewStatus}
                  </span>
                  {document.reviewRemarks && (
                    <p className="document-remarks">
                      Review remarks: {document.reviewRemarks}
                    </p>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}

        {!createdProfile && submitError && (
          <p className="profile-error" role="alert">
            {submitError}
          </p>
        )}

        {!createdProfile && fieldErrors.length > 0 && (
          <ul className="profile-error" aria-label="NGO profile errors">
            {fieldErrors.map((error) => (
              <li key={`${error.field}-${error.message}`}>
                {error.field}: {error.message}
              </li>
            ))}
          </ul>
        )}

        {!isLoadingProfile && !profileLoadError && !createdProfile && (
          <form className="ngo-profile-form" onSubmit={handleSubmit}>
          <div className="ngo-profile-field">
            <label htmlFor="organizationName">Organization name</label>
            <input
              id="organizationName"
              name="organizationName"
              type="text"
              required
            />
          </div>

          <div className="ngo-profile-field">
            <label htmlFor="registrationNumber">Registration number</label>
            <input
              id="registrationNumber"
              name="registrationNumber"
              type="text"
              required
            />
          </div>

          <div className="ngo-profile-field">
            <label htmlFor="yearEstablished">Year established (optional)</label>
            <input
              id="yearEstablished"
              name="yearEstablished"
              type="number"
              min="1800"
              max={new Date().getFullYear()}
            />
          </div>

          <div className="ngo-profile-field">
            <label htmlFor="category">Category</label>
            <select id="category" name="category" defaultValue="" required>
              <option value="" disabled>
                Select a category
              </option>
              {ngoCategories.map((category) => (
                <option key={category.value} value={category.value}>
                  {category.label}
                </option>
              ))}
            </select>
          </div>

          <div className="ngo-profile-field ngo-profile-field--full">
            <label htmlFor="description">Description (optional)</label>
            <textarea
              id="description"
              name="description"
              rows="5"
              maxLength="2000"
            />
          </div>

          <div className="ngo-profile-field ngo-profile-field--full">
            <label htmlFor="address">Address</label>
            <textarea id="address" name="address" rows="3" required />
          </div>

          <div className="ngo-profile-field">
            <label htmlFor="city">City</label>
            <input id="city" name="city" type="text" required />
          </div>

          <div className="ngo-profile-field">
            <label htmlFor="state">State</label>
            <input id="state" name="state" type="text" required />
          </div>

          <div className="ngo-profile-field ngo-profile-field--full">
            <label htmlFor="websiteUrl">Website URL (optional)</label>
            <input
              id="websiteUrl"
              name="websiteUrl"
              type="url"
              placeholder="https://example.org"
            />
          </div>

          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Creating profile...' : 'Create NGO Profile'}
          </button>
          </form>
        )}
      </section>
    </main>
  )
}

export default NGOProfileSetupPage
