import { API_BASE_URL } from '../config/api'

async function sendAuthRequest(path, requestData, failureMessage) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(requestData),
  })

  const responseData = await response.json()

  if (!response.ok) {
    const error = new Error(responseData.message || failureMessage)

    error.status = response.status
    error.details = responseData.errors || []

    throw error
  }

  return responseData
}

function registerDonor(donorData) {
  return sendAuthRequest(
    '/api/auth/register/donor',
    donorData,
    'Donor registration failed',
  )
}

function registerNgo(ngoData) {
  return sendAuthRequest(
    '/api/auth/register/ngo',
    ngoData,
    'NGO registration failed',
  )
}

function login(loginData) {
  return sendAuthRequest('/api/auth/login', loginData, 'Login failed')
}

async function getCurrentUser() {
  const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
    credentials: 'include',
  })

  const responseData = await response.json()

  if (!response.ok) {
    const error = new Error(
      responseData.message || 'Could not retrieve current user',
    )

    error.status = response.status

    throw error
  }

  return responseData
}

function logout() {
  return sendAuthRequest('/api/auth/logout', {}, 'Logout failed')
}

export { registerDonor, registerNgo, login, getCurrentUser, logout }
