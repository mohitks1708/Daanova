import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import {
  getDonorImpactReport,
  getImpactEvidenceUrl,
} from '../api/impact-reports'
import './ImpactReportPages.css'
import './DonorImpactReportPage.css'

function formatLabel(value) {
  return value
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/^./, (firstLetter) => firstLetter.toUpperCase())
}

function formatDate(dateValue) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'long',
  }).format(new Date(dateValue))
}

function DonorImpactReportPage() {
  const { offerId } = useParams()
  const [report, setReport] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    let isMounted = true

    async function loadReport() {
      try {
        const result = await getDonorImpactReport(offerId)

        if (isMounted) {
          setReport(result.data.report)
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

    loadReport()

    return () => {
      isMounted = false
    }
  }, [offerId])

  if (isLoading) {
    return <main className="donor-impact-page"><div className="donor-impact-state" role="status"><span /><h1>Opening your impact report</h1><p>Loading the story and evidence shared by the NGO.</p></div></main>
  }

  if (loadError || !report) {
    return (
      <main className="donor-impact-page">
        <section className="donor-impact-state" role="alert"><h1>{loadError || 'Published impact report not found'}</h1><p>The NGO may not have published the report yet, or this donation may not belong to your account.</p><Link to={`/donor/offers/${offerId}`}>Back to donation details</Link></section>
      </main>
    )
  }

  return (
    <main className="impact-report-main donor-impact-page">
      <article className="impact-report-shell">
        <Link className="impact-back-link" to={`/donor/offers/${offerId}`}>← Back to donation details</Link>
        <div className="impact-report-heading">
          <div>
            <p className="impact-eyebrow">Your donation’s impact</p>
            <h1>{report.usageTitle}</h1>
            <p>Published by ✓ {report.ngo.organizationName} on {formatDate(report.publishedAt)}</p>
          </div>
          <span className="impact-status impact-status--published">PUBLISHED</span>
        </div>

        <section className="donor-impact-story">
          <h2>How your items were used</h2>
          <p>{report.usageSummary}</p>
          <dl className="donor-impact-details">
            <div><dt>Usage location</dt><dd>{report.usageLocation}</dd></div>
            <div><dt>Date used</dt><dd>{formatDate(report.usedAt)}</dd></div>
            <div><dt>Items donated</dt><dd>{report.offer.quantityOffered} {report.offer.requirement.unit}</dd></div>
            <div><dt>Requirement</dt><dd>{report.offer.requirement.title}</dd></div>
            <div><dt>Reported beneficiaries</dt><dd>{report.beneficiariesCount ?? 'Not specified'}</dd></div>
          </dl>
          {report.beneficiaryDetails && (
            <div className="beneficiary-story">
              <h3>Who benefited</h3>
              <p>{report.beneficiaryDetails}</p>
            </div>
          )}
        </section>

        <section className="impact-evidence-panel" aria-labelledby="donor-evidence-heading">
          <div className="donor-evidence-heading"><div><p className="impact-eyebrow">Supporting material</p><h2 id="donor-evidence-heading">Evidence shared by the NGO</h2></div><span>{report.evidence.length} {report.evidence.length === 1 ? 'file' : 'files'}</span></div>
          {report.evidence.length === 0 ? <div className="donor-evidence-empty"><h3>No evidence files published</h3><p>The written impact story is available, but this report does not include public supporting files.</p></div> : <div className="impact-evidence-list">
            {report.evidence.map((evidence) => (
              <article key={evidence.id}>
                <span className="donor-evidence-file-icon" aria-hidden="true">{evidence.mimeType === 'application/pdf' ? 'PDF' : 'IMG'}</span>
                <div>
                  <strong>{evidence.originalFileName}</strong>
                  <span>{formatLabel(evidence.evidenceType)}</span>
                </div>
                <a className="impact-secondary-link" href={getImpactEvidenceUrl(evidence.id)} target="_blank" rel="noreferrer">View proof</a>
              </article>
            ))}
          </div>}
          <p className="donor-impact-disclaimer">This description and supporting material were provided by the NGO. “Published” means the report is visible through Daanova; it does not mean Daanova independently witnessed every use described.</p>
        </section>
      </article>
    </main>
  )
}

export default DonorImpactReportPage
