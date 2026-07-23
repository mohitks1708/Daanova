import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import {
  createImpactReport,
  deleteImpactEvidence,
  getImpactEvidenceUrl,
  getNgoImpactReport,
  publishImpactReport,
  updateImpactReport,
  uploadImpactEvidence,
} from '../api/impact-reports'
import './ImpactReportPages.css'

const evidenceTypes = ['PHOTO', 'BILL', 'RECEIPT', 'REPORT', 'OTHER']
const MAX_EVIDENCE_SIZE = 5 * 1024 * 1024

const emptyForm = {
  usageTitle: '',
  usageSummary: '',
  usageLocation: '',
  beneficiaryDetails: '',
  beneficiariesCount: '',
  usedAt: '',
}

function formatLabel(value) {
  return value
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/^./, (firstLetter) => firstLetter.toUpperCase())
}

function formatFileSize(fileSize) {
  return `${(fileSize / 1024).toFixed(1)} KB`
}

function NGOImpactReportPage() {
  const { offerId } = useParams()
  const [report, setReport] = useState(null)
  const [formData, setFormData] = useState(emptyForm)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [fieldErrors, setFieldErrors] = useState([])
  const [successMessage, setSuccessMessage] = useState('')
  const [activeAction, setActiveAction] = useState('')
  const [publicationConsent, setPublicationConsent] = useState(false)

  useEffect(() => {
    let isMounted = true

    async function loadReport() {
      try {
        const result = await getNgoImpactReport(offerId)

        if (isMounted) {
          const loadedReport = result.data.report

          setReport(loadedReport)
          setFormData({
            usageTitle: loadedReport.usageTitle,
            usageSummary: loadedReport.usageSummary,
            usageLocation: loadedReport.usageLocation,
            beneficiaryDetails: loadedReport.beneficiaryDetails || '',
            beneficiariesCount: loadedReport.beneficiariesCount || '',
            usedAt: loadedReport.usedAt.slice(0, 10),
          })
        }
      } catch (error) {
        if (isMounted && error.status !== 404) {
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

    loadReport()

    return () => {
      isMounted = false
    }
  }, [offerId])

  function clearMessages() {
    setActionError('')
    setFieldErrors([])
    setSuccessMessage('')
  }

  function handleFieldChange(event) {
    const { name, value } = event.target

    setFormData((currentData) => ({
      ...currentData,
      [name]: value,
    }))
  }

  function buildReportData() {
    const reportData = {
      usageTitle: formData.usageTitle,
      usageSummary: formData.usageSummary,
      usageLocation: formData.usageLocation,
      usedAt: formData.usedAt,
    }

    if (formData.beneficiaryDetails.trim()) {
      reportData.beneficiaryDetails = formData.beneficiaryDetails
    }

    if (formData.beneficiariesCount) {
      reportData.beneficiariesCount = Number(formData.beneficiariesCount)
    }

    return reportData
  }

  async function handleReportSubmit(event) {
    event.preventDefault()
    clearMessages()
    setActiveAction('save')

    try {
      const result = report
        ? await updateImpactReport(report.id, buildReportData())
        : await createImpactReport(offerId, buildReportData())

      setReport(result.data.report)
      setSuccessMessage(result.message)
    } catch (error) {
      setActionError(
        error.status ? error.message : 'Cannot connect to the Daanova server',
      )
      setFieldErrors(error.details || [])
    } finally {
      setActiveAction('')
    }
  }

  async function handleEvidenceUpload(event) {
    event.preventDefault()
    clearMessages()

    const form = event.currentTarget
    const uploadData = new FormData(form)
    const file = uploadData.get('evidence')

    if (!(file instanceof File) || !file.name) {
      setActionError('Select an evidence file')
      return
    }

    if (file.size > MAX_EVIDENCE_SIZE) {
      setActionError('Evidence file must not exceed 5 MB')
      return
    }

    setActiveAction('upload')

    try {
      const result = await uploadImpactEvidence(
        report.id,
        uploadData.get('evidenceType'),
        file,
      )

      setReport((currentReport) => ({
        ...currentReport,
        evidence: [...currentReport.evidence, result.data.evidence],
      }))
      setSuccessMessage(result.message)
      form.reset()
    } catch (error) {
      setActionError(
        error.status ? error.message : 'Cannot connect to the Daanova server',
      )
    } finally {
      setActiveAction('')
    }
  }

  async function handleEvidenceDelete(evidenceId) {
    clearMessages()
    setActiveAction(`delete-${evidenceId}`)

    try {
      const result = await deleteImpactEvidence(report.id, evidenceId)

      setReport((currentReport) => ({
        ...currentReport,
        evidence: currentReport.evidence.filter(
          (evidence) => evidence.id !== evidenceId,
        ),
      }))
      setSuccessMessage(result.message)
    } catch (error) {
      setActionError(
        error.status ? error.message : 'Cannot connect to the Daanova server',
      )
    } finally {
      setActiveAction('')
    }
  }

  async function handlePublish() {
    clearMessages()
    setActiveAction('publish')

    try {
      const result = await publishImpactReport(report.id)

      setReport(result.data.report)
      setSuccessMessage(result.message)
    } catch (error) {
      setActionError(
        error.status ? error.message : 'Cannot connect to the Daanova server',
      )
    } finally {
      setActiveAction('')
    }
  }

  if (isLoading) {
    return <main><p role="status">Loading impact report...</p></main>
  }

  if (loadError) {
    return (
      <main>
        <section className="impact-report-shell">
          <p className="impact-message impact-message--error" role="alert">{loadError}</p>
          <Link className="impact-secondary-link" to="/ngo/offers">Back to incoming offers</Link>
        </section>
      </main>
    )
  }

  const isPublished = report?.status === 'PUBLISHED'

  return (
    <main className="impact-report-main">
      <section className="impact-report-shell" aria-labelledby="impact-report-heading">
        <Link className="impact-back-link" to="/ngo/offers">← Back to incoming offers</Link>
        <div className="impact-report-heading">
          <div>
            <p className="impact-eyebrow">Donation transparency</p>
            <h1 id="impact-report-heading">Impact Report</h1>
            <p>Explain where the donated items were used and attach proof.</p>
          </div>
          <span className={`impact-status impact-status--${(report?.status || 'DRAFT').toLowerCase()}`}>
            {report?.status || 'DRAFT'}
          </span>
        </div>

        {successMessage && <p className="impact-message impact-message--success" role="status">{successMessage}</p>}
        {actionError && (
          <div className="impact-message impact-message--error" role="alert">
            <p>{actionError}</p>
            {fieldErrors.length > 0 && (
              <ul>
                {fieldErrors.map((error, index) => (
                  <li key={`${error.field}-${index}`}>{error.field}: {error.message}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <form className="impact-report-form" onSubmit={handleReportSubmit}>
          <div className="impact-field impact-field--full">
            <label htmlFor="usageTitle">Usage title</label>
            <input id="usageTitle" name="usageTitle" value={formData.usageTitle} onChange={handleFieldChange} maxLength="150" disabled={isPublished} required />
          </div>
          <div className="impact-field impact-field--full">
            <label htmlFor="usageSummary">How were the items used?</label>
            <textarea id="usageSummary" name="usageSummary" value={formData.usageSummary} onChange={handleFieldChange} rows="6" maxLength="3000" disabled={isPublished} required />
          </div>
          <div className="impact-field">
            <label htmlFor="usageLocation">Usage location</label>
            <input id="usageLocation" name="usageLocation" value={formData.usageLocation} onChange={handleFieldChange} maxLength="200" disabled={isPublished} required />
          </div>
          <div className="impact-field">
            <label htmlFor="usedAt">Date items were used</label>
            <input id="usedAt" name="usedAt" type="date" value={formData.usedAt} onChange={handleFieldChange} disabled={isPublished} required />
          </div>
          <div className="impact-field">
            <label htmlFor="beneficiariesCount">Number of beneficiaries (optional)</label>
            <input id="beneficiariesCount" name="beneficiariesCount" type="number" min="1" value={formData.beneficiariesCount} onChange={handleFieldChange} disabled={isPublished} />
          </div>
          <div className="impact-field impact-field--full">
            <label htmlFor="beneficiaryDetails">Beneficiary details (optional)</label>
            <textarea id="beneficiaryDetails" name="beneficiaryDetails" value={formData.beneficiaryDetails} onChange={handleFieldChange} rows="4" maxLength="1000" disabled={isPublished} />
          </div>
          {!isPublished && (
            <button type="submit" disabled={Boolean(activeAction)}>
              {activeAction === 'save' ? 'Saving draft...' : report ? 'Save draft changes' : 'Create draft report'}
            </button>
          )}
        </form>

        {report && (
          <section className="impact-evidence-panel" aria-labelledby="impact-evidence-heading">
            <h2 id="impact-evidence-heading">Evidence</h2>
            <p>Upload at least one PDF, JPEG, or PNG file before publishing.</p>

            {!isPublished && (
              <form className="impact-evidence-form" onSubmit={handleEvidenceUpload}>
                <div className="impact-field">
                  <label htmlFor="evidenceType">Evidence type</label>
                  <select id="evidenceType" name="evidenceType" defaultValue="" required>
                    <option value="" disabled>Select evidence type</option>
                    {evidenceTypes.map((type) => (
                      <option key={type} value={type}>{formatLabel(type)}</option>
                    ))}
                  </select>
                </div>
                <div className="impact-field">
                  <label htmlFor="evidence">Evidence file</label>
                  <input id="evidence" name="evidence" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" required />
                </div>
                <button type="submit" disabled={Boolean(activeAction)}>
                  {activeAction === 'upload' ? 'Uploading...' : 'Upload evidence'}
                </button>
              </form>
            )}

            {report.evidence.length === 0 ? (
              <p className="impact-empty-evidence">No evidence uploaded yet.</p>
            ) : (
              <div className="impact-evidence-list">
                {report.evidence.map((evidence) => (
                  <article key={evidence.id}>
                    <div>
                      <strong>{evidence.originalFileName}</strong>
                      <span>{formatLabel(evidence.evidenceType)} · {formatFileSize(evidence.fileSize)}</span>
                    </div>
                    <a className="impact-secondary-link" href={getImpactEvidenceUrl(evidence.id)} target="_blank" rel="noreferrer">View proof</a>
                    {!isPublished && (
                      <button className="impact-danger-button" type="button" disabled={Boolean(activeAction)} onClick={() => handleEvidenceDelete(evidence.id)}>
                        {activeAction === `delete-${evidence.id}` ? 'Deleting...' : 'Delete'}
                      </button>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {report && !isPublished && (
          <section className="impact-publish-panel">
            <h2>Publish final report</h2>
            <p>Publishing completes the donation and immediately notifies the Donor. Published reports and evidence cannot be edited or removed.</p>
            <label className="impact-publish-consent">
              <input type="checkbox" checked={publicationConsent} onChange={(event) => setPublicationConsent(event.target.checked)} />
              <span>I confirm that this report is accurate, the uploaded evidence may be shared with the Donor, and I have permission to share any identifiable photos or beneficiary information.</span>
            </label>
            {report.evidence.length === 0 && <p className="impact-publish-warning">Upload at least one evidence file before publishing.</p>}
            <button type="button" disabled={Boolean(activeAction) || report.evidence.length === 0 || !publicationConsent} onClick={handlePublish}>
              {activeAction === 'publish' ? 'Publishing...' : 'Publish report and notify Donor'}
            </button>
          </section>
        )}
      </section>
    </main>
  )
}

export default NGOImpactReportPage
