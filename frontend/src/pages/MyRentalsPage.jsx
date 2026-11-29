import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CalendarCheck,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Eye,
  MapPin,
  RefreshCw,
  Tractor,
  X,
  XCircle,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import RentalActionModal from '../components/rentals/RentalActionModal.jsx'
import RentalDetailsDrawer from '../components/rentals/RentalDetailsDrawer.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import {
  cancelRental,
  getEquipment,
  getMyListings,
  getMyRentals,
  getRentalById,
  getRentalConditionRecords,
  getRentalExtensions,
  recordRentalHandover,
  recordRentalReturn,
  requestRentalExtension,
} from '../services/api.js'
import { mapEquipmentListing } from '../utils/equipmentMapping.js'
import { calculateRentalEstimate } from '../utils/rentalEstimate.js'
import {
  displayRentalDate,
  displayRentalTimestamp,
  formatRentalAmount,
  normalizeRentalStatus,
  readableRentalStatus,
  rentalStatusClass,
} from '../utils/rentalFormatters.js'
import { Footer, Header } from './HomePage.jsx'
import '../styles/my-rentals.css'

const STATUS_TABS = [
  { key: 'ALL', label: 'All rentals', summaryClass: '' },
  { key: 'SCHEDULED', label: 'Upcoming', summaryClass: 'is-scheduled' },
  { key: 'ACTIVE', label: 'Active', summaryClass: 'is-active-status' },
  { key: 'COMPLETED', label: 'Completed', summaryClass: '' },
  { key: 'CANCELLED', label: 'Cancelled', summaryClass: '' },
]

const STATUS_PRIORITY = {
  ACTIVE: 0,
  SCHEDULED: 1,
  COMPLETED: 2,
  CANCELLED: 3,
}

function getStageSummary(rental) {
  const status = normalizeRentalStatus(rental.status)
  if (status === 'SCHEDULED') {
    return 'Scheduled — confirm handover when equipment is picked up or delivered.'
  }
  if (status === 'ACTIVE') {
    if (rental.overdue) {
      return `Overdue — planned return was ${displayRentalDate(rental.plannedEndDate)}. Confirm return as soon as equipment is back.`
    }
    return `In use — planned return on ${displayRentalDate(rental.plannedEndDate)}.`
  }
  if (status === 'COMPLETED') {
    const returnedText = displayRentalTimestamp(rental.actualReturnedAt || rental.completedAt)
    return returnedText ? `Returned on ${returnedText}.` : 'Rental completed.'
  }
  if (status === 'CANCELLED') {
    return rental.cancellationReason
      ? `Cancelled: ${rental.cancellationReason}`
      : 'This scheduled rental was cancelled.'
  }
  return ''
}

function getLatestExtensionBadge(extensions) {
  if (!Array.isArray(extensions) || extensions.length === 0) return null
  const pending = extensions.find((ext) => normalizeRentalStatus(ext.status) === 'PENDING')
  if (pending) {
    return `Extension requested until ${displayRentalDate(pending.requestedEndDate)} (Pending)`
  }
  const latest = extensions[extensions.length - 1]
  const latestStatus = normalizeRentalStatus(latest.status)
  return `Extension ${readableRentalStatus(latestStatus).toLowerCase()} (${displayRentalDate(latest.requestedEndDate)})`
}

function RentalCard({
  rental,
  isRenter,
  equipmentInfo,
  extensions,
  onOpenDetails,
  onOpenAction,
}) {
  const [imageFailed, setImageFailed] = useState(false)
  const status = normalizeRentalStatus(rental.status)
  const duration = calculateRentalEstimate(rental.startDate, rental.plannedEndDate, 1)
  const days = !rental.startDate || !rental.plannedEndDate || duration.error || duration.days < 1
    ? null
    : duration.days
  const title = rental.equipmentTitle || equipmentInfo?.name || 'Equipment rental'
  const image = !imageFailed ? equipmentInfo?.image || '' : ''
  const category = equipmentInfo?.category || ''
  const location = equipmentInfo?.location || ''
  const totalText = formatRentalAmount(rental.agreedTotal, rental.currency)
  const rateText = formatRentalAmount(rental.agreedRate, rental.currency)
  const stageText = getStageSummary(rental)
  const extensionText = getLatestExtensionBadge(extensions)
  const hasPendingExtension = Array.isArray(extensions)
    && extensions.some((ext) => normalizeRentalStatus(ext.status) === 'PENDING')

  const cardClasses = [
    'rental-card',
    `is-status-${rentalStatusClass(status)}`,
    rental.overdue ? 'is-overdue' : '',
  ].filter(Boolean).join(' ')

  const stripClasses = [
    'rental-stage-strip',
    status === 'ACTIVE' && rental.overdue ? 'is-overdue' : `is-${rentalStatusClass(status)}`,
  ].join(' ')

  return (
    <article className={cardClasses}>
      <div className="rental-media">
        {image ? (
          <img
            src={image}
            alt={title}
            loading="lazy"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="rental-media-fallback" role="img" aria-label={`${title} photo unavailable`}>
            <Tractor size={34} strokeWidth={1.35} aria-hidden="true" />
            <span>{category || 'Equipment rental'}</span>
          </div>
        )}
        {category && <span className="rental-category-badge">{category}</span>}
      </div>

      <div className="rental-body">
        <div className="rental-header">
          <div className="rental-titles">
            <p className="rental-party-line">
              <span className="rental-role-tag">
                {isRenter ? 'Rented by you' : 'Your equipment'}
              </span>
              <span>
                {isRenter
                  ? `Owner: ${rental.ownerName || 'Unavailable'}`
                  : `Renter: ${rental.renterName || 'Unavailable'}`}
              </span>
            </p>
            <h2 className="rental-title">
              {rental.equipmentId ? (
                <Link to={`/equipment/${encodeURIComponent(rental.equipmentId)}`}>{title}</Link>
              ) : (
                title
              )}
            </h2>
          </div>

          <div className="rental-badges">
            {rental.overdue && (
              <span className="rental-overdue-pill">
                <AlertTriangle size={12} aria-hidden="true" />
                <span>Overdue</span>
              </span>
            )}
            <span className={`rental-status-pill is-${rentalStatusClass(status)}`}>
              {readableRentalStatus(status)}
            </span>
          </div>
        </div>

        <dl className="rental-details-grid">
          <div>
            <dt>Rental dates</dt>
            <dd>
              <CalendarDays size={14} aria-hidden="true" />
              <span>
                {displayRentalDate(rental.startDate) || 'Unavailable'} –{' '}
                {displayRentalDate(rental.plannedEndDate) || 'Unavailable'}
              </span>
            </dd>
          </div>

          <div>
            <dt>Duration</dt>
            <dd>
              <Clock3 size={14} aria-hidden="true" />
              <span>{days === null ? 'Unavailable' : `${days} ${days === 1 ? 'day' : 'days'}`}</span>
            </dd>
          </div>

          {totalText && (
            <div>
              <dt>Agreed total</dt>
              <dd className="rental-amount-dd">{totalText}</dd>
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
          ) : rateText ? (
            <div>
              <dt>Daily rate</dt>
              <dd>{rateText} / day</dd>
            </div>
          ) : null}
        </dl>

        {(stageText || extensionText) && (
          <div className={stripClasses}>
            {rental.overdue ? <AlertTriangle size={15} aria-hidden="true" /> : <CalendarCheck size={15} aria-hidden="true" />}
            <span>{stageText}</span>
            {extensionText && (
              <span style={{ marginLeft: 'auto', fontWeight: 600 }}>{extensionText}</span>
            )}
          </div>
        )}

        <div className="rental-footer">
          <button
            type="button"
            className="rental-btn-secondary"
            onClick={() => onOpenDetails(rental)}
          >
            <Eye size={14} aria-hidden="true" />
            <span>View details</span>
          </button>

          <div className="rental-actions">
            {status === 'SCHEDULED' && (
              <>
                <button
                  type="button"
                  className="rental-btn-danger"
                  onClick={() => onOpenAction('cancel', rental)}
                >
                  <XCircle size={14} aria-hidden="true" />
                  <span>Cancel rental</span>
                </button>
                <button
                  type="button"
                  className="rental-btn-primary"
                  onClick={() => onOpenAction('handover', rental)}
                >
                  <CheckCircle2 size={14} aria-hidden="true" />
                  <span>Confirm handover</span>
                </button>
              </>
            )}

            {status === 'ACTIVE' && (
              <>
                {isRenter && (
                  <button
                    type="button"
                    className="rental-btn-harvest"
                    disabled={hasPendingExtension}
                    title={hasPendingExtension ? 'An extension request is already pending' : undefined}
                    onClick={() => onOpenAction('extension', rental)}
                  >
                    <CalendarPlus size={14} aria-hidden="true" />
                    <span>{hasPendingExtension ? 'Extension pending' : 'Request extension'}</span>
                  </button>
                )}
                <button
                  type="button"
                  className="rental-btn-primary"
                  onClick={() => onOpenAction('return', rental)}
                >
                  <CheckCircle2 size={14} aria-hidden="true" />
                  <span>Confirm return</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}

function MyRentalsPage() {
  const { user } = useAuth()
  const [rentals, setRentals] = useState([])
  const [equipmentById, setEquipmentById] = useState({})
  const [ownedEquipmentIds, setOwnedEquipmentIds] = useState(() => new Set())
  const [myListingsLoaded, setMyListingsLoaded] = useState(false)
  const [extensionsByRentalId, setExtensionsByRentalId] = useState({})
  const [activeTab, setActiveTab] = useState('ALL')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshTick, setRefreshTick] = useState(0)
  const [feedback, setFeedback] = useState(null)

  const [drawerRentalId, setDrawerRentalId] = useState(null)
  const [drawerDetail, setDrawerDetail] = useState(null)
  const [drawerExtensions, setDrawerExtensions] = useState([])
  const [drawerConditions, setDrawerConditions] = useState([])
  const [drawerLoading, setDrawerLoading] = useState(false)
  const [drawerError, setDrawerError] = useState('')
  const [drawerTick, setDrawerTick] = useState(0)

  const [activeAction, setActiveAction] = useState(null)
  const [actionSubmitting, setActionSubmitting] = useState(false)
  const [actionError, setActionError] = useState('')

  const reloadRentals = useCallback(() => {
    setError('')
    setLoading(true)
    setRefreshTick((tick) => tick + 1)
  }, [])

  useEffect(() => {
    let active = true

    async function loadRentalsData() {
      const [rentalsResult, equipmentResult, myListingsResult] = await Promise.allSettled([
        getMyRentals(),
        getEquipment(),
        getMyListings(),
      ])

      if (!active) return

      const equipmentMap = {}
      if (equipmentResult.status === 'fulfilled' && Array.isArray(equipmentResult.value)) {
        for (const rawItem of equipmentResult.value) {
          const mapped = mapEquipmentListing(rawItem)
          if (mapped.id) equipmentMap[String(mapped.id)] = mapped
        }
      }

      const ownedSet = new Set()
      if (myListingsResult.status === 'fulfilled' && Array.isArray(myListingsResult.value)) {
        setMyListingsLoaded(true)
        for (const listing of myListingsResult.value) {
          if (listing?.id) {
            const idKey = String(listing.id)
            ownedSet.add(idKey)
            if (!equipmentMap[idKey]) {
              equipmentMap[idKey] = mapEquipmentListing({
                ...listing,
                rate: listing.rateAmount,
              })
            }
          }
        }
      } else {
        setMyListingsLoaded(false)
      }

      setEquipmentById(equipmentMap)
      setOwnedEquipmentIds(ownedSet)

      if (rentalsResult.status !== 'fulfilled') {
        const reason = rentalsResult.reason
        setError(reason instanceof Error ? reason.message : 'Unable to load your rentals right now.')
        setLoading(false)
        return
      }

      if (!Array.isArray(rentalsResult.value)) {
        setRentals([])
        setError('The server returned rentals in an unexpected format.')
        setLoading(false)
        return
      }

      const loadedRentals = rentalsResult.value
      setRentals(loadedRentals)
      setError('')
      setLoading(false)

      const activeRentals = loadedRentals.filter(
        (item) => normalizeRentalStatus(item.status) === 'ACTIVE' && item.id,
      )
      if (activeRentals.length > 0) {
        const extensionResults = await Promise.allSettled(
          activeRentals.map((item) => getRentalExtensions(item.id)),
        )
        if (!active) return
        const nextExtMap = {}
        activeRentals.forEach((item, index) => {
          const result = extensionResults[index]
          if (result.status === 'fulfilled' && Array.isArray(result.value)) {
            nextExtMap[String(item.id)] = result.value
          }
        })
        setExtensionsByRentalId(nextExtMap)
      } else {
        setExtensionsByRentalId({})
      }
    }

    loadRentalsData()
    return () => {
      active = false
    }
  }, [refreshTick])

  useEffect(() => {
    if (!drawerRentalId) return undefined
    let active = true

    async function loadDrawerDetails() {
      setDrawerLoading(true)
      setDrawerError('')

      try {
        const [rentalData, extensionsData, conditionsData] = await Promise.all([
          getRentalById(drawerRentalId),
          getRentalExtensions(drawerRentalId),
          getRentalConditionRecords(drawerRentalId),
        ])

        if (!active) return
        setDrawerDetail(rentalData)
        const safeExtensions = Array.isArray(extensionsData) ? extensionsData : []
        setDrawerExtensions(safeExtensions)
        setDrawerConditions(Array.isArray(conditionsData) ? conditionsData : [])
        setExtensionsByRentalId((current) => ({
          ...current,
          [String(drawerRentalId)]: safeExtensions,
        }))
      } catch (loadError) {
        if (active) {
          setDrawerError(
            loadError instanceof Error
              ? loadError.message
              : 'Unable to load rental details right now.',
          )
        }
      } finally {
        if (active) setDrawerLoading(false)
      }
    }

    loadDrawerDetails()
    return () => {
      active = false
    }
  }, [drawerRentalId, drawerTick])

  const resolveIsRenter = useCallback((rental) => {
    const equipmentKey = rental?.equipmentId ? String(rental.equipmentId) : ''
    if (equipmentKey && ownedEquipmentIds.has(equipmentKey)) {
      return false
    }
    const currentName = typeof user?.displayName === 'string' ? user.displayName.trim() : ''
    if (currentName) {
      if (rental?.ownerName === currentName && rental?.renterName !== currentName) {
        return false
      }
      if (rental?.renterName === currentName && rental?.ownerName !== currentName) {
        return true
      }
    }
    return myListingsLoaded
  }, [ownedEquipmentIds, user, myListingsLoaded])

  const statusCounts = useMemo(() => {
    const counts = {
      ALL: rentals.length,
      SCHEDULED: 0,
      ACTIVE: 0,
      COMPLETED: 0,
      CANCELLED: 0,
      OVERDUE: 0,
    }
    for (const item of rentals) {
      const key = normalizeRentalStatus(item.status)
      if (key in counts) counts[key] += 1
      if (key === 'ACTIVE' && item.overdue) counts.OVERDUE += 1
    }
    return counts
  }, [rentals])

  const sortedAndFilteredRentals = useMemo(() => {
    const filtered = activeTab === 'ALL'
      ? rentals
      : rentals.filter((item) => normalizeRentalStatus(item.status) === activeTab)

    return [...filtered].sort((first, second) => {
      const firstRank = STATUS_PRIORITY[normalizeRentalStatus(first.status)] ?? 99
      const secondRank = STATUS_PRIORITY[normalizeRentalStatus(second.status)] ?? 99
      return firstRank - secondRank
    })
  }, [rentals, activeTab])

  const drawerBaseRental = useMemo(() => {
    if (!drawerRentalId) return null
    if (drawerDetail && String(drawerDetail.id) === String(drawerRentalId)) return drawerDetail
    return rentals.find((item) => String(item.id) === String(drawerRentalId)) || null
  }, [drawerRentalId, drawerDetail, rentals])

  function handleOpenDetails(rental) {
    if (!rental?.id) return
    setDrawerRentalId(rental.id)
    setDrawerDetail(rental)
    setDrawerExtensions(extensionsByRentalId[String(rental.id)] || [])
    setDrawerConditions([])
    setDrawerTick((tick) => tick + 1)
  }

  function handleCloseDetails() {
    setDrawerRentalId(null)
    setDrawerDetail(null)
    setDrawerError('')
  }

  function handleOpenAction(type, rental) {
    setActiveAction({ type, rental })
    setActionError('')
  }

  function handleCloseAction() {
    if (actionSubmitting) return
    setActiveAction(null)
    setActionError('')
  }

  async function handleSubmitAction(payload) {
    if (!activeAction?.rental?.id || actionSubmitting) return
    const { type, rental } = activeAction
    setActionSubmitting(true)
    setActionError('')
    setFeedback(null)

    try {
      let successText = ''
      if (type === 'handover') {
        await recordRentalHandover(rental.id, payload)
        successText = `Handover recorded for “${rental.equipmentTitle || 'equipment'}”. The rental is now Active.`
      } else if (type === 'return') {
        await recordRentalReturn(rental.id, payload)
        successText = `Return confirmed for “${rental.equipmentTitle || 'equipment'}”. The rental is now Completed.`
      } else if (type === 'extension') {
        await requestRentalExtension(rental.id, payload)
        successText = `Extension request sent to ${rental.ownerName || 'the owner'} until ${displayRentalDate(payload.requestedEndDate)}.`
      } else if (type === 'cancel') {
        await cancelRental(rental.id, payload)
        successText = `Scheduled rental for “${rental.equipmentTitle || 'equipment'}” has been cancelled.`
      }

      setActiveAction(null)
      setFeedback({ type: 'success', message: successText })
      reloadRentals()
      if (drawerRentalId && String(drawerRentalId) === String(rental.id)) {
        setDrawerTick((tick) => tick + 1)
      }
    } catch (submitError) {
      setActionError(
        submitError instanceof Error
          ? submitError.message
          : 'Unable to complete that action. Please try again.',
      )
    } finally {
      setActionSubmitting(false)
    }
  }

  return (
    <>
      <Header activePage="My Rentals" />
      <main className="rentals-page">
        <section className="rentals-header-band" aria-labelledby="my-rentals-page-heading">
          <div className="page-wrap">
            <nav className="rentals-breadcrumb" aria-label="Breadcrumb">
              <Link to="/">Home</Link>
              <ChevronRight size={13} aria-hidden="true" />
              <span aria-current="page">My Rentals</span>
            </nav>

            <div className="rentals-header-top">
              <div className="rentals-header-copy">
                <p className="rentals-eyebrow">Confirmed Bookings</p>
                <h1 id="my-rentals-page-heading">
                  My <em>Rentals</em>
                </h1>
                <p className="rentals-lede">
                  Manage your confirmed machinery bookings from handover to return. Inspect condition records,
                  track upcoming schedules, and request active rental extensions.
                </p>
              </div>

              <div className="rentals-header-actions">
                <Link className="rentals-secondary-cta" to="/my-rental-requests">
                  <span>My rental requests</span>
                </Link>
                <Link className="rentals-primary-cta" to="/equipment">
                  <span>Browse equipment</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        <div className="page-wrap rentals-main">
          {!loading && !error && (
            <section className="rentals-summary-strip" aria-label="Rental summary counts">
              {STATUS_TABS.map((tab) => {
                const isSelected = activeTab === tab.key
                return (
                  <button
                    key={tab.key}
                    type="button"
                    className={`rentals-stat-card ${tab.summaryClass}${isSelected ? ' is-active' : ''}`}
                    onClick={() => setActiveTab(tab.key)}
                    aria-pressed={isSelected}
                  >
                    <div className="rentals-stat-top">
                      <span className="rentals-stat-label">{tab.label}</span>
                      {tab.key === 'ACTIVE' && statusCounts.OVERDUE > 0 && (
                        <span className="rentals-stat-overdue">
                          {statusCounts.OVERDUE} overdue
                        </span>
                      )}
                    </div>
                    <span className="rentals-stat-value">{statusCounts[tab.key]}</span>
                  </button>
                )
              })}
            </section>
          )}

          <div className="rentals-tabs-bar">
            <div className="rentals-tabs" role="tablist" aria-label="Filter rentals by status">
              {STATUS_TABS.map((tab) => {
                const isSelected = activeTab === tab.key
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={`rentals-tab${isSelected ? ' is-active' : ''}`}
                    onClick={() => setActiveTab(tab.key)}
                  >
                    <span>{tab.label}</span>
                    {!loading && !error && (
                      <span className="rentals-tab-count">{statusCounts[tab.key]}</span>
                    )}
                  </button>
                )
              })}
            </div>

            <button
              type="button"
              className="rentals-refresh-btn"
              onClick={reloadRentals}
              disabled={loading}
            >
              <RefreshCw size={14} className={loading ? 'rentals-spin' : ''} aria-hidden="true" />
              <span>{loading ? 'Refreshing…' : 'Refresh'}</span>
            </button>
          </div>

          {feedback && (
            <div
              className={`rentals-banner is-${feedback.type}`}
              role={feedback.type === 'error' ? 'alert' : 'status'}
            >
              <div className="rentals-banner-copy">
                {feedback.type === 'success'
                  ? <CheckCircle2 size={18} aria-hidden="true" />
                  : <AlertCircle size={18} aria-hidden="true" />}
                <span>{feedback.message}</span>
              </div>
              <button
                type="button"
                className="rentals-banner-close"
                aria-label="Dismiss status message"
                onClick={() => setFeedback(null)}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          )}

          {loading ? (
            <div className="rentals-list" aria-busy="true" aria-label="Loading your rentals">
              {[0, 1, 2].map((index) => (
                <div className="rental-skeleton-card" key={index}>
                  <div className="rental-skeleton-media" />
                  <div className="rental-skeleton-body">
                    <div className="rental-skeleton-line is-short" />
                    <div className="rental-skeleton-line is-title" />
                    <div className="rental-skeleton-line is-meta" />
                    <div className="rental-skeleton-line is-medium" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="rentals-state-box" role="alert">
              <span className="rentals-state-icon is-error">
                <AlertCircle size={24} aria-hidden="true" />
              </span>
              <h2>We could not load your rentals</h2>
              <p>{error}</p>
              <div className="rentals-state-actions">
                <button type="button" className="rental-btn-primary" onClick={reloadRentals}>
                  <RefreshCw size={15} aria-hidden="true" />
                  <span>Try again</span>
                </button>
                <Link className="rental-btn-secondary" to="/equipment">
                  <span>Browse equipment</span>
                </Link>
              </div>
            </div>
          ) : rentals.length === 0 ? (
            <div className="rentals-state-box">
              <span className="rentals-state-icon">
                <Tractor size={26} strokeWidth={1.55} aria-hidden="true" />
              </span>
              <h2>No confirmed rentals yet</h2>
              <p>
                Once an equipment owner approves your rental request, your scheduled and active bookings will appear here.
              </p>
              <div className="rentals-state-actions">
                <Link className="rental-btn-primary" to="/equipment">
                  <span>Browse equipment</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
                <Link className="rental-btn-secondary" to="/my-rental-requests">
                  <span>Check my rental requests</span>
                </Link>
              </div>
            </div>
          ) : sortedAndFilteredRentals.length === 0 ? (
            <div className="rentals-state-box">
              <span className="rentals-state-icon">
                <CalendarDays size={24} strokeWidth={1.6} aria-hidden="true" />
              </span>
              <h2>No {readableRentalStatus(activeTab).toLowerCase()} rentals</h2>
              <p>
                You do not have any rentals with status {readableRentalStatus(activeTab).toLowerCase()} right now.
              </p>
              <div className="rentals-state-actions">
                <button
                  type="button"
                  className="rental-btn-primary"
                  onClick={() => setActiveTab('ALL')}
                >
                  <span>Show all rentals ({rentals.length})</span>
                </button>
                <Link className="rental-btn-secondary" to="/equipment">
                  <span>Browse equipment</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="rentals-list">
              {sortedAndFilteredRentals.map((rental, index) => (
                <RentalCard
                  key={rental.id ?? `rental-${index}`}
                  rental={rental}
                  isRenter={resolveIsRenter(rental)}
                  equipmentInfo={rental.equipmentId ? equipmentById[String(rental.equipmentId)] : null}
                  extensions={rental.id ? extensionsByRentalId[String(rental.id)] : null}
                  onOpenDetails={handleOpenDetails}
                  onOpenAction={handleOpenAction}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      {drawerBaseRental && (
        <RentalDetailsDrawer
          rental={drawerBaseRental}
          isRenter={resolveIsRenter(drawerBaseRental)}
          equipmentInfo={drawerBaseRental.equipmentId ? equipmentById[String(drawerBaseRental.equipmentId)] : null}
          loading={drawerLoading}
          error={drawerError}
          extensions={drawerExtensions}
          conditionRecords={drawerConditions}
          onRetry={() => setDrawerTick((tick) => tick + 1)}
          onClose={handleCloseDetails}
          onOpenAction={handleOpenAction}
        />
      )}

      {activeAction && (
        <RentalActionModal
          key={`${activeAction.type}-${activeAction.rental?.id}`}
          actionType={activeAction.type}
          rental={activeAction.rental}
          submitting={actionSubmitting}
          error={actionError}
          onClose={handleCloseAction}
          onSubmit={handleSubmitAction}
        />
      )}

      <Footer />
    </>
  )
}

export default MyRentalsPage
