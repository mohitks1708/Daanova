import { API_BASE_URL } from '../config/api'

async function parseNotificationResponse(response, failureMessage) {
  const responseData = await response.json()

  if (!response.ok) {
    const error = new Error(responseData.message || failureMessage)

    error.status = response.status
    error.details = responseData.errors || []

    throw error
  }

  return responseData
}

async function getNotifications({ unreadOnly = false, page = 1, limit = 20 } = {}) {
  const query = new URLSearchParams({
    unreadOnly: String(unreadOnly),
    page: String(page),
    limit: String(limit),
  })
  const response = await fetch(
    `${API_BASE_URL}/api/notifications?${query.toString()}`,
    {
      credentials: 'include',
    },
  )

  return parseNotificationResponse(response, 'Could not retrieve notifications')
}

async function markNotificationAsRead(notificationId) {
  const response = await fetch(
    `${API_BASE_URL}/api/notifications/${notificationId}/read`,
    {
      method: 'PATCH',
      credentials: 'include',
    },
  )

  return parseNotificationResponse(response, 'Could not mark notification as read')
}

async function markAllNotificationsAsRead() {
  const response = await fetch(`${API_BASE_URL}/api/notifications/read-all`, {
    method: 'PATCH',
    credentials: 'include',
  })

  return parseNotificationResponse(
    response,
    'Could not mark all notifications as read',
  )
}

export {
  getNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
}
