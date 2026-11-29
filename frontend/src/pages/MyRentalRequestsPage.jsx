import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  LoaderCircle,
  MapPin,
  RefreshCw,
  Tractor,
  X,
  XCircle,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { cancelRentalRequest, getEquipment, getMyRentalRequests } from '../services/api.js'
import { mapEquipmentListing } from '../utils/equipmentMapping.js'
import { calculateRentalEstimate } from '../utils/rentalEstimate.js'
import { Footer, Header } from './HomePage.jsx'
import '../styles/my-rental-requests.css'

const STATUS_TABS = [
  { key: 'ALL', label: 'All' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'REJECTED', label: 'Rejected' },
  { key: 'CANCELLED', label: 'Cancelled' },
  { key: 'EXPIRED', label: 'Expired' },
]

function normalizeStatus(status) {
  const normalized = typeof status === 'string' && status.trim() ? status.trim().toUpperCase() : 'UNKNOWN'
  return normalized
}

function readableStatus(status) {
  const normalized = normalizeStatus(status)
  return normalized.toLowerCase().split('_').map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
}

function statusClass(status) {
  const normalized = normalizeStatus(status).toLowerCase()
  return ['pending', 'approved', 'rejected', 'cancelled', 'expired'].includes(normalized)
    ? normalized
    : 'unknown'
}

function displayDate(value) {
  if (!value) return 'Date unavailable'
  const dateText = String(value).slice(0, 10)
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateText)
  if (!match) return 'Date unavailable'
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(date)
}

function displayTimestamp(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(date)
}

function formatAmount(amount, currency) {
  const value = Number(amount)
  if (amount === null || amount === undefined || amount === '' || !Number.isFinite(value)) {
    return null
  }
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency || 'INR',
      maximumFractionDigits: 2,
    }).format(value)
  } catch {
    return `${currency || 'INR'} ${value.toLocaleString('en-IN')}`
  }
}

function RentalRequestCard({ item, equipmentInfo, onRequestCancel, isCancelling }) {
  const [imageFailed, setImageFailed] = useState(false)
  const status = normalizeStatus(item.status)
  const isPending = status === 'PENDING'
  const isApproved = status === 'APPROVED'
  const duration = calculateRentalEstimate(item.startDate, item.endDate, 1)
  const days = !item.startDate || !item.endDate || duration.error || duration.days < 1 ? null : duration.days
  const title = item.equipmentTitle || equipmentInfo?.name || 'Equipment rental request'
  const category = equipmentInfo?.category || ''
  const location = equipmentInfo?.location || ''
  const image = !imageFailed ? equipmentInfo?.image || '' : ''
  const estimatedPrice = formatAmount(item.quotedTotal, item.currency)
  const dailyRate = formatAmount(item.quotedRate, item.currency)
  const submittedOn = displayTimestamp(item.createdAt)
  const message = typeof item.message === 'string' ? item.message.trim() : ''
  const hasEquipmentLink = Boolean(item.equipmentId)

  return (
    <article className="my-rental-card">
      <div className="my-rental-media">
        {image ? (
          <img
            src={image}
            alt={title}
            loading="lazy"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="my-rental-media-fallback" role="img" aria-label={`${title} photo unavailable`}>
            <Tractor size={32} strokeWidth={1.35} aria-hidden="true" />
            <span>{category || 'Machinery request'}</span>
          </div>
        )}
        {category && <span className="my-rental-category-badge">{category}</span>}
      </div>

      <div className="my-rental-body">
        <div className="my-rental-header">
          <div className="my-rental-titles">
            <p className="my-rental-kicker">
              {submittedOn ? `Requested on ${submittedOn}` : 'Rental request'}
            </p>
            <h2 className="my-rental-title">
              {hasEquipmentLink ? (
                <Link to={`/equipment/${encodeURIComponent(item.equipmentId)}`}>{title}</Link>
              ) : (
                title
              )}
            </h2>
          </div>

          <span className={`my-rental-status-badge is-${statusClass(status)}`}>
            {readableStatus(status)}
          </span>
        </div>

        <dl className="my-rental-details">
          <div>
            <dt>Rental dates</dt>
            <dd>
              <CalendarDays size={14} aria-hidden="true" />
              <span>{displayDate(item.startDate)} – {displayDate(item.endDate)}</span>
            </dd>
          </div>

          <div>
            <dt>Duration</dt>
            <dd>
              <Clock3 size={14} aria-hidden="true" />
              <span>{days === null ? 'Unavailable' : `${days} ${days === 1 ? 'day' : 'days'}`}</span>
            </dd>
          </div>

          {estimatedPrice && (
            <div>
              <dt>Estimated price</dt>
              <dd className="my-rental-price">
                {estimatedPrice}
              </dd>
            </div>
          )}

          {location ? (
            <div>
              <dt>Location</dt>
              <dd>
                <MapPin size={14} aria-hidden="true" />
                <span>{location}</span>
              </dd>
            </div>
          ) : dailyRate ? (
            <div>
              <dt>Quoted rate</dt>
              <dd>
                <span>{dailyRate} / day</span>
              </dd>
            </div>
          ) : null}
        </dl>

        {message && (
          <div className="my-rental-message">
            <span className="my-rental-message-label">Your note to the owner</span>
            <p>{message}</p>
          </div>
        )}

        <div className="my-rental-footer">
          {isApproved && (
            <span className="my-rental-footer-note is-approved">
              Approved by owner — view equipment listing for pickup &amp; operator details.
            </span>
          )}
          {isPending && (
            <span className="my-rental-footer-note">
              Awaiting owner decision. You can cancel before approval.
            </span>
          )}

          <div className="my-rental-actions">
            {hasEquipmentLink && (
              <Link
                className="my-rental-link-btn"
                to={`/equipment/${encodeURIComponent(item.equipmentId)}`}
              >
                <span>View equipment</span>
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            )}
            {isPending && item.id && (
              <button
                type="button"
                className="my-rental-cancel-btn"
                disabled={isCancelling}
                onClick={() => onRequestCancel(item)}
              >
                <XCircle size={14} aria-hidden="true" />
                <span>Cancel request</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}

function MyRentalRequestsPage() {
  const [requests, setRequests] = useState([])
  const [equipmentById, setEquipmentById] = useState({})
  const [activeTab, setActiveTab] = useState('ALL')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshTick, setRefreshTick] = useState(0)
  const [cancelTarget, setCancelTarget] = useState(null)
  const [cancelling, setCancelling] = useState(false)
  const [cancelError, setCancelError] = useState('')
  const [feedback, setFeedback] = useState(null)

  const reloadRequests = useCallback(() => {
    setError('')
    setLoading(true)
    setRefreshTick((tick) => tick + 1)
  }, [])

  useEffect(() => {
    let active = true

    async function loadData() {
      const [requestsResult, equipmentResult] = await Promise.allSettled([
        getMyRentalRequests(),
        getEquipment(),
      ])

      if (!active) return

      if (requestsResult.status === 'fulfilled') {
        if (!Array.isArray(requestsResult.value)) {
          setRequests([])
          setError('The server returned rental requests in an unexpected format.')
        } else {
          setRequests(requestsResult.value)
          setError('')
        }
      } else {
        const reason = requestsResult.reason
        setError(reason instanceof Error ? reason.message : 'Unable to load your rental requests right now.')
      }

      if (equipmentResult.status === 'fulfilled' && Array.isArray(equipmentResult.value)) {
        const lookup = {}
        for (const rawItem of equipmentResult.value) {
          const mapped = mapEquipmentListing(rawItem)
          if (mapped.id) {
            lookup[String(mapped.id)] = mapped
          }
        }
        setEquipmentById(lookup)
      }

      setLoading(false)
    }

    loadData()
    return () => {
      active = false
    }
  }, [refreshTick])

  useEffect(() => {
    if (!cancelTarget) return undefined
    function handleKeyDown(event) {
      if (event.key === 'Escape' && !cancelling) {
        setCancelTarget(null)
        setCancelError('')
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [cancelTarget, cancelling])

  const statusCounts = useMemo(() => {
    const counts = {
      ALL: requests.length,
      PENDING: 0,
      APPROVED: 0,
      REJECTED: 0,
      CANCELLED: 0,
      EXPIRED: 0,
    }
    for (const item of requests) {
      const key = normalizeStatus(item.status)
      if (key in counts) counts[key] += 1
    }
    return counts
  }, [requests])

  const filteredRequests = useMemo(() => {
    if (activeTab === 'ALL') return requests
    return requests.filter((item) => normalizeStatus(item.status) === activeTab)
  }, [requests, activeTab])

  function openCancelDialog(item) {
    setCancelTarget(item)
    setCancelError('')
  }

  function closeCancelDialog() {
    if (cancelling) return
    setCancelTarget(null)
    setCancelError('')
  }

  async function confirmCancel() {
    if (!cancelTarget?.id || cancelling) return
    setCancelling(true)
    setCancelError('')
    setFeedback(null)

    try {
      await cancelRentalRequest(cancelTarget.id)
      const label = cancelTarget.equipmentTitle || 'equipment'
      setCancelTarget(null)
      setFeedback({
        type: 'success',
        message: `Your rental request for “${label}” has been cancelled.`,
      })
      reloadRequests()
    } catch (requestError) {
      setCancelError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to cancel this rental request. Please try again.',
      )
    } finally {
      setCancelling(false)
    }
  }

  return (
    <>
      <Header activePage="My Rental Requests" />
      <main className="my-rentals-page">
        <section className="my-rentals-header-band" aria-labelledby="my-rentals-heading">
          <div className="page-wrap">
            <nav className="my-rentals-breadcrumb" aria-label="Breadcrumb">
              <Link to="/">Home</Link>
              <ChevronRight size={13} aria-hidden="true" />
              <span aria-current="page">My Rental Requests</span>
            </nav>

            <div className="my-rentals-header-top">
              <div className="my-rentals-header-copy">
                <p className="my-rentals-eyebrow">Renter Bookings</p>
                <h1 id="my-rentals-heading">
                  My Rental <em>Requests</em>
                </h1>
                <p className="my-rentals-lede">
                  Track machinery bookings you have requested from local owners, check approval decisions,
                  and cancel pending requests anytime before approval.
                </p>
              </div>

              <div className="my-rentals-header-actions">
                <Link className="my-rentals-browse-cta" to="/equipment">
                  <span>Browse equipment</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        <div className="page-wrap my-rentals-main">
          {!loading && !error && (
            <section className="my-rentals-summary-grid" aria-label="Rental request status summary">
              {STATUS_TABS.map((tab) => {
                const isSelected = activeTab === tab.key
                return (
                  <button
                    key={tab.key}
                    type="button"
                    className={`my-rentals-stat-card is-${tab.key.toLowerCase()}${isSelected ? ' is-active' : ''}`}
                    onClick={() => setActiveTab(tab.key)}
                    aria-pressed={isSelected}
                  >
                    <span className="my-rentals-stat-label">{tab.label}</span>
                    <span className="my-rentals-stat-value">{statusCounts[tab.key]}</span>
                  </button>
                )
              })}
            </section>
          )}

          <div className="my-rentals-tabs-bar">
            <div className="my-rentals-tabs" role="tablist" aria-label="Filter rental requests by status">
              {STATUS_TABS.map((tab) => {
                const isSelected = activeTab === tab.key
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={`my-rentals-tab${isSelected ? ' is-active' : ''}`}
                    onClick={() => setActiveTab(tab.key)}
                  >
                    <span>{tab.label}</span>
                    {!loading && !error && (
                      <span className="my-rentals-tab-count">{statusCounts[tab.key]}</span>
                    )}
                  </button>
                )
              })}
            </div>

            <button
              type="button"
              className="my-rentals-refresh-btn"
              onClick={reloadRequests}
              disabled={loading}
            >
              <RefreshCw size={14} className={loading ? 'my-rentals-spin' : ''} aria-hidden="true" />
              <span>{loading ? 'Refreshing…' : 'Refresh'}</span>
            </button>
          </div>

          {feedback && (
            <div
              className={`my-rentals-banner is-${feedback.type}`}
              role={feedback.type === 'error' ? 'alert' : 'status'}
            >
              <div className="my-rentals-banner-copy">
                {feedback.type === 'success'
                  ? <CheckCircle2 size={18} aria-hidden="true" />
                  : <AlertCircle size={18} aria-hidden="true" />}
                <span>{feedback.message}</span>
              </div>
              <button
                type="button"
                className="my-rentals-banner-close"
                aria-label="Dismiss notification"
                onClick={() => setFeedback(null)}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          )}

          {loading ? (
            <div className="my-rentals-list" aria-busy="true" aria-label="Loading your rental requests">
              {[0, 1, 2].map((index) => (
                <div className="my-rental-skeleton-card" key={index}>
                  <div className="my-rental-skeleton-media" />
                  <div className="my-rental-skeleton-body">
                    <div className="my-rental-skeleton-line is-short" />
                    <div className="my-rental-skeleton-line is-title" />
                    <div className="my-rental-skeleton-line is-meta" />
                    <div className="my-rental-skeleton-line is-medium" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="my-rentals-state-box" role="alert">
              <span className="my-rentals-state-icon is-error">
                <AlertCircle size={24} aria-hidden="true" />
              </span>
              <h2>We could not load your rental requests</h2>
              <p>{error}</p>
              <div className="my-rentals-state-actions">
                <button type="button" className="my-rentals-state-btn is-primary" onClick={reloadRequests}>
                  <RefreshCw size={15} aria-hidden="true" />
                  <span>Try again</span>
                </button>
                <Link className="my-rentals-state-btn" to="/equipment">
                  <span>Browse equipment</span>
                </Link>
              </div>
            </div>
          ) : requests.length === 0 ? (
            <div className="my-rentals-state-box">
              <span className="my-rentals-state-icon">
                <Tractor size={24} strokeWidth={1.6} aria-hidden="true" />
              </span>
              <h2>You haven&apos;t requested any equipment yet</h2>
              <p>
                Explore tractors, harvesters, rotavators and farm implements listed near you and request rental dates directly from equipment owners.
              </p>
              <div className="my-rentals-state-actions">
                <Link className="my-rentals-state-btn is-primary" to="/equipment">
                  <span>Browse equipment</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="my-rentals-state-box">
              <span className="my-rentals-state-icon">
                <CalendarDays size={24} strokeWidth={1.6} aria-hidden="true" />
              </span>
              <h2>No {readableStatus(activeTab).toLowerCase()} rental requests</h2>
              <p>
                You do not have any rental requests marked as {readableStatus(activeTab).toLowerCase()} right now.
              </p>
              <div className="my-rentals-state-actions">
                <button
                  type="button"
                  className="my-rentals-state-btn is-primary"
                  onClick={() => setActiveTab('ALL')}
                >
                  <span>Show all requests ({requests.length})</span>
                </button>
                <Link className="my-rentals-state-btn" to="/equipment">
                  <span>Browse equipment</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="my-rentals-list">
              {filteredRequests.map((item, index) => (
                <RentalRequestCard
                  key={item.id ?? `my-request-${index}`}
                  item={item}
                  equipmentInfo={item.equipmentId ? equipmentById[String(item.equipmentId)] : null}
                  onRequestCancel={openCancelDialog}
                  isCancelling={cancelling && cancelTarget?.id === item.id}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      {cancelTarget && (
        <div className="my-rentals-dialog-backdrop">
          <section
            className="my-rentals-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-request-title"
            aria-describedby="cancel-request-copy"
          >
            <button
              type="button"
              className="my-rentals-dialog-close"
              aria-label="Close cancellation dialog"
              disabled={cancelling}
              onClick={closeCancelDialog}
            >
              <X size={18} aria-hidden="true" />
            </button>

            <p className="my-rentals-eyebrow">Cancel request</p>
            <h2 id="cancel-request-title">Cancel this rental request?</h2>
            <p className="my-rentals-dialog-copy" id="cancel-request-copy">
              Are you sure you want to cancel your request for{' '}
              <strong>{cancelTarget.equipmentTitle || 'this equipment'}</strong>{' '}
              ({displayDate(cancelTarget.startDate)} – {displayDate(cancelTarget.endDate)})?
              The owner will be notified and this action cannot be undone.
            </p>

            {cancelError && (
              <p className="my-rentals-dialog-error" role="alert">
                {cancelError}
              </p>
            )}

            <div className="my-rentals-dialog-actions">
              <button
                type="button"
                className="my-rentals-dialog-keep"
                disabled={cancelling}
                onClick={closeCancelDialog}
              >
                Keep request
              </button>
              <button
                type="button"
                className="my-rentals-dialog-confirm"
                disabled={cancelling}
                aria-busy={cancelling}
                onClick={confirmCancel}
              >
                {cancelling && <LoaderCircle size={15} className="my-rentals-spin" aria-hidden="true" />}
                <span>{cancelling ? 'Cancelling…' : 'Confirm cancellation'}</span>
              </button>
            </div>
          </section>
        </div>
      )}

      <Footer />
    </>
  )
}

export default MyRentalRequestsPage
