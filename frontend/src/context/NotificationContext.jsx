import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getNotifications, getUnreadNotificationCount } from '../services/api.js'
import { useAuth } from './AuthContext.jsx'
import NotificationContext from './notificationContext.js'

export function NotificationProvider({ children }) {
  const { isAuthenticated, user } = useAuth()
  const identity = user?.id || user?.email || null
  const [unreadState, setUnreadState] = useState({ identity: null, count: 0 })
  const [pageState, setPageState] = useState({ identity: null, items: [], currentPage: 0, totalPages: 0, totalItems: 0 })
  const requestSequence = useRef(0)
  const listRequestSequence = useRef(0)
  const initialLoadIdentity = useRef({ identity: null, loaded: false })
  const unreadCount = isAuthenticated && unreadState.identity === identity ? unreadState.count : 0
  const pageData = useMemo(() => isAuthenticated && pageState.identity === identity
    ? pageState
    : { identity, items: [], currentPage: 0, totalPages: 0, totalItems: 0 }, [identity, isAuthenticated, pageState])

  const setUnreadCount = useCallback((value) => {
    const nextCount = typeof value === 'function' ? value(unreadCount) : value
    const count = Number(nextCount)
    setUnreadState({ identity, count: Number.isFinite(count) && count > 0 ? count : 0 })
  }, [identity, unreadCount])

  const refreshUnreadCount = useCallback(async () => {
    if (!isAuthenticated) {
      return 0
    }

    const sequence = ++requestSequence.current
    const response = await getUnreadNotificationCount()
    const count = Number(response?.unreadCount)
    const normalizedCount = Number.isFinite(count) && count > 0 ? count : 0
    if (sequence === requestSequence.current) setUnreadState({ identity, count: normalizedCount })
    return normalizedCount
  }, [identity, isAuthenticated])

  const loadNotifications = useCallback(async (page = 0, size = 20) => {
    if (!isAuthenticated) return null
    const sequence = ++listRequestSequence.current
    const result = await getNotifications(page, size)
    if (sequence === listRequestSequence.current) {
      setPageState({
        identity,
        items: Array.isArray(result?.items) ? result.items : [],
        currentPage: Number.isInteger(result?.currentPage) && result.currentPage >= 0 ? result.currentPage : page,
        totalPages: Number.isInteger(result?.totalPages) && result.totalPages > 0 ? result.totalPages : 0,
        totalItems: Number.isFinite(Number(result?.totalItems)) ? Number(result.totalItems) : 0,
      })
    }
    return result
  }, [identity, isAuthenticated])

  const setNotifications = useCallback((updater) => {
    setPageState((state) => {
      const current = state.identity === identity ? state : pageData
      const items = typeof updater === 'function' ? updater(current.items) : updater
      return { ...current, identity, items: Array.isArray(items) ? items : [] }
    })
  }, [identity, pageData])

  useEffect(() => {
    if (!isAuthenticated) {
      requestSequence.current += 1
      listRequestSequence.current += 1
      initialLoadIdentity.current = { identity: null, loaded: false }
      return
    }
    if (initialLoadIdentity.current.loaded && initialLoadIdentity.current.identity === identity) return
    initialLoadIdentity.current = { identity, loaded: true }
    requestSequence.current += 1
    listRequestSequence.current += 1

    refreshUnreadCount().catch(() => {
      // The notification panel can retry when opened; a badge failure should not interrupt navigation.
    })
    loadNotifications(0).catch(() => {
      // The notification panel shows a retry action if its initial page could not be loaded.
    })
  }, [identity, isAuthenticated, loadNotifications, refreshUnreadCount])

  const value = useMemo(() => ({
    unreadCount,
    setUnreadCount,
    refreshUnreadCount,
    notifications: pageData.items,
    page: pageData.currentPage,
    totalPages: pageData.totalPages,
    totalItems: pageData.totalItems,
    loadNotifications,
    setNotifications,
  }), [unreadCount, setUnreadCount, refreshUnreadCount, pageData, loadNotifications, setNotifications])
  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>
}
