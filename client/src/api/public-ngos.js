import { API_BASE_URL } from '../config/api'

async function parseResponse(response, failureMessage) {
  const responseData = await response.json()

  if (!response.ok) {
    const error = new Error(responseData.message || failureMessage)
    error.status = response.status
    error.details = responseData.errors || []
    throw error
  }

  return responseData
}

async function getPublicNgos({ category = '', city = '', state = '', search = '', page = 1, limit = 12 } = {}) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) })
  Object.entries({ category, city, state, search }).forEach(([key, value]) => {
    if (value.trim()) query.set(key, value.trim())
  })

  const response = await fetch(`${API_BASE_URL}/api/ngos?${query.toString()}`)
  return parseResponse(response, 'Could not retrieve verified NGOs')
}

async function getPublicNgo(ngoId) {
  const response = await fetch(`${API_BASE_URL}/api/ngos/${ngoId}`)
  return parseResponse(response, 'Could not retrieve NGO profile')
}

async function getPublicPlatformStats() {
  const response = await fetch(`${API_BASE_URL}/api/ngos/stats`)
  return parseResponse(response, 'Could not retrieve platform statistics')
}

export { getPublicNgo, getPublicNgos, getPublicPlatformStats }
