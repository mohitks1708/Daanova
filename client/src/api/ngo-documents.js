import { API_BASE_URL } from '../config/api'

async function parseDocumentResponse(response, failureMessage) {
  const responseData = await response.json()

  if (!response.ok) {
    const error = new Error(responseData.message || failureMessage)

    error.status = response.status
    error.details = responseData.errors || []

    throw error
  }

  return responseData
}

async function getNgoDocuments() {
  const response = await fetch(`${API_BASE_URL}/api/ngo/documents`, {
    credentials: 'include',
  })

  return parseDocumentResponse(response, 'Could not retrieve NGO documents')
}

async function uploadNgoDocument(documentType, file) {
  const formData = new FormData()

  formData.append('documentType', documentType)
  formData.append('document', file)

  const response = await fetch(`${API_BASE_URL}/api/ngo/documents`, {
    method: 'POST',
    credentials: 'include',
    body: formData,
  })

  return parseDocumentResponse(response, 'NGO document upload failed')
}

export { getNgoDocuments, uploadNgoDocument }
