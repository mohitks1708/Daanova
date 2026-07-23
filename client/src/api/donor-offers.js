import { API_BASE_URL } from '../config/api'

async function parseDonorOfferResponse(response, failureMessage) {
  const responseData = await response.json()

  if (!response.ok) {
    const error = new Error(responseData.message || failureMessage)

    error.status = response.status
    error.details = responseData.errors || []

    throw error
  }

  return responseData
}

async function sendDonorOfferRequest(path, method, body, failureMessage) {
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

  return parseDonorOfferResponse(response, failureMessage)
}

function createDonorOffer(offerData) {
  return sendDonorOfferRequest(
    '/api/donor/offers',
    'POST',
    offerData,
    'Could not submit donation offer',
  )
}

async function getDonorOffers({ status = '', search = '', sort = 'NEWEST', page = 1, limit = 20 } = {}) {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    sort,
  })

  if (status) {
    query.set('status', status)
  }

  if (search.trim()) {
    query.set('search', search.trim())
  }

  const response = await fetch(
    `${API_BASE_URL}/api/donor/offers?${query.toString()}`,
    {
      credentials: 'include',
    },
  )

  return parseDonorOfferResponse(response, 'Could not retrieve donation offers')
}

async function getDonorOffer(offerId) {
  const response = await fetch(`${API_BASE_URL}/api/donor/offers/${offerId}`, {
    credentials: 'include',
  })

  return parseDonorOfferResponse(response, 'Could not retrieve donation details')
}

function cancelDonorOffer(offerId) {
  return sendDonorOfferRequest(
    `/api/donor/offers/${offerId}/cancel`,
    'PATCH',
    null,
    'Could not cancel donation offer',
  )
}

export { cancelDonorOffer, createDonorOffer, getDonorOffer, getDonorOffers }
