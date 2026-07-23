import { API_BASE_URL } from '../config/api'

async function parsePublicRequirementResponse(response, failureMessage) {
  const responseData = await response.json()

  if (!response.ok) {
    const error = new Error(responseData.message || failureMessage)

    error.status = response.status
    error.details = responseData.errors || []

    throw error
  }

  return responseData
}

async function getPublicRequirements({
  category = '',
  urgency = '',
  city = '',
  state = '',
  search = '',
  page = 1,
  limit = 20,
} = {}) {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  })

  const optionalFilters = { category, urgency, city, state, search }

  Object.entries(optionalFilters).forEach(([key, value]) => {
    if (value.trim()) {
      query.set(key, value.trim())
    }
  })

  const response = await fetch(
    `${API_BASE_URL}/api/requirements?${query.toString()}`,
  )

  return parsePublicRequirementResponse(
    response,
    'Could not retrieve donation requirements',
  )
}

async function getPublicRequirement(requirementId) {
  const response = await fetch(
    `${API_BASE_URL}/api/requirements/${requirementId}`,
  )

  return parsePublicRequirementResponse(
    response,
    'Could not retrieve donation requirement',
  )
}

export { getPublicRequirement, getPublicRequirements }
