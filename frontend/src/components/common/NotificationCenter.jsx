import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, Check, ChevronLeft, ChevronRight, CircleCheck, CircleX, LoaderCircle, X } from 'lucide-react'
import { getUnreadNotificationCount, markAllNotificationsAsRead, markNotificationAsRead } from '../../services/api.js'
import { useNotifications } from '../../context/useNotifications.js'

function formatTimestamp(value) {
  if (!value) return 'Date unavailable'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date unavailable'

  const elapsed = Date.now() - date.getTime()
  if (elapsed >= 0 && elapsed < 60_000) return 'Just now'
  if (elapsed >= 60_000 && elapsed < 3_600_000) return `${Math.floor(elapsed / 60_000)}m ago`
  if (elapsed >= 3_600_000 && elapsed < 86_400_000) return `${Math.floor(elapsed / 3_600_000)}h ago`
  if (elapsed >= 86_400_000 && elapsed < 604_800_000) return `${Math.floor(elapsed / 86_400_000)}d ago`
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function NotificationCenter() {
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isMarkingAll, setIsMarkingAll] = useState(false)
  const [markingId, setMarkingId] = useState(null)
  const [error, setError] = useState('')
  const panelRef = useRef(null)
  const requestSequence = useRef(0)
  const actionLock = useRef(false)
  const navigate = useNavigate()
  const { unreadCount, setUnreadCount, refreshUnreadCount, notifications, page, totalPages, loadNotifications, setNotifications } = useNotifications()

  async function loadPage(nextPage = 0) {
    const sequence = ++requestSequence.current
    setIsLoading(true)
    setError('')
    try {
      const [, countResult] = await Promise.all([
        loadNotifications(nextPage, 20),
        getUnreadNotificationCount(),
      ])
      if (sequence !== requestSequence.current) return
      const count = Number(countResult?.unreadCount)
      setUnreadCount(Number.isFinite(count) && count > 0 ? count : 0)
    } catch (loadError) {
      if (sequence === requestSequence.current) setError(loadError.message || 'Notifications could not be loaded. Please try again.')
    } finally {
      if (sequence === requestSequence.current) setIsLoading(false)
    }
  }

  function togglePanel() {
    if (isOpen) {
      setIsOpen(false)
      return
    }
    setIsOpen(true)
    loadPage(0)
  }

  useEffect(() => {
    if (!isOpen) return undefined

    function handlePointerDown(event) {
      if (!panelRef.current?.contains(event.target)) setIsOpen(false)
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') setIsOpen(false)
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  async function handleMarkAllRead() {
    if (isMarkingAll || actionLock.current || unreadCount === 0) return
    setIsMarkingAll(true)
    setError('')
    try {
      await markAllNotificationsAsRead()
      setNotifications((items) => items.map((item) => ({ ...item, read: true, readAt: item.readAt || new Date().toISOString() })))
      setUnreadCount(0)
      loadNotifications(page).catch(() => {})
      refreshUnreadCount().catch(() => {})
    } catch (markError) {
      setError(markError.message || 'Notifications could not be marked as read. Please try again.')
    } finally {
      setIsMarkingAll(false)
    }
  }

  async function handleNotificationClick(notification) {
    if (actionLock.current || isMarkingAll) return
    const notificationId = notification?.id
    if (!notification?.read && notificationId) {
      actionLock.current = true
      setMarkingId(notificationId)
      setError('')
      try {
        const updated = await markNotificationAsRead(notificationId)
        setNotifications((items) => items.map((item) => item.id === notificationId ? { ...item, ...updated, read: true } : item))
        setUnreadCount((count) => Math.max(0, count - 1))
        loadNotifications(page).catch(() => {})
        refreshUnreadCount().catch(() => {})
      } catch (markError) {
        setError(markError.message || 'This notification could not be marked as read. Please try again.')
        return
      } finally {
        actionLock.current = false
        setMarkingId(null)
      }
    }

    setIsOpen(false)
    if (notification?.type === 'EQUIPMENT_REMOVED') {
      navigate('/my-listings')
    } else if (notification?.relatedEquipmentId) {
      navigate(`/equipment/${encodeURIComponent(notification.relatedEquipmentId)}`)
    }
  }

  const visibleCount = unreadCount > 99 ? '99+' : unreadCount

  return (
    <div className="notification-center" ref={panelRef}>
      <button
        className={`notification-bell${isOpen ? ' is-active' : ''}`}
        type="button"
        onClick={togglePanel}
        aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications'}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
      >
        <Bell size={19} strokeWidth={1.8} />
        {unreadCount > 0 && <span className="notification-count" aria-hidden="true">{visibleCount}</span>}
      </button>

      {isOpen && (
        <section className="notification-panel" role="dialog" aria-label="Notifications">
          <header className="notification-panel-header">
            <div>
              <p className="notification-eyebrow">Your updates</p>
              <h2>Notifications</h2>
              <span className="notification-unread-summary">{unreadCount} unread</span>
            </div>
            <div className="notification-panel-actions">
              <button className="notification-mark-all" type="button" onClick={handleMarkAllRead} disabled={isMarkingAll || Boolean(markingId) || unreadCount === 0}>
                {isMarkingAll ? <LoaderCircle className="notification-spinner" size={14} /> : <Check size={14} />}
                <span>{isMarkingAll ? 'Updating' : 'Mark all read'}</span>
              </button>
              <button className="notification-close" type="button" aria-label="Close notifications" onClick={() => setIsOpen(false)}><X size={17} /></button>
            </div>
          </header>

          {error && <div className="notification-error" role="alert"><span>{error}</span><button type="button" onClick={() => loadPage(page)}>Retry</button></div>}

          {isLoading ? (
            <div className="notification-state" role="status"><LoaderCircle className="notification-spinner" size={21} /><span>Loading notifications...</span></div>
          ) : notifications.length === 0 && !error ? (
            <div className="notification-state notification-empty"><span className="notification-empty-icon"><Bell size={20} /></span><strong>You’re all caught up</strong><span>Updates about your equipment will appear here.</span></div>
          ) : (
            <div className="notification-list" aria-live="polite">
              {notifications.map((notification) => {
                const approved = notification?.type === 'EQUIPMENT_APPROVED'
                const rejected = notification?.type === 'EQUIPMENT_REJECTED'
                const removed = notification?.type === 'EQUIPMENT_REMOVED'
                const Icon = approved ? CircleCheck : (rejected || removed) ? CircleX : Bell
                const title = notification?.title || (approved ? 'Equipment approved' : rejected ? 'Equipment needs changes' : removed ? 'Equipment Listing Removed' : 'Smart CHC update')
                const message = notification?.message || 'There are no additional details for this notification.'
                return (
                  <button
                    className={`notification-item${notification?.read ? ' is-read' : ' is-unread'}${approved ? ' is-approved' : (rejected || removed) ? ' is-rejected' : ''}`}
                    type="button"
                    key={notification?.id || `${title}-${notification?.createdAt || ''}`}
                    onClick={() => handleNotificationClick(notification)}
                    disabled={isMarkingAll || markingId === notification?.id}
                  >
                    <span className="notification-type-icon"><Icon size={18} strokeWidth={1.9} /></span>
                    <span className="notification-item-copy">
                      <span className="notification-item-top"><strong>{title}</strong>{!notification?.read && <span className="notification-unread-dot" aria-label="Unread" />}</span>
                      <span className="notification-item-message">{message}</span>
                      <span className="notification-item-time">{formatTimestamp(notification?.createdAt)}</span>
                    </span>
                    {markingId === notification?.id && <LoaderCircle className="notification-item-spinner notification-spinner" size={15} aria-label="Updating notification" />}
                  </button>
                )
              })}
            </div>
          )}

          {!isLoading && totalPages > 1 && (
            <footer className="notification-pagination">
              <button type="button" aria-label="Previous notifications page" onClick={() => loadPage(page - 1)} disabled={page <= 0}><ChevronLeft size={16} /> Previous</button>
              <span>Page {page + 1} of {totalPages}</span>
              <button type="button" aria-label="Next notifications page" onClick={() => loadPage(page + 1)} disabled={page + 1 >= totalPages}>Next <ChevronRight size={16} /></button>
            </footer>
          )}
        </section>
      )}
    </div>
  )
}

export default NotificationCenter
