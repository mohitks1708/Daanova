import { API_BASE_URL } from '../config/api'

async function parseNgoOfferResponse(response, failureMessage) {
  const responseData = await response.json()

  if (!response.ok) {
    const error = new Error(responseData.message || failureMessage)

    error.status = response.status
    error.details = responseData.errors || []

    throw error
  }

  return responseData
}

async function getNgoOffers({
  requirementId = '',
  status = '',
  page = 1,
  limit = 20,
} = {}) {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  })

  if (requirementId.trim()) {
    query.set('requirementId', requirementId.trim())
  }

  if (status) {
    query.set('status', status)
  }

  const response = await fetch(
    `${API_BASE_URL}/api/ngo/offers?${query.toString()}`,
    {
      credentials: 'include',
    },
  )

  return parseNgoOfferResponse(response, 'Could not retrieve donation offers')
}

async function sendNgoOfferAction(path, body, failureMessage) {
  const requestOptions = {
    method: 'PATCH',
    credentials: 'include',
  }

  if (body) {
    requestOptions.headers = {
      'Content-Type': 'application/json',
    }
    requestOptions.body = JSON.stringify(body)
  }

  const response = await fetch(`${API_BASE_URL}${path}`, requestOptions)

  return parseNgoOfferResponse(response, failureMessage)
}

function acceptNgoOffer(offerId, remarks) {
  return sendNgoOfferAction(
    `/api/ngo/offers/${offerId}/accept`,
    remarks ? { remarks } : {},
    'Could not accept donation offer',
  )
}

function rejectNgoOffer(offerId, remarks) {
  return sendNgoOfferAction(
    `/api/ngo/offers/${offerId}/reject`,
    { remarks },
    'Could not reject donation offer',
  )
}

function markNgoOfferInProgress(offerId) {
  return sendNgoOfferAction(
    `/api/ngo/offers/${offerId}/in-progress`,
    null,
    'Could not start donation delivery',
  )
}

function confirmNgoOfferReceived(offerId) {
  return sendNgoOfferAction(
    `/api/ngo/offers/${offerId}/received`,
    null,
    'Could not confirm donation receipt',
  )
}

export {
  acceptNgoOffer,
  confirmNgoOfferReceived,
  getNgoOffers,
  markNgoOfferInProgress,
  rejectNgoOffer,
}
