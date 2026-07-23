import { API_BASE_URL } from '../config/api'

async function parseAdminResponse(response, failureMessage) {
  const responseData = await response.json()

  if (!response.ok) {
    const error = new Error(responseData.message || failureMessage)

    error.status = response.status
    error.details = responseData.errors || []

    throw error
  }

  return responseData
}

async function getAdminDashboard() {
  const response = await fetch(`${API_BASE_URL}/api/admin/dashboard`, {
    credentials: 'include',
  })

  return parseAdminResponse(response, 'Could not retrieve Admin dashboard')
}

function addOptionalQuery(query, values) {
  Object.entries(values).forEach(([key, value]) => {
    if (value?.trim()) {
      query.set(key, value.trim())
    }
  })
}

async function getAdminUsers({
  role = '',
  accountStatus = '',
  search = '',
  page = 1,
  limit = 20,
} = {}) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) })

  addOptionalQuery(query, { role, accountStatus, search })

  const response = await fetch(
    `${API_BASE_URL}/api/admin/users?${query.toString()}`,
    { credentials: 'include' },
  )

  return parseAdminResponse(response, 'Could not retrieve users')
}

async function getAdminUser(userId) {
  const response = await fetch(`${API_BASE_URL}/api/admin/users/${userId}`, {
    credentials: 'include',
  })

  return parseAdminResponse(response, 'Could not retrieve user details')
}

async function sendAdminAction(path, reason, failureMessage) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
  })

  return parseAdminResponse(response, failureMessage)
}

function suspendAdminUser(userId, reason) {
  return sendAdminAction(
    `/api/admin/users/${userId}/suspend`,
    reason,
    'Could not suspend user',
  )
}

function reactivateAdminUser(userId, reason) {
  return sendAdminAction(
    `/api/admin/users/${userId}/reactivate`,
    reason,
    'Could not reactivate user',
  )
}

async function getAdminRequirements({
  status = '',
  category = '',
  ngoId = '',
  search = '',
  page = 1,
  limit = 20,
} = {}) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) })

  addOptionalQuery(query, { status, category, ngoId, search })

  const response = await fetch(
    `${API_BASE_URL}/api/admin/requirements?${query.toString()}`,
    { credentials: 'include' },
  )

  return parseAdminResponse(response, 'Could not retrieve requirements')
}

async function getAdminRequirement(requirementId) {
  const response = await fetch(
    `${API_BASE_URL}/api/admin/requirements/${requirementId}`,
    { credentials: 'include' },
  )

  return parseAdminResponse(response, 'Could not retrieve requirement details')
}

function closeAdminRequirement(requirementId, reason) {
  return sendAdminAction(
    `/api/admin/requirements/${requirementId}/close`,
    reason,
    'Could not close requirement',
  )
}

export {
  closeAdminRequirement,
  getAdminDashboard,
  getAdminRequirement,
  getAdminRequirements,
  getAdminUser,
  getAdminUsers,
  reactivateAdminUser,
  suspendAdminUser,
}
