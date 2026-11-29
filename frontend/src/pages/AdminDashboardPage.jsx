import { useEffect, useState } from 'react'
import { AlertCircle, ArrowLeft, ArrowRight, ClipboardList, MapPin, Tractor } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getPendingEquipment } from '../services/api.js'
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

function SubmissionCard({ item }) {
  const title = item.title || 'Untitled equipment'
  const location = typeof item.location === 'string' ? item.location.trim() : ''
  const owner = typeof item.ownerDisplayName === 'string' ? item.ownerDisplayName.trim() : ''
  const year = item.year === null || item.year === undefined || item.year === '' ? '' : String(item.year)

  return (
    <article className="admin-submission-card">
      <div className="admin-submission-icon" aria-hidden="true"><Tractor size={25} strokeWidth={1.5} /></div>
      <div className="admin-submission-main">
        <div className="admin-submission-heading">
          <div><p className="admin-submission-category">{item.category || 'Equipment'}</p><h2>{title}</h2></div>
          <span className="admin-status-badge">Pending review</span>
        </div>
        <div className="admin-submission-facts">
          {owner && <span><small>Submitted by</small>{owner}</span>}
          <span><small>Rate</small>{displayRate(item)}</span>
          {item.condition && <span><small>Condition</small>{String(item.condition).toLowerCase()}</span>}
          {year && <span><small>Year</small>{year}</span>}
          {location && <span className="admin-submission-location"><MapPin size={14} /><span>{location}</span></span>}
          <span><small>Submitted</small>{displayDate(item.createdAt)}</span>
        </div>
        {item.description && <p className="admin-submission-description">{item.description}</p>}
      </div>
    </article>
  )
}

function AdminDashboardPage() {
  const [page, setPage] = useState(0)
  const [retry, setRetry] = useState(0)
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
            {state.state === 'loading' ? <div className="my-listings-state" role="status"><span className="my-listings-spinner" /><h2>Loading pending submissions</h2><p>Getting the latest equipment for review...</p></div>
              : state.state === 'error' ? <div className="my-listings-state" role="alert"><span className="admin-error-icon"><AlertCircle size={23} /></span><h2>We could not load the review queue.</h2><p>{state.error}</p><button className="button button-dark" type="button" onClick={() => setRetry((value) => value + 1)}>Try again</button></div>
                : state.items.length === 0 ? <div className="my-listings-state admin-queue-empty"><span className="my-listings-empty-icon"><ClipboardList size={25} /></span><h2>The queue is clear.</h2><p>There are no equipment submissions waiting for review right now.</p></div>
                  : <div className="admin-submission-list">{state.items.map((item, index) => <SubmissionCard item={item} key={item.id || `submission-${index}`} />)}</div>}
          </section>

          {state.state === 'ready' && state.totalPages > 1 && <nav className="admin-pagination" aria-label="Pending submissions pages">
            <button className="admin-page-button" type="button" disabled={page <= 0} onClick={() => setPage((current) => Math.max(0, current - 1))}><ArrowLeft size={16} /> Previous</button>
            <span>Page <strong>{Math.min(page + 1, state.totalPages)}</strong> of <strong>{state.totalPages}</strong></span>
            <button className="admin-page-button" type="button" disabled={page >= lastPage} onClick={() => setPage((current) => Math.min(lastPage, current + 1))}>Next <ArrowRight size={16} /></button>
          </nav>}
        </div>
      </main>
      <Footer />
    </>
  )
}

export default AdminDashboardPage
