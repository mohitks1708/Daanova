import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import {
  getNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../api/notifications'
import './NotificationsPage.css'

function formatNotificationDate(dateValue) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(dateValue))
}

function notificationSymbol(type) {
  if (type === 'IMPACT_REPORT_PUBLISHED') return '✦'
  if (type === 'DONATION_STATUS_UPDATED') return '↗'
  if (type.startsWith('NGO_VERIFICATION')) return '✓'
  return '•'
}

function NotificationsPage({ onUnreadCountChange }) {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [activeAction, setActiveAction] = useState('')

  useEffect(() => {
    let isMounted = true

    async function loadNotifications() {
      setIsLoading(true)
      setLoadError('')

      try {
        const result = await getNotifications({ unreadOnly, page })

        if (isMounted) {
          setNotifications(result.data.notifications)
          setUnreadCount(result.data.unreadCount)
          setPagination(result.data.pagination)
          onUnreadCountChange(result.data.unreadCount)
        }
      } catch (error) {
        if (isMounted) {
          setLoadError(
            error.status ? error.message : 'Cannot connect to the Daanova server',
          )
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    loadNotifications()

    return () => {
      isMounted = false
    }
  }, [onUnreadCountChange, page, unreadOnly])

  function updateUnreadCount(nextCount) {
    setUnreadCount(nextCount)
    onUnreadCountChange(nextCount)
  }

  async function handleMarkAsRead(notificationId) {
    setActionError('')
    setActiveAction(notificationId)

    try {
      const result = await markNotificationAsRead(notificationId)

      if (unreadOnly) {
        setNotifications((currentNotifications) =>
          currentNotifications.filter(
            (notification) => notification.id !== notificationId,
          ),
        )
      } else {
        setNotifications((currentNotifications) =>
          currentNotifications.map((notification) =>
            notification.id === notificationId
              ? result.data.notification
              : notification,
          ),
        )
      }

      updateUnreadCount(Math.max(0, unreadCount - 1))
    } catch (error) {
      setActionError(error.status ? error.message : 'Cannot connect to the server')
    } finally {
      setActiveAction('')
    }
  }

  async function handleMarkAllAsRead() {
    setActionError('')
    setActiveAction('all')

    try {
      await markAllNotificationsAsRead()

      if (unreadOnly) {
        setNotifications([])
      } else {
        const readAt = new Date().toISOString()

        setNotifications((currentNotifications) =>
          currentNotifications.map((notification) => ({
            ...notification,
            isRead: true,
            readAt: notification.readAt || readAt,
          })),
        )
      }

      updateUnreadCount(0)
    } catch (error) {
      setActionError(error.status ? error.message : 'Cannot connect to the server')
    } finally {
      setActiveAction('')
    }
  }

  function handleFilterChange(event) {
    setPage(1)
    setUnreadOnly(event.target.value === 'unread')
  }

  return (
    <main className="notifications-main">
      <section className="notifications-shell" aria-labelledby="notifications-heading">
        <div className="notifications-heading">
          <div>
            <p className="notifications-eyebrow">Your activity centre</p>
            <h1 id="notifications-heading">Updates that matter</h1>
            <p>Follow donation progress, NGO responses, and published impact stories.</p>
          </div>
          <span className="unread-summary">
            {unreadCount} unread
          </span>
        </div>

        <div className="notification-toolbar">
          <div>
            <label htmlFor="notification-filter">Show</label>
            <select
              id="notification-filter"
              value={unreadOnly ? 'unread' : 'all'}
              onChange={handleFilterChange}
            >
              <option value="all">All notifications</option>
              <option value="unread">Unread only</option>
            </select>
          </div>
          <button
            type="button"
            disabled={unreadCount === 0 || Boolean(activeAction)}
            onClick={handleMarkAllAsRead}
          >
            {activeAction === 'all' ? 'Marking as read...' : 'Mark all as read'}
          </button>
        </div>

        {isLoading && <p role="status">Loading notifications...</p>}
        {loadError && (
          <p className="notification-message notification-message--error" role="alert">
            {loadError}
          </p>
        )}
        {actionError && (
          <p className="notification-message notification-message--error" role="alert">
            {actionError}
          </p>
        )}

        {!isLoading && !loadError && notifications.length === 0 && (
          <div className="notification-empty-state">
            <h2>No notifications found</h2>
            <p>
              {unreadOnly
                ? 'You have read all your notifications.'
                : 'Important account updates will appear here.'}
            </p>
          </div>
        )}

        {!isLoading && !loadError && notifications.length > 0 && (
          <div className="notification-list">
            {notifications.map((notification) => (
              <article
                className={`notification-card${notification.isRead ? '' : ' notification-card--unread'}`}
                key={notification.id}
              >
                <span className="notification-type-icon" aria-hidden="true">{notificationSymbol(notification.type)}</span>
                <div className="notification-card-content">
                <div className="notification-card-heading">
                  <div>
                    <h2>{notification.title}</h2>
                    <time dateTime={notification.createdAt}>
                      {formatNotificationDate(notification.createdAt)}
                    </time>
                  </div>
                  <span className={notification.isRead ? 'read-badge' : 'unread-badge'}>
                    {notification.isRead ? 'Read' : 'Unread'}
                  </span>
                </div>
                <p>{notification.message}</p>
                {notification.relatedNgo && (
                  <Link className="notification-context" to={`/ngos/${notification.relatedNgo.id}`}>View {notification.relatedNgo.organizationName} →</Link>
                )}
                {!notification.isRead && (
                  <button
                    type="button"
                    disabled={Boolean(activeAction)}
                    onClick={() => handleMarkAsRead(notification.id)}
                  >
                    {activeAction === notification.id
                      ? 'Marking as read...'
                      : 'Mark as read'}
                  </button>
                )}
                </div>
              </article>
            ))}
          </div>
        )}

        {pagination && pagination.totalPages > 1 && (
          <nav className="notification-pagination" aria-label="Notification pages">
            <button
              type="button"
              disabled={page === 1}
              onClick={() => setPage((currentPage) => currentPage - 1)}
            >
              Previous
            </button>
            <span>Page {page} of {pagination.totalPages}</span>
            <button
              type="button"
              disabled={page === pagination.totalPages}
              onClick={() => setPage((currentPage) => currentPage + 1)}
            >
              Next
            </button>
          </nav>
        )}
      </section>
    </main>
  )
}

export default NotificationsPage
