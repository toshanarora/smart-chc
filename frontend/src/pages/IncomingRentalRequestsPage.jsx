import { useEffect, useState } from 'react'
import { AlertCircle, CalendarDays, Check, Clock3, MapPin, Tractor, UserRound, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { approveRentalRequest, getOwnerRentalRequests, rejectRentalRequest } from '../services/api.js'
import { calculateRentalEstimate } from '../utils/rentalEstimate.js'
import { Footer, Header } from './HomePage.jsx'

function displayDate(value) {
  if (!value) return 'Date unavailable'
  const dateText = String(value).slice(0, 10)
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateText)
  if (!match) return 'Date unavailable'
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(date)
}

function formatAmount(amount, currency) {
  const value = Number(amount)
  if (amount === null || amount === undefined || amount === '' || !Number.isFinite(value)) return 'Amount unavailable'
  try {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: currency || 'INR', maximumFractionDigits: 2 }).format(value)
  } catch {
    return `${currency || 'INR'} ${value.toLocaleString('en-IN')}`
  }
}

function readableStatus(status) {
  const normalized = typeof status === 'string' && status.trim() ? status.trim().toUpperCase() : 'UNKNOWN'
  return normalized.toLowerCase().split('_').map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
}

function statusClass(status) {
  const normalized = typeof status === 'string' ? status.trim().toLowerCase() : ''
  return ['pending', 'approved', 'rejected', 'cancelled', 'expired'].includes(normalized) ? normalized : 'unknown'
}

function RequestCard({ item, processing, actionError, onApprove, onReject }) {
  const status = typeof item.status === 'string' ? item.status.toUpperCase() : ''
  const isPending = status === 'PENDING'
  const duration = calculateRentalEstimate(item.startDate, item.endDate, 1)
  const days = !item.startDate || !item.endDate || duration.error || duration.days < 1 ? null : duration.days
  const busy = processing === 'approve' || processing === 'reject'
  const title = item.equipmentTitle || item.equipmentName || 'Equipment rental request'
  const requester = item.requesterName || item.renterName || 'Renter'
  const message = typeof item.message === 'string' ? item.message.trim() : ''

  return (
    <article className="incoming-request-card">
      <div className="incoming-request-icon" aria-hidden="true"><Tractor size={23} strokeWidth={1.5} /></div>
      <div className="incoming-request-main">
        <div className="incoming-request-heading">
          <div><p className="my-listings-eyebrow">Rental request</p><h2>{title}</h2></div>
          <span className={`incoming-request-status incoming-status-${statusClass(status)}`}>{readableStatus(status)}</span>
        </div>
        <div className="incoming-request-details">
          <div><dt>Renter</dt><dd><UserRound size={14} />{requester}</dd></div>
          <div><dt>Rental dates</dt><dd><CalendarDays size={14} />{displayDate(item.startDate)} – {displayDate(item.endDate)}</dd></div>
          <div><dt>Duration</dt><dd><Clock3 size={14} />{days === null ? 'Unavailable' : `${days} ${days === 1 ? 'day' : 'days'}`}</dd></div>
          <div><dt>Estimated total</dt><dd className="incoming-request-total">{formatAmount(item.quotedTotal, item.currency)}</dd></div>
          {item.location && <div><dt>Equipment location</dt><dd><MapPin size={14} />{item.location}</dd></div>}
          {item.id !== null && item.id !== undefined && <div><dt>Request</dt><dd>#{item.id}</dd></div>}
        </div>
        {message && <div className="incoming-request-message"><h3>Message from renter</h3><p>{message}</p></div>}
        {actionError && <p className="admin-action-error" role="alert">{actionError}</p>}
        {isPending && <div className="incoming-request-actions">
          <button className="button button-dark admin-approve-button" type="button" disabled={busy} onClick={() => onApprove(item)} aria-busy={processing === 'approve'}>
            <Check size={15} />{processing === 'approve' ? 'Approving…' : 'Approve request'}
          </button>
          <button className="admin-reject-button" type="button" disabled={busy} onClick={() => onReject(item)}><X size={15} /> Reject</button>
          {busy && <span className="admin-action-progress" role="status">Saving your decision…</span>}
        </div>}
      </div>
    </article>
  )
}

function IncomingRentalRequestsPage() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const [processing, setProcessing] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [successMessage, setSuccessMessage] = useState('')
  const [rejectionTarget, setRejectionTarget] = useState(null)

  useEffect(() => {
    let active = true
    getOwnerRentalRequests().then((result) => {
      if (!Array.isArray(result)) throw new Error('The server returned an unexpected rental request response.')
      if (active) setRequests(result)
    }).catch((loadError) => {
      if (active) setError(loadError instanceof Error ? loadError.message : 'Unable to load incoming rental requests.')
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [retry])

  function retryLoading() {
    setLoading(true)
    setError('')
    setRetry((value) => value + 1)
  }

  async function handleDecision(item, decision) {
    if (processing) return
    setProcessing({ id: item.id, decision })
    setActionError(null)
    setSuccessMessage('')
    try {
      const updated = decision === 'approve' ? await approveRentalRequest(item.id) : await rejectRentalRequest(item.id)
      setRequests((current) => current.map((request) => request.id === item.id
        ? { ...request, ...(updated && typeof updated === 'object' ? updated : {}), status: updated?.status || (decision === 'approve' ? 'APPROVED' : 'REJECTED') }
        : request))
      setSuccessMessage(`Request for “${item.equipmentTitle || item.equipmentName || 'equipment'}” ${decision === 'approve' ? 'approved' : 'rejected'}.`)
      setRejectionTarget(null)
      setLoading(true)
      setRetry((value) => value + 1)
    } catch (requestError) {
      setActionError({ id: item.id, message: requestError instanceof Error ? requestError.message : 'Unable to update this request. Please try again.' })
    } finally {
      setProcessing(null)
    }
  }

  const pendingCount = requests.filter((request) => String(request.status || '').toUpperCase() === 'PENDING').length

  return (
    <>
      <Header activePage="Incoming Rental Requests" />
      <main className="incoming-requests-page">
        <div className="incoming-requests-wrap">
          <nav className="my-listings-breadcrumb" aria-label="Breadcrumb"><Link to="/">Home</Link><span>/</span><span aria-current="page">Incoming Rental Requests</span></nav>
          <section className="incoming-requests-intro">
            <div><p className="my-listings-eyebrow">Manage equipment bookings</p><h1>Incoming <em>Requests</em></h1><p className="my-listings-lede">Review rental requests from farmers and choose which bookings to accept.</p></div>
            {!loading && !error && <p className="my-listings-count"><strong>{pendingCount}</strong><span>{pendingCount === 1 ? 'pending request' : 'pending requests'}</span></p>}
          </section>
          <section className="incoming-requests-section" aria-labelledby="incoming-requests-heading">
            <div className="admin-queue-title"><div><p className="my-listings-eyebrow">Your equipment</p><h2 id="incoming-requests-heading">Rental requests</h2></div>{!loading && !error && <span className="admin-queue-count">{requests.length} total</span>}</div>
            {successMessage && <p className="auth-success admin-action-success" role="status">{successMessage}</p>}
            {loading ? <div className="my-listings-state" role="status"><span className="my-listings-spinner" /><h2>Loading rental requests</h2><p>Getting the latest requests for your equipment…</p></div>
              : error ? <div className="my-listings-state" role="alert"><span className="admin-error-icon"><AlertCircle size={23} /></span><h2>We could not load your requests.</h2><p>{error}</p><button className="button button-dark" type="button" onClick={retryLoading}>Try again</button></div>
                : requests.length === 0 ? <div className="my-listings-state admin-queue-empty"><span className="my-listings-empty-icon"><CalendarDays size={25} /></span><h2>No incoming requests yet.</h2><p>Rental requests for your equipment will appear here.</p></div>
                  : <div className="incoming-requests-list">{requests.map((item, index) => <RequestCard
                    key={item.id ?? `request-${index}`}
                    item={item}
                    processing={processing?.id === item.id ? processing.decision : ''}
                    actionError={actionError?.id === item.id && rejectionTarget?.id !== item.id ? actionError.message : ''}
                    onApprove={(request) => handleDecision(request, 'approve')}
                    onReject={(request) => setRejectionTarget(request)}
                  />)}</div>}
          </section>
        </div>
      </main>
      {rejectionTarget && <div className="admin-dialog-backdrop">
        <section className="admin-rejection-dialog" role="dialog" aria-modal="true" aria-labelledby="incoming-reject-title" aria-describedby="incoming-reject-copy">
          <button className="admin-dialog-close" type="button" aria-label="Close rejection confirmation" disabled={Boolean(processing)} onClick={() => setRejectionTarget(null)}><X size={19} /></button>
          <p className="my-listings-eyebrow">Rental decision</p>
          <h2 id="incoming-reject-title">Reject this request?</h2>
          <p className="admin-dialog-copy" id="incoming-reject-copy">Reject the request for <strong>{rejectionTarget.equipmentTitle || rejectionTarget.equipmentName || 'your equipment'}</strong> from <strong>{rejectionTarget.requesterName || rejectionTarget.renterName || 'this renter'}</strong>?</p>
          {actionError?.id === rejectionTarget.id && <p className="admin-action-error" role="alert">{actionError.message}</p>}
          <div className="admin-dialog-actions">
            <button className="admin-reject-button" type="button" disabled={Boolean(processing)} onClick={() => setRejectionTarget(null)}>Keep request</button>
            <button className="button button-dark incoming-confirm-reject" type="button" disabled={Boolean(processing)} onClick={() => handleDecision(rejectionTarget, 'reject')}>{processing?.decision === 'reject' ? 'Rejecting…' : 'Confirm rejection'}</button>
          </div>
        </section>
      </div>}
      <Footer />
    </>
  )
}

export default IncomingRentalRequestsPage
