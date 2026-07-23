import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import {
  approveAdminNgo,
  approveAdminNgoDocument,
  getAdminNgoDetails,
  getAdminNgoDocumentUrl,
  rejectAdminNgo,
  rejectAdminNgoDocument,
  restoreAdminNgo,
  suspendAdminNgo,
} from '../api/admin-ngos'
import './AdminNgoPages.css'

function formatLabel(value) {
  return value.toLowerCase().replaceAll('_', ' ').replace(/^./, (letter) => letter.toUpperCase())
}

function formatDate(value) {
  if (!value) return 'Not recorded'
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

function AdminNgoDetailsPage() {
  const { ngoId } = useParams()
  const [ngo, setNgo] = useState(null)
  const [selectedDocumentId, setSelectedDocumentId] = useState(null)
  const [documentRemarks, setDocumentRemarks] = useState('')
  const [decisionRemarks, setDecisionRemarks] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [activeAction, setActiveAction] = useState('')

  useEffect(() => {
    let isMounted = true
    getAdminNgoDetails(ngoId)
      .then((result) => {
        if (!isMounted) return
        setNgo(result.data.ngo)
        setSelectedDocumentId(result.data.ngo.documents[0]?.id || null)
      })
      .catch((error) => { if (isMounted) setLoadError(error.status ? error.message : 'Cannot connect to the Daanova server') })
      .finally(() => { if (isMounted) setIsLoading(false) })
    return () => { isMounted = false }
  }, [ngoId])

  const selectedDocument = useMemo(() => ngo?.documents.find((document) => document.id === selectedDocumentId) || null, [ngo, selectedDocumentId])
  const isWorking = Boolean(activeAction)

  function clearMessages() { setActionError(''); setSuccessMessage('') }
  function updateDocument(reviewedDocument) {
    setNgo((current) => ({ ...current, documents: current.documents.map((document) => document.id === reviewedDocument.id ? { ...document, ...reviewedDocument } : document) }))
  }

  async function handleDocumentApproval() {
    if (!selectedDocument || !window.confirm(`Approve ${selectedDocument.originalFileName}?`)) return
    clearMessages(); setActiveAction('approve-document')
    try { const result = await approveAdminNgoDocument(ngoId, selectedDocument.id); updateDocument(result.data.ngoDocument); setSuccessMessage(result.message) }
    catch (error) { setActionError(error.status ? error.message : 'Cannot connect to the server') }
    finally { setActiveAction('') }
  }

  async function handleDocumentRejection() {
    const remarks = documentRemarks.trim()
    if (remarks.length < 5) { setActionError('Document rejection remarks must contain at least 5 characters'); return }
    if (!window.confirm(`Reject ${selectedDocument.originalFileName} with the recorded remarks?`)) return
    clearMessages(); setActiveAction('reject-document')
    try { const result = await rejectAdminNgoDocument(ngoId, selectedDocument.id, remarks); updateDocument(result.data.ngoDocument); setDocumentRemarks(''); setSuccessMessage(result.message) }
    catch (error) { setActionError(error.status ? error.message : 'Cannot connect to the server') }
    finally { setActiveAction('') }
  }

  async function runNgoDecision(action) {
    const remarks = decisionRemarks.trim()
    if (['reject', 'suspend', 'restore'].includes(action) && remarks.length < 5) { setActionError('Decision remarks must contain at least 5 characters'); return }
    const actionLabel = { approve: 'approve', reject: 'reject', suspend: 'suspend', restore: 'restore' }[action]
    if (!window.confirm(`Confirm that you want to ${actionLabel} ${ngo.organizationName}? This decision will be audited and the NGO will be notified.`)) return
    clearMessages(); setActiveAction(action)
    try {
      const result = action === 'approve' ? await approveAdminNgo(ngoId)
        : action === 'reject' ? await rejectAdminNgo(ngoId, remarks)
          : action === 'suspend' ? await suspendAdminNgo(ngoId, remarks)
            : await restoreAdminNgo(ngoId, remarks)
      setNgo((current) => ({ ...current, ...result.data.ngo }))
      setDecisionRemarks(''); setSuccessMessage(result.message)
    } catch (error) { setActionError(error.status ? error.message : 'Cannot connect to the server') }
    finally { setActiveAction('') }
  }

  if (isLoading) return <main className="admin-ngo-main"><div className="admin-loading" role="status">Loading NGO application…</div></main>
  if (loadError || !ngo) return <main><section className="admin-ngo-shell"><p className="admin-message admin-message--error" role="alert">{loadError || 'NGO application not found'}</p><Link to="/admin/ngos">← Back to applications</Link></section></main>

  const approvedDocuments = ngo.documents.filter((document) => document.reviewStatus === 'APPROVED').length
  const mayReviewDocuments = ngo.verificationStatus === 'PENDING'

  return (
    <main className="admin-ngo-main">
      <section className="admin-ngo-shell admin-review-shell" aria-labelledby="ngo-review-heading">
        <Link className="admin-back-link" to="/admin/ngos">← Back to NGO applications</Link>
        <header className="admin-page-heading admin-review-heading"><div><p className="admin-eyebrow">Secure verification workspace</p><h1 id="ngo-review-heading">{ngo.organizationName}</h1><p>{ngo.registrationNumber} · Applied {formatDate(ngo.createdAt)}</p></div><div className="admin-review-summary"><span className={`admin-status admin-status--${ngo.verificationStatus.toLowerCase()}`}>{formatLabel(ngo.verificationStatus)}</span><strong>{approvedDocuments}/{ngo.documents.length} documents approved</strong></div></header>
        {successMessage && <p className="admin-message admin-message--success" role="status">{successMessage}</p>}
        {actionError && <p className="admin-message admin-message--error" role="alert">{actionError}</p>}

        <div className="admin-review-workbench">
          <div className="admin-review-data">
            <section className="admin-detail-section"><div className="admin-section-heading"><div><p className="admin-eyebrow">Applicant record</p><h2>Organization and contact</h2></div></div><dl className="admin-detail-grid"><div><dt>Category</dt><dd>{formatLabel(ngo.category)}</dd></div><div><dt>Year established</dt><dd>{ngo.yearEstablished || 'Not provided'}</dd></div><div><dt>Contact person</dt><dd>{ngo.user.name}</dd></div><div><dt>Account</dt><dd>{formatLabel(ngo.user.accountStatus)}</dd></div><div><dt>Email</dt><dd>{ngo.user.email}</dd></div><div><dt>Phone</dt><dd>{ngo.user.phone}</dd></div><div><dt>Location</dt><dd>{ngo.city}, {ngo.state}</dd></div><div><dt>Email verified</dt><dd>{ngo.user.emailVerified ? 'Yes' : 'No'}</dd></div><div className="admin-detail-full"><dt>Address</dt><dd>{ngo.address}</dd></div><div className="admin-detail-full"><dt>Description</dt><dd>{ngo.description || 'Not provided'}</dd></div><div className="admin-detail-full"><dt>Website</dt><dd>{ngo.websiteUrl ? <a href={ngo.websiteUrl} target="_blank" rel="noreferrer">{ngo.websiteUrl}</a> : 'Not provided'}</dd></div></dl></section>

            <section className="admin-detail-section"><div className="admin-section-heading"><div><p className="admin-eyebrow">Private evidence</p><h2>Uploaded documents</h2></div><span>{ngo.documents.length} files</span></div>{ngo.documents.length === 0 ? <p>No verification documents uploaded.</p> : <div className="admin-document-selector">{ngo.documents.map((document) => <button className={selectedDocumentId === document.id ? 'is-selected' : ''} type="button" key={document.id} onClick={() => { setSelectedDocumentId(document.id); setDocumentRemarks('') }}><span><strong>{formatLabel(document.documentType)}</strong><small>{document.originalFileName}</small></span><i className={`admin-status admin-status--${document.reviewStatus.toLowerCase()}`}>{formatLabel(document.reviewStatus)}</i></button>)}</div>}</section>

            <section className="admin-decision-panel"><p className="admin-eyebrow">Final decision</p><h2>Verification control</h2>{ngo.verificationRemarks && <p className="admin-review-remarks">Previous remarks: {ngo.verificationRemarks}</p>}{ngo.verificationStatus === 'PENDING' && <p>Approval requires an approved registration certificate and approval of every uploaded document.</p>}{['PENDING', 'APPROVED', 'SUSPENDED'].includes(ngo.verificationStatus) && <><label htmlFor="ngo-decision-remarks">Decision remarks {ngo.verificationStatus === 'PENDING' ? '(required for rejection)' : '(required)'}</label><textarea id="ngo-decision-remarks" rows="4" maxLength="1000" value={decisionRemarks} onChange={(event) => setDecisionRemarks(event.target.value)} placeholder="Record the evidence and reasoning for this decision" /><div className="admin-decision-actions">{ngo.verificationStatus === 'PENDING' && <><button type="button" disabled={isWorking} onClick={() => runNgoDecision('approve')}>{activeAction === 'approve' ? 'Approving…' : 'Approve NGO'}</button><button className="admin-danger-button" type="button" disabled={isWorking} onClick={() => runNgoDecision('reject')}>{activeAction === 'reject' ? 'Rejecting…' : 'Reject application'}</button></>}{ngo.verificationStatus === 'APPROVED' && <button className="admin-danger-button" type="button" disabled={isWorking} onClick={() => runNgoDecision('suspend')}>{activeAction === 'suspend' ? 'Suspending…' : 'Suspend verification'}</button>}{ngo.verificationStatus === 'SUSPENDED' && <button type="button" disabled={isWorking} onClick={() => runNgoDecision('restore')}>{activeAction === 'restore' ? 'Restoring…' : 'Restore verification'}</button>}</div></>}</section>

            <section className="admin-detail-section"><div className="admin-section-heading"><div><p className="admin-eyebrow">Audit history</p><h2>Verification decisions</h2></div></div>{ngo.verificationHistory.length === 0 ? <p>No final verification decision recorded yet.</p> : <ol className="admin-history-list">{ngo.verificationHistory.map((entry) => <li key={entry.id}><span /><div><strong>{formatLabel(entry.action)}</strong><p>{entry.reason || 'No remarks required'}</p><small>{entry.admin.name} · {formatDate(entry.createdAt)}</small></div></li>)}</ol>}</section>
          </div>

          <aside className="admin-document-preview" aria-labelledby="document-preview-heading">
            <div className="admin-document-preview-header"><div><p className="admin-eyebrow">Side-by-side evidence</p><h2 id="document-preview-heading">{selectedDocument ? formatLabel(selectedDocument.documentType) : 'Document preview'}</h2></div>{selectedDocument && <a href={getAdminNgoDocumentUrl(ngo.id, selectedDocument.id)} target="_blank" rel="noreferrer">Open separately ↗</a>}</div>
            {!selectedDocument ? <div className="admin-preview-empty">Select a document to inspect it securely.</div> : <><div className="admin-private-notice">Private Admin-only document · never shown in the public NGO directory</div><iframe src={getAdminNgoDocumentUrl(ngo.id, selectedDocument.id)} title={`${formatLabel(selectedDocument.documentType)} preview`} /><dl className="admin-preview-meta"><div><dt>File</dt><dd>{selectedDocument.originalFileName}</dd></div><div><dt>Uploaded</dt><dd>{formatDate(selectedDocument.uploadedAt)}</dd></div><div><dt>Type</dt><dd>{selectedDocument.mimeType}</dd></div><div><dt>Review</dt><dd>{formatLabel(selectedDocument.reviewStatus)}</dd></div></dl>{selectedDocument.reviewRemarks && <p className="admin-review-remarks">Review remarks: {selectedDocument.reviewRemarks}</p>}{mayReviewDocuments && selectedDocument.reviewStatus === 'PENDING' && <div className="admin-document-actions"><label htmlFor="document-rejection-remarks">Rejection remarks</label><textarea id="document-rejection-remarks" rows="3" maxLength="1000" value={documentRemarks} onChange={(event) => setDocumentRemarks(event.target.value)} placeholder="Required only when rejecting this file" /><div className="admin-decision-actions"><button type="button" disabled={isWorking} onClick={handleDocumentApproval}>{activeAction === 'approve-document' ? 'Approving…' : 'Approve document'}</button><button className="admin-danger-button" type="button" disabled={isWorking} onClick={handleDocumentRejection}>{activeAction === 'reject-document' ? 'Rejecting…' : 'Reject document'}</button></div></div>}</>}
          </aside>
        </div>
      </section>
    </main>
  )
}

export default AdminNgoDetailsPage
