import { useEffect, useState } from 'react'
import { ArrowRight, MapPin, Tractor } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getMyListings } from '../services/api.js'
import { Footer, Header } from './HomePage.jsx'

function usableImage(value) {
  if (typeof value !== 'string' || !value.trim()) return ''
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : ''
  } catch {
    return ''
  }
}

function formatRate(amount, currency) {
  const value = Number(amount)
  if (amount === null || amount === undefined || amount === '' || !Number.isFinite(value)) return 'Rate unavailable'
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

function readableStatus(status) {
  const value = typeof status === 'string' && status.trim() ? status.trim() : 'UNKNOWN'
  return value.toLowerCase().split('_').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ')
}

function ListingImage({ listing }) {
  const [failed, setFailed] = useState(!listing.image)

  return (
    <div className={`my-listing-photo ${failed ? 'my-listing-photo-fallback' : ''}`}>
      {failed
        ? <div className="my-listing-image-message"><Tractor size={36} strokeWidth={1.3} /><span>Equipment photo unavailable</span></div>
        : <img src={listing.image} alt={`${listing.title} equipment`} loading="lazy" onError={() => setFailed(true)} />}
    </div>
  )
}

function formatRemovedDate(value) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? ''
    : new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(date)
}

function ListingCard({ item }) {
  const brandModel = [item.brand, item.model].filter(Boolean).join(' · ')
  const year = item.year === null || item.year === undefined || item.year === '' ? '' : String(item.year)
  const statusValue = typeof item.status === 'string' ? item.status.toLowerCase() : ''
  const knownStatuses = ['pending_review', 'active', 'rejected', 'draft', 'paused', 'removed']
  const statusClass = knownStatuses.includes(statusValue) ? statusValue : 'unknown'
  const location = typeof item.location === 'string' ? item.location.trim() : ''
  const rateUnit = item.rateUnit ? String(item.rateUnit).replaceAll('_', ' ').toLowerCase() : ''
  const removedDateText = formatRemovedDate(item.removedAt)

  return (
    <article className="my-listing-card">
      <ListingImage listing={item} />
      <div className="my-listing-card-content">
        <div className="my-listing-card-topline">
          <span className="my-listing-category">{item.category || 'Equipment'}</span>
          <span className={`my-listing-status status-${statusClass}`} aria-label={`Status: ${readableStatus(item.status)}`}>{readableStatus(item.status)}</span>
        </div>
        <div className="my-listing-title-row">
          <div className="my-listing-heading">
            {brandModel && <p className="my-listing-brand">{brandModel}</p>}
            <h2>{item.title || 'Untitled equipment'}</h2>
          </div>
          <p className="my-listing-rate"><strong>{formatRate(item.rateAmount, item.currency)}</strong>{rateUnit && <span>/ {rateUnit}</span>}</p>
        </div>
        {item.description && <p className="my-listing-description">{item.description}</p>}
        {statusValue === 'rejected' && <div className="my-listing-rejection" role="note">
          <strong>Admin feedback</strong>
          <p>{typeof item.moderationNote === 'string' && item.moderationNote.trim() ? item.moderationNote : 'No rejection reason was provided. You can still correct the details and resubmit this listing.'}</p>
          {item.id && <Link className="my-listing-resubmit" to={`/list-equipment?resubmit=${encodeURIComponent(item.id)}`}>Edit &amp; Resubmit <ArrowRight size={15} /></Link>}
        </div>}
        {statusValue === 'removed' && <div className="my-listing-removed" role="note">
          <strong>Removed by administration{removedDateText ? ` · ${removedDateText}` : ''}</strong>
          <p>{typeof item.removalReason === 'string' && item.removalReason.trim() ? `Reason: ${item.removalReason}` : 'This listing was removed by Smart CHC administration and is no longer publicly visible.'}</p>
        </div>}
        <div className="my-listing-facts">
          {item.condition && <span><small>Condition</small>{String(item.condition).toLowerCase()}</span>}
          {year && <span><small>Year</small>{year}</span>}
          {location && <span className="my-listing-location"><MapPin size={14} /><span>{location}</span></span>}
        </div>
      </div>
    </article>
  )
}

function MyListingsPage() {
  const [retryCount, setRetryCount] = useState(0)
  const [result, setResult] = useState({ key: '', status: 'loading', listings: [], error: '' })
  const requestKey = String(retryCount)
  const currentResult = result.key === requestKey
    ? result
    : { status: 'loading', listings: [], error: '' }

  useEffect(() => {
    let active = true

    async function loadListings() {
      try {
        const response = await getMyListings()
        if (!Array.isArray(response)) throw new Error('The listings service returned an unexpected response.')
        const listings = response.map((record) => ({
          ...record,
          image: usableImage(record?.image ?? record?.primaryImageKey ?? record?.storageKey),
        }))
        if (active) setResult({ key: requestKey, status: 'ready', listings, error: '' })
      } catch (error) {
        if (active) {
          setResult({
            key: requestKey,
            status: 'error',
            listings: [],
            error: error instanceof Error ? error.message : 'Unable to load your listings. Please try again.',
          })
        }
      }
    }

    loadListings()
    return () => { active = false }
  }, [requestKey])

  const count = currentResult.listings.length

  return (
    <>
      <Header activePage="My Listings" />
      <main className="my-listings-page">
        <div className="my-listings-wrap">
          <nav className="my-listings-breadcrumb" aria-label="Breadcrumb"><Link to="/">Home</Link><span>/</span><span aria-current="page">My Listings</span></nav>
          <section className="my-listings-intro">
            <div>
              <p className="my-listings-eyebrow">Your equipment, all in one place</p>
              <h1>My <em>Listings</em></h1>
              <p className="my-listings-lede">Keep track of the equipment you have shared with the Smart CHC community.</p>
            </div>
            {currentResult.status === 'ready' && <p className="my-listings-count"><strong>{count}</strong><span>{count === 1 ? 'total listing' : 'total listings'}</span></p>}
          </section>

          {currentResult.status === 'loading' ? (
            <div className="my-listings-state" role="status"><span className="my-listings-spinner" /><h2>Loading your listings</h2><p>Getting your equipment details...</p></div>
          ) : currentResult.status === 'error' ? (
            <div className="my-listings-state" role="alert"><h2>We could not load your listings.</h2><p>{currentResult.error}</p><button className="button button-dark" type="button" onClick={() => setRetryCount((value) => value + 1)}>Try again</button></div>
          ) : count === 0 ? (
            <div className="my-listings-state my-listings-empty"><span className="my-listings-empty-icon"><Tractor size={27} strokeWidth={1.4} /></span><h2>Your listings will appear here.</h2><p>You haven't added any equipment yet. Create your first listing to share your equipment with nearby farmers.</p><Link className="button button-dark" to="/list-equipment">List equipment <ArrowRight size={16} /></Link></div>
          ) : (
            <section className="my-listings-results" aria-label="Your equipment listings" aria-live="polite">
              <div className="my-listings-grid">{currentResult.listings.map((item, index) => <ListingCard item={item} key={item.id || `listing-${index}`} />)}</div>
            </section>
          )}
        </div>
      </main>
      <Footer />
    </>
  )
}

export default MyListingsPage
