import { API_BASE_URL } from '../config/api'

async function parseAdminNgoResponse(response, failureMessage) {
  const responseData = await response.json()

  if (!response.ok) {
    const error = new Error(responseData.message || failureMessage)

    error.status = response.status
    error.details = responseData.errors || []

    throw error
  }

  return responseData
}

async function getAdminNgos({ status, category = '', state = '', dateFrom = '', dateTo = '', search = '', page = 1, limit = 20 }) {
  const query = new URLSearchParams({
    status,
    page: String(page),
    limit: String(limit),
  })

  if (search.trim()) {
    query.set('search', search.trim())
  }

  Object.entries({ category, state, dateFrom, dateTo }).forEach(([key, value]) => {
    if (value.trim()) query.set(key, value.trim())
  })

  const response = await fetch(
    `${API_BASE_URL}/api/admin/ngos?${query.toString()}`,
    {
      credentials: 'include',
    },
  )

  return parseAdminNgoResponse(response, 'Could not retrieve NGO applications')
}

async function getAdminNgoDetails(ngoId) {
  const response = await fetch(`${API_BASE_URL}/api/admin/ngos/${ngoId}`, {
    credentials: 'include',
  })

  return parseAdminNgoResponse(response, 'Could not retrieve NGO details')
}

function getAdminNgoDocumentUrl(ngoId, documentId) {
  return `${API_BASE_URL}/api/admin/ngos/${ngoId}/documents/${documentId}/file`
}

async function sendAdminNgoRequest(path, method, body, failureMessage) {
  const requestOptions = {
    method,
    credentials: 'include',
  }

  if (body) {
    requestOptions.headers = {
      'Content-Type': 'application/json',
    }
    requestOptions.body = JSON.stringify(body)
  }

  const response = await fetch(`${API_BASE_URL}${path}`, requestOptions)

  return parseAdminNgoResponse(response, failureMessage)
}

function approveAdminNgoDocument(ngoId, documentId) {
  return sendAdminNgoRequest(
    `/api/admin/ngos/${ngoId}/documents/${documentId}/approve`,
    'PATCH',
    null,
    'Could not approve NGO document',
  )
}

function rejectAdminNgoDocument(ngoId, documentId, remarks) {
  return sendAdminNgoRequest(
    `/api/admin/ngos/${ngoId}/documents/${documentId}/reject`,
    'PATCH',
    { remarks },
    'Could not reject NGO document',
  )
}

function approveAdminNgo(ngoId) {
  return sendAdminNgoRequest(
    `/api/admin/ngos/${ngoId}/approve`,
    'PATCH',
    null,
    'Could not approve NGO verification',
  )
}

function rejectAdminNgo(ngoId, remarks) {
  return sendAdminNgoRequest(
    `/api/admin/ngos/${ngoId}/reject`,
    'PATCH',
    { remarks },
    'Could not reject NGO verification',
  )
}

function suspendAdminNgo(ngoId, remarks) {
  return sendAdminNgoRequest(
    `/api/admin/ngos/${ngoId}/suspend`,
    'PATCH',
    { remarks },
    'Could not suspend NGO verification',
  )
}

function restoreAdminNgo(ngoId, remarks) {
  return sendAdminNgoRequest(
    `/api/admin/ngos/${ngoId}/restore`,
    'PATCH',
    { remarks },
    'Could not restore NGO verification',
  )
}

export {
  approveAdminNgo,
  approveAdminNgoDocument,
  getAdminNgoDetails,
  getAdminNgoDocumentUrl,
  getAdminNgos,
  rejectAdminNgo,
  rejectAdminNgoDocument,
  restoreAdminNgo,
  suspendAdminNgo,
}
