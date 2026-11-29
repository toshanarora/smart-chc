import { useEffect, useState } from 'react'
import { AlertCircle, ArrowLeft, ArrowRight, Check, ClipboardList, MapPin, Tractor, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getPendingEquipment, moderateEquipment } from '../services/api.js'
import { Footer, Header } from './HomePage.jsx'

const PAGE_SIZE = 20

function displayDate(value) {
  if (!value) return 'Date unavailable'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(date)
}

function displayRate(item) {
  const amount = Number(item.rateAmount)
  if (item.rateAmount === null || item.rateAmount === undefined || item.rateAmount === '' || !Number.isFinite(amount)) return 'Rate unavailable'
  let price
  try {
    price = new Intl.NumberFormat('en-IN', { style: 'currency', currency: item.currency || 'INR', maximumFractionDigits: 2 }).format(amount)
  } catch {
    price = `${item.currency || 'INR'} ${amount.toLocaleString('en-IN')}`
  }
  const unit = item.rateUnit ? ` / ${String(item.rateUnit).replaceAll('_', ' ').toLowerCase()}` : ''
  return `${price}${unit}`
}

function detailValue(value) {
  if (value === null || value === undefined || String(value).trim() === '') return 'Not provided'
  return String(value)
}

function SubmissionCard({ item, processing, actionError, onApprove, onReject }) {
  const title = item.title || 'Untitled equipment'
  const brandModel = [item.brand, item.model].filter((value) => typeof value === 'string' && value.trim()).join(' · ')
  const busy = Boolean(processing)

  return (
    <article className="admin-submission-card">
      <div className="admin-submission-icon" aria-hidden="true"><Tractor size={25} strokeWidth={1.5} /></div>
      <div className="admin-submission-main">
        <div className="admin-submission-heading">
          <div><p className="admin-submission-category">{detailValue(item.category)}</p><h2>{title}</h2></div>
          <span className="admin-status-badge">Pending review</span>
        </div>
        <dl className="admin-submission-details">
          <div><dt>Owner</dt><dd>{detailValue(item.ownerDisplayName)}</dd></div>
          <div><dt>Rate</dt><dd>{displayRate(item)}</dd></div>
          <div><dt>Condition</dt><dd>{detailValue(item.condition)}</dd></div>
          <div><dt>Brand / model</dt><dd>{brandModel || 'Not provided'}</dd></div>
          <div><dt>Year</dt><dd>{detailValue(item.year)}</dd></div>
          <div><dt>Location</dt><dd>{item.location ? <><MapPin size={13} /> {detailValue(item.location)}</> : 'Not provided'}</dd></div>
          <div><dt>Submitted</dt><dd>{displayDate(item.createdAt)}</dd></div>
          <div><dt>Listing ID</dt><dd className="admin-listing-id">{detailValue(item.id)}</dd></div>
        </dl>
        <div className="admin-submission-description-block"><h3>Description</h3><p>{detailValue(item.description)}</p></div>
        {actionError && <p className="admin-action-error" role="alert">{actionError}</p>}
        <div className="admin-submission-actions">
          <button className="button button-dark admin-approve-button" type="button" disabled={busy} onClick={() => onApprove(item)} aria-busy={processing === 'approve'}>
            <Check size={15} /> {processing === 'approve' ? 'Approving…' : 'Approve'}
          </button>
          <button className="admin-reject-button" type="button" disabled={busy} onClick={() => onReject(item)}><X size={15} /> Reject</button>
          {busy && <span className="admin-action-progress" role="status">Saving moderation decision…</span>}
        </div>
      </div>
    </article>
  )
}

function AdminDashboardPage() {
  const [page, setPage] = useState(0)
  const [retry, setRetry] = useState(0)
  const [processing, setProcessing] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [successMessage, setSuccessMessage] = useState('')
  const [rejectionTarget, setRejectionTarget] = useState(null)
  const [rejectionReason, setRejectionReason] = useState('')
  const [rejectionError, setRejectionError] = useState('')
  const [result, setResult] = useState({ page: -1, retry: -1, state: 'loading', items: [], totalItems: 0, totalPages: 0, error: '' })
  const isCurrent = result.page === page && result.retry === retry
  const state = isCurrent ? result : { state: 'loading', items: [], totalItems: result.totalItems, totalPages: result.totalPages, error: '' }

  useEffect(() => {
    let active = true
    getPendingEquipment(page, PAGE_SIZE).then((response) => {
      if (!response || !Array.isArray(response.items)) throw new Error('The review queue returned an unexpected response.')
      if (active) {
        const totalPages = Math.max(0, Number(response.totalPages) || 0)
        const currentPage = Math.max(0, Number(response.currentPage) || 0)
        setResult({ page, retry, state: 'ready', items: response.items, totalItems: Math.max(0, Number(response.totalItems) || 0), totalPages, error: '' })
        if (currentPage !== page) setPage(Math.min(currentPage, Math.max(totalPages - 1, 0)))
      }
    }).catch((error) => {
      if (active) setResult({ page, retry, state: 'error', items: [], totalItems: 0, totalPages: 0, error: error instanceof Error ? error.message : 'Unable to load pending equipment.' })
    })
    return () => { active = false }
  }, [page, retry])

  const lastPage = Math.max(0, state.totalPages - 1)

  async function submitModeration(item, approved, note = '') {
    if (processing) return false
    const id = item.id
    setProcessing({ id, action: approved ? 'approve' : 'reject' })
    setActionError(null)
    setSuccessMessage('')

    try {
      await moderateEquipment(id, { approved, note })
      const remainingItems = state.items.filter((listing) => listing.id !== id)
      const totalItems = Math.max(0, state.totalItems - 1)
      const totalPages = Math.ceil(totalItems / PAGE_SIZE)
      setResult((current) => current.page === page
        ? { ...current, items: remainingItems, totalItems, totalPages }
        : current)
      setSuccessMessage(`“${item.title || 'Equipment listing'}” ${approved ? 'approved' : 'rejected'}.`)
      setRejectionTarget(null)
      setRejectionReason('')
      setRejectionError('')

      if (remainingItems.length === 0 && page > 0) setPage((current) => Math.max(0, current - 1))
      else setRetry((value) => value + 1)
      return true
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to save this moderation decision. Please try again.'
      if (!approved) setRejectionError(message)
      else setActionError({ id, message })
      return false
    } finally {
      setProcessing(null)
    }
  }

  function handleRejectSubmit(event) {
    event.preventDefault()
    const note = rejectionReason.trim()
    if (!note) {
      setRejectionError('Enter a rejection reason before submitting.')
      return
    }
    submitModeration(rejectionTarget, false, note)
  }

  return (
    <>
      <Header activePage="Admin Dashboard" />
      <main className="admin-dashboard-page">
        <div className="admin-dashboard-wrap">
          <nav className="my-listings-breadcrumb" aria-label="Breadcrumb"><Link to="/">Home</Link><span>/</span><span aria-current="page">Admin Dashboard</span></nav>
          <section className="admin-dashboard-intro">
            <div><p className="my-listings-eyebrow">Smart CHC administration</p><h1>Admin <em>Dashboard</em></h1><p className="my-listings-lede">Review equipment submissions before they appear in the marketplace.</p></div>
            <div className="admin-pending-summary"><span className="admin-summary-icon"><ClipboardList size={20} /></span><div><strong>{state.totalItems}</strong><span>Pending review</span></div></div>
          </section>

          <section className="admin-queue-section" aria-labelledby="admin-queue-heading">
            <div className="admin-queue-title"><div><p className="my-listings-eyebrow">Moderation queue</p><h2 id="admin-queue-heading">Equipment submissions</h2></div>{state.state === 'ready' && state.totalItems > 0 && <span className="admin-queue-count">{state.totalItems} total</span>}</div>
            {successMessage && <p className="auth-success admin-action-success" role="status">{successMessage}</p>}
            {state.state === 'loading' ? <div className="my-listings-state" role="status"><span className="my-listings-spinner" /><h2>Loading pending submissions</h2><p>Getting the latest equipment for review...</p></div>
              : state.state === 'error' ? <div className="my-listings-state" role="alert"><span className="admin-error-icon"><AlertCircle size={23} /></span><h2>We could not load the review queue.</h2><p>{state.error}</p><button className="button button-dark" type="button" onClick={() => setRetry((value) => value + 1)}>Try again</button></div>
                : state.items.length === 0 ? <div className="my-listings-state admin-queue-empty"><span className="my-listings-empty-icon"><ClipboardList size={25} /></span><h2>The queue is clear.</h2><p>There are no equipment submissions waiting for review right now.</p></div>
                  : <div className="admin-submission-list">{state.items.map((item, index) => <SubmissionCard
                    item={item}
                    key={item.id || `submission-${index}`}
                    processing={processing?.id === item.id ? processing.action : ''}
                    actionError={actionError?.id === item.id ? actionError.message : ''}
                    onApprove={(listing) => submitModeration(listing, true)}
                    onReject={(listing) => { setRejectionTarget(listing); setRejectionReason(''); setRejectionError('') }}
                  />)}</div>}
          </section>

          {state.state === 'ready' && state.totalPages > 1 && <nav className="admin-pagination" aria-label="Pending submissions pages">
            <button className="admin-page-button" type="button" disabled={page <= 0} onClick={() => setPage((current) => Math.max(0, current - 1))}><ArrowLeft size={16} /> Previous</button>
            <span>Page <strong>{Math.min(page + 1, state.totalPages)}</strong> of <strong>{state.totalPages}</strong></span>
            <button className="admin-page-button" type="button" disabled={page >= lastPage} onClick={() => setPage((current) => Math.min(lastPage, current + 1))}>Next <ArrowRight size={16} /></button>
          </nav>}
        </div>
      </main>
      {rejectionTarget && <div className="admin-dialog-backdrop">
        <section className="admin-rejection-dialog" role="dialog" aria-modal="true" aria-labelledby="admin-rejection-title">
          <button className="admin-dialog-close" type="button" aria-label="Close rejection dialog" disabled={Boolean(processing)} onClick={() => { setRejectionTarget(null); setRejectionError('') }}><X size={19} /></button>
          <p className="my-listings-eyebrow">Moderation decision</p>
          <h2 id="admin-rejection-title">Reject this listing?</h2>
          <p className="admin-dialog-copy">Provide a reason for rejecting <strong>{rejectionTarget.title || 'this equipment listing'}</strong>. The reason will be saved with the moderation record.</p>
          {rejectionError && <p className="admin-action-error" role="alert">{rejectionError}</p>}
          <form onSubmit={handleRejectSubmit}>
            <label className="admin-rejection-label" htmlFor="admin-rejection-reason">Rejection reason</label>
            <textarea id="admin-rejection-reason" value={rejectionReason} onChange={(event) => { setRejectionReason(event.target.value); if (rejectionError) setRejectionError('') }} rows={4} maxLength={1000} disabled={Boolean(processing)} aria-required="true" />
            <div className="admin-dialog-actions">
              <button className="admin-reject-button" type="button" disabled={Boolean(processing)} onClick={() => { setRejectionTarget(null); setRejectionError('') }}>Cancel</button>
              <button className="button button-dark" type="submit" disabled={Boolean(processing)}>{processing ? 'Rejecting…' : 'Confirm rejection'}</button>
            </div>
          </form>
        </section>
      </div>}
      <Footer />
    </>
  )
}

export default AdminDashboardPage
