import { API_BASE_URL } from '../config/api'

async function parseRequirementResponse(response, failureMessage) {
  const responseData = await response.json()

  if (!response.ok) {
    const error = new Error(responseData.message || failureMessage)

    error.status = response.status
    error.details = responseData.errors || []

    throw error
  }

  return responseData
}

async function getNgoRequirements({ status = '', search = '', sort = 'NEWEST', page = 1, limit = 20 } = {}) {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    sort,
  })

  if (status) {
    query.set('status', status)
  }

  if (search) {
    query.set('search', search)
  }

  const response = await fetch(
    `${API_BASE_URL}/api/ngo/requirements?${query.toString()}`,
    {
      credentials: 'include',
    },
  )

  return parseRequirementResponse(
    response,
    'Could not retrieve donation requirements',
  )
}

function getNgoRequirement(requirementId) {
  return sendRequirementRequest(
    `/api/ngo/requirements/${requirementId}`,
    'GET',
    null,
    'Could not retrieve donation requirement',
  )
}

async function sendRequirementRequest(path, method, body, failureMessage) {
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

  return parseRequirementResponse(response, failureMessage)
}

function createNgoRequirement(requirementData) {
  return sendRequirementRequest(
    '/api/ngo/requirements',
    'POST',
    requirementData,
    'Could not create donation requirement',
  )
}

function updateNgoRequirement(requirementId, requirementData) {
  return sendRequirementRequest(
    `/api/ngo/requirements/${requirementId}`,
    'PATCH',
    requirementData,
    'Could not update donation requirement',
  )
}

function closeNgoRequirement(requirementId) {
  return sendRequirementRequest(
    `/api/ngo/requirements/${requirementId}/close`,
    'PATCH',
    null,
    'Could not close donation requirement',
  )
}

export {
  closeNgoRequirement,
  createNgoRequirement,
  getNgoRequirement,
  getNgoRequirements,
  updateNgoRequirement,
}
