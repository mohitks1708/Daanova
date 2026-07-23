import { API_BASE_URL } from '../config/api'

async function parseImpactResponse(response, failureMessage) {
  const responseData = await response.json()

  if (!response.ok) {
    const error = new Error(responseData.message || failureMessage)

    error.status = response.status
    error.details = responseData.errors || []

    throw error
  }

  return responseData
}

async function sendJsonRequest(path, method, body, failureMessage) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })

  return parseImpactResponse(response, failureMessage)
}

function createImpactReport(offerId, reportData) {
  return sendJsonRequest(
    `/api/ngo/offers/${offerId}/impact-report`,
    'POST',
    reportData,
    'Could not create impact report',
  )
}

async function getNgoImpactReport(offerId) {
  const response = await fetch(
    `${API_BASE_URL}/api/ngo/offers/${offerId}/impact-report`,
    {
      credentials: 'include',
    },
  )

  return parseImpactResponse(response, 'Could not retrieve impact report')
}

function updateImpactReport(reportId, reportData) {
  return sendJsonRequest(
    `/api/ngo/impact-reports/${reportId}`,
    'PATCH',
    reportData,
    'Could not update impact report',
  )
}

async function uploadImpactEvidence(reportId, evidenceType, file) {
  const formData = new FormData()

  formData.append('evidenceType', evidenceType)
  formData.append('evidence', file)

  const response = await fetch(
    `${API_BASE_URL}/api/ngo/impact-reports/${reportId}/evidence`,
    {
      method: 'POST',
      credentials: 'include',
      body: formData,
    },
  )

  return parseImpactResponse(response, 'Could not upload impact evidence')
}

async function deleteImpactEvidence(reportId, evidenceId) {
  const response = await fetch(
    `${API_BASE_URL}/api/ngo/impact-reports/${reportId}/evidence/${evidenceId}`,
    {
      method: 'DELETE',
      credentials: 'include',
    },
  )

  return parseImpactResponse(response, 'Could not delete impact evidence')
}

async function publishImpactReport(reportId) {
  const response = await fetch(
    `${API_BASE_URL}/api/ngo/impact-reports/${reportId}/publish`,
    {
      method: 'PATCH',
      credentials: 'include',
    },
  )

  return parseImpactResponse(response, 'Could not publish impact report')
}

async function getDonorImpactReport(offerId) {
  const response = await fetch(
    `${API_BASE_URL}/api/donor/offers/${offerId}/impact-report`,
    {
      credentials: 'include',
    },
  )

  return parseImpactResponse(response, 'Could not retrieve impact report')
}

function getImpactEvidenceUrl(evidenceId) {
  return `${API_BASE_URL}/api/impact-evidence/${evidenceId}/file`
}

export {
  createImpactReport,
  deleteImpactEvidence,
  getDonorImpactReport,
  getImpactEvidenceUrl,
  getNgoImpactReport,
  publishImpactReport,
  updateImpactReport,
  uploadImpactEvidence,
}
