import { clearAuthSession, getAuthSession, notifyUnauthorized } from './authSession.js'

const DEFAULT_API_BASE_URL = 'http://localhost:8080/api'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL).replace(/\/+$/, '')

async function parseResponse(response) {
  const responseText = await response.text()
  if (!responseText) return null

  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('application/json') || contentType.includes('+json')) {
    try {
      return JSON.parse(responseText)
    } catch {
      throw new Error('The server returned an invalid JSON response.')
    }
  }

  return responseText
}

function getErrorMessage(data, status, statusText) {
  if (typeof data === 'string' && data.trim()) return data

  if (data && typeof data === 'object') {
    const message = data.message || data.error || data.detail || data.title
    if (typeof message === 'string' && message.trim()) return message
  }

  return `Request failed (${status}${statusText ? ` ${statusText}` : ''}).`
}

async function request(path, options = {}) {
  const { authenticated = true, headers: requestHeaders, ...fetchOptions } = options
  const headers = {
    Accept: 'application/json',
    ...requestHeaders,
  }
  const session = authenticated ? getAuthSession() : null

  if (session?.accessToken) {
    headers.Authorization = `${session.tokenType || 'Bearer'} ${session.accessToken}`
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...fetchOptions,
    headers,
  })
  if (response.status === 401 && session?.accessToken) {
    clearAuthSession()
    notifyUnauthorized()
  }

  const data = await parseResponse(response)

  if (!response.ok) {
    throw new ApiError(getErrorMessage(data, response.status, response.statusText), response.status, data)
  }

  return data
}

export class ApiError extends Error {
  constructor(message, status, responseData) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fields = responseData && typeof responseData === 'object' ? responseData.fields ?? {} : {}
  }
}

function postJson(path, body) {
  return request(path, {
    method: 'POST',
    authenticated: false,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

function toSearchParams(params = {}) {
  const searchParams = new URLSearchParams()

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue

    if (Array.isArray(value)) {
      for (const item of value) {
        if (item !== undefined && item !== null) searchParams.append(key, String(item))
      }
    } else {
      searchParams.set(key, String(value))
    }
  }

  return searchParams.toString()
}

export function getCategories() {
  return request('/categories', { authenticated: false })
}

export function getEquipment(params = {}) {
  const query = toSearchParams(params)
  return request(`/equipment${query ? `?${query}` : ''}`, { authenticated: false })
}

export function getEquipmentAvailability(id, startDate, endDate) {
  const query = toSearchParams({ startDate, endDate })
  return request(`/equipment/${encodeURIComponent(id)}/availability${query ? `?${query}` : ''}`, { authenticated: false })
}

export function createRentalRequest(payload) {
  return request('/rental-requests', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function getMyRentalRequests() {
  return request('/rental-requests/mine')
}

export function cancelRentalRequest(id) {
  return request(`/rental-requests/${encodeURIComponent(id)}/cancel`, { method: 'POST' })
}

export function getMyRentals() {
  return request('/rentals/mine')
}

export function getRentalById(id) {
  return request(`/rentals/${encodeURIComponent(id)}`)
}

export function recordRentalHandover(id, payload = {}) {
  return request(`/rentals/${encodeURIComponent(id)}/handover`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function recordRentalReturn(id, payload = {}) {
  return request(`/rentals/${encodeURIComponent(id)}/return`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function cancelRental(id, payload) {
  return request(`/rentals/${encodeURIComponent(id)}/cancel`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload ?? {}),
  })
}

export function getRentalExtensions(id) {
  return request(`/rentals/${encodeURIComponent(id)}/extensions`)
}

export function requestRentalExtension(id, payload) {
  return request(`/rentals/${encodeURIComponent(id)}/extensions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function getRentalConditionRecords(id) {
  return request(`/rentals/${encodeURIComponent(id)}/condition-records`)
}

export function getOwnerRentalRequests() {
  return request('/owner/rental-requests')
}

export function approveRentalRequest(id) {
  return request(`/rental-requests/${encodeURIComponent(id)}/approve`, { method: 'POST' })
}

export function rejectRentalRequest(id) {
  return request(`/rental-requests/${encodeURIComponent(id)}/reject`, { method: 'POST' })
}

export function getMyListings() {
  return request('/my-listings')
}

export function getAddresses() {
  return request('/addresses')
}

export function getNotifications(page = 0, size = 20) {
  const query = toSearchParams({ page, size })
  return request(`/notifications${query ? `?${query}` : ''}`)
}

export function getUnreadNotificationCount() {
  return request('/notifications/unread-count')
}

export function markNotificationAsRead(id) {
  return request(`/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' })
}

export function markAllNotificationsAsRead() {
  return request('/notifications/read-all', { method: 'PATCH' })
}

export function getPendingEquipment(page = 0, size = 20) {
  const query = toSearchParams({ page, size })
  return request(`/admin/equipment/pending${query ? `?${query}` : ''}`)
}

export function getAdminEquipment(status = '', page = 0, size = 20) {
  const params = { page, size }
  if (status) params.status = status
  const query = toSearchParams(params)
  return request(`/admin/equipment${query ? `?${query}` : ''}`)
}

export function moderateEquipment(id, decision) {
  return request(`/admin/equipment/${encodeURIComponent(id)}/moderation`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(decision),
  })
}

export function removeEquipmentListing(id, reason) {
  return request(`/admin/equipment/${encodeURIComponent(id)}/remove`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
  })
}

export function getEquipmentById(id) {
  return request(`/equipment/${encodeURIComponent(id)}`, { authenticated: false })
}

export function loginUser(credentials) {
  return postJson('/auth/login', credentials)
}

export function registerUser(registration) {
  return postJson('/auth/register', registration)
}

export function getCurrentUser() {
  return request('/auth/me')
}

export function createEquipment(payload) {
  return request('/equipment', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function resubmitEquipment(id, payload) {
  return request(`/equipment/${encodeURIComponent(id)}/resubmit`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}
