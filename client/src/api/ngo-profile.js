import { API_BASE_URL } from '../config/api'

async function getNgoProfile() {
  const response = await fetch(`${API_BASE_URL}/api/ngo/profile`, {
    credentials: 'include',
  })

  const responseData = await response.json()

  if (!response.ok) {
    const error = new Error(
      responseData.message || 'Could not retrieve NGO profile',
    )

    error.status = response.status

    throw error
  }

  return responseData
}

async function createNgoProfile(profileData) {
  const response = await fetch(`${API_BASE_URL}/api/ngo/profile`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(profileData),
  })

  const responseData = await response.json()

  if (!response.ok) {
    const error = new Error(
      responseData.message || 'NGO profile creation failed',
    )

    error.status = response.status
    error.details = responseData.errors || []

    throw error
  }

  return responseData
}

export { createNgoProfile, getNgoProfile }
