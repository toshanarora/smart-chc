import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, CalendarDays, ChevronRight, MapPin, ShieldCheck, Tractor, Truck } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { createRentalRequest, getEquipmentAvailability, getEquipmentById } from '../services/api.js'
import { calculateRentalEstimate } from '../utils/rentalEstimate.js'
import { Footer, Header } from './HomePage.jsx'

function selectPrimaryImage(images) {
  if (!Array.isArray(images) || images.length === 0) return null

  return [...images].sort((first, second) => {
    const primaryDifference = Number(Boolean(second?.primary)) - Number(Boolean(first?.primary))
    if (primaryDifference !== 0) return primaryDifference
    return (first?.displayOrder ?? 0) - (second?.displayOrder ?? 0)
  })[0]
}

function normalizeEquipment(data) {
  const title = typeof data.title === 'string' && data.title.trim() ? data.title : 'Equipment listing'
  const district = typeof data.district === 'string' ? data.district.trim() : ''
  const state = typeof data.state === 'string' ? data.state.trim() : ''
  const numericRate = data.rateAmount === null || data.rateAmount === undefined || data.rateAmount === ''
    ? null
    : Number(data.rateAmount)
  const primaryImage = selectPrimaryImage(data.images)
  const specifications = typeof data.specifications === 'string'
    ? parseSpecifications(data.specifications)
    : data.specifications

  return {
    id: data.id,
    name: title,
    description: typeof data.description === 'string' ? data.description : '',
    brand: typeof data.brand === 'string' ? data.brand : '',
    model: typeof data.model === 'string' ? data.model : '',
    year: data.year ?? null,
    condition: typeof data.condition === 'string' ? data.condition : '',
    specifications,
    rate: Number.isFinite(numericRate) ? numericRate : null,
    rateUnit: typeof data.rateUnit === 'string' ? data.rateUnit : '',
    currency: typeof data.currency === 'string' ? data.currency : '',
    ownerOperated: data.operatorAvailable === true,
    deliveryAvailable: data.deliveryAvailable === true,
    category: typeof data.category === 'string' ? data.category : '',
    location: [district, state].filter(Boolean).join(', '),
    image: '',
    alt: typeof primaryImage?.altText === 'string' && primaryImage.altText.trim()
      ? primaryImage.altText
      : `${title} equipment`,
  }
}

function parseSpecifications(value) {
  try {
    return JSON.parse(value)
  } catch {
    return value
  }
}

function getSpecificationEntries(specifications) {
  if (specifications === null || specifications === undefined || specifications === '') return []

  if (Array.isArray(specifications)) {
    return specifications.map((value, index) => [`Specification ${index + 1}`, value])
  }

  if (typeof specifications === 'object') return Object.entries(specifications)
  return [['Specifications', specifications]]
}

function readableLabel(value) {
  return String(value)
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replaceAll('_', ' ')
    .replace(/^\w/, (firstLetter) => firstLetter.toUpperCase())
}

function readableValue(value) {
  if (value === null || value === undefined) return 'Not specified'
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value)
    } catch {
      return 'Not specified'
    }
  }
  return String(value)
}

function formatRate(amount, currency) {
  if (!Number.isFinite(amount)) return 'Rate unavailable'
  if (!currency) return `${amount.toLocaleString('en-IN')} (currency not specified)`

  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency.toUpperCase(),
      maximumFractionDigits: 2,
    }).format(amount)
  } catch {
    return `${currency} ${amount.toLocaleString('en-IN')}`
  }
}

function formatRateUnit(rateUnit) {
  return rateUnit ? rateUnit.replaceAll('_', ' ').toLowerCase() : 'Unit not specified'
}

function todayInputDate() {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function isNotFoundError(error) {
  const status = error?.status ?? error?.response?.status
  if (Number(status) === 404) return true

  const message = typeof error?.message === 'string' ? error.message.trim() : ''
  if (/^(?:request failed\s*\(\s*404\b|404\b|http\s+404\b)/i.test(message)) return true
  if (/\bstatus\s*[:=]?\s*404\b/i.test(message)) return true
  if (/^(?:equipment|listing)(?:\s+with\s+id\s+[\w-]+)?\s+not found\.?$/i.test(message)) return true
  return /^not found\.?$/i.test(message)
}

function EquipmentPhoto({ item }) {
  const [imageFailed, setImageFailed] = useState(!item.image)

  return (
    <div className={`detail-photo ${imageFailed ? 'detail-photo-fallback' : ''}`}>
      {imageFailed ? (
        <div className="detail-image-message"><Tractor size={38} strokeWidth={1.3} /><span>Equipment photo unavailable</span></div>
      ) : (
        <img src={item.image} alt={item.alt || item.name} onError={() => setImageFailed(true)} />
      )}
      <span className="detail-photo-caption">Equipment photo</span>
    </div>
  )
}

function RentalRatePanel({ item }) {
  const { isAuthenticated } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [message, setMessage] = useState('')
  const [availability, setAvailability] = useState({ dateKey: '', status: 'not-checked', message: '' })
  const [availabilityError, setAvailabilityError] = useState('')
  const [dateError, setDateError] = useState('')
  const [requestError, setRequestError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [requestSent, setRequestSent] = useState(false)
  const availabilitySequence = useRef(0)
  const submissionLock = useRef(false)
  const today = todayInputDate()
  const dateKey = `${item.id || ''}:${startDate}:${endDate}`
  const availabilityStatus = availability.dateKey === dateKey ? availability.status : 'not-checked'
  const validRate = Number.isFinite(item.rate) && item.rate > 0
  const estimate = startDate && endDate
    ? calculateRentalEstimate(startDate, endDate, validRate ? item.rate : 0)
    : { days: 0, total: 0, error: null }
  const dateRangeError = startDate && startDate < today
    ? 'The start date cannot be in the past.'
    : endDate && endDate < today
      ? 'The end date cannot be in the past.'
      : startDate && endDate && estimate.error
        ? estimate.error
        : startDate && endDate && estimate.days === 0
          ? 'Choose a valid date range.'
          : ''
  const datesComplete = Boolean(startDate && endDate)
  const datesValid = datesComplete && !dateRangeError

  function changeStartDate(value) {
    availabilitySequence.current += 1
    setStartDate(value)
    if (value && endDate && endDate < value) setEndDate(value)
    setAvailability({ dateKey: '', status: 'not-checked', message: '' })
    setAvailabilityError('')
    setDateError('')
    setRequestError('')
  }

  function changeEndDate(value) {
    availabilitySequence.current += 1
    setEndDate(value)
    setAvailability({ dateKey: '', status: 'not-checked', message: '' })
    setAvailabilityError('')
    setDateError('')
    setRequestError('')
  }

  async function checkAvailability() {
    if (!datesComplete) {
      setDateError('Choose both rental dates before checking availability.')
      return
    }
    if (!datesValid) {
      setDateError(dateRangeError)
      return
    }

    const sequence = ++availabilitySequence.current
    setAvailability({ dateKey, status: 'checking', message: 'Checking these dates...' })
    setAvailabilityError('')
    setDateError('')
    setRequestError('')

    try {
      const result = await getEquipmentAvailability(item.id, startDate, endDate)
      if (sequence !== availabilitySequence.current) return
      if (typeof result?.available !== 'boolean') throw new Error('Availability could not be confirmed. Please try again.')
      setAvailability({
        dateKey,
        status: result.available ? 'available' : 'unavailable',
        message: result.available
          ? 'These dates are available to request. The owner confirms the final booking.'
          : 'These dates are booked or blocked. Try another date range; other dates may still be available.',
      })
    } catch (error) {
      if (sequence !== availabilitySequence.current) return
      setAvailability({ dateKey, status: 'error', message: '' })
      setAvailabilityError(error instanceof Error ? error.message : 'Availability could not be checked. Please try again.')
    }
  }

  async function submitRequest(event) {
    event.preventDefault()
    if (submissionLock.current || requestSent) return

    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } })
      return
    }

    if (!datesComplete || !datesValid) {
      setDateError(!datesComplete ? 'Choose both rental dates.' : dateRangeError)
      return
    }
    if (availabilityStatus !== 'available') {
      setRequestError('Check that these dates are available before sending a request.')
      return
    }

    submissionLock.current = true
    setIsSubmitting(true)
    setRequestError('')
    const payload = {
      equipmentId: item.id,
      startDate,
      endDate,
      ...(message.trim() ? { message: message.trim() } : {}),
    }

    try {
      await createRentalRequest(payload)
      setRequestSent(true)
      setAvailability({ dateKey, status: 'not-checked', message: '' })
    } catch (error) {
      setRequestError(error?.status === 409
        ? 'These dates are no longer available. Check availability again before retrying.'
        : error instanceof Error
          ? error.message
          : 'Your rental request could not be sent. Please try again.')
      if (error?.status === 409) {
        setAvailability({ dateKey: '', status: 'not-checked', message: '' })
      }
    } finally {
      submissionLock.current = false
      setIsSubmitting(false)
    }
  }

  return (
    <aside className="detail-rental-card" aria-labelledby="rental-panel-heading">
      <p className="detail-rental-kicker">Rental rate</p>
      <h2 id="rental-panel-heading"><strong>{formatRate(item.rate, item.currency)}</strong><span> / {formatRateUnit(item.rateUnit)}</span></h2>
      {requestSent ? (
        <p className="detail-request-message" role="status">Your rental request was sent. It is awaiting the equipment owner’s approval.</p>
      ) : (
        <form className="detail-rental-form" onSubmit={submitRequest} noValidate>
          <p className="detail-rental-note">Check the dates you need to see availability and estimate the rental total.</p>
          <div className="detail-date-fields">
            <label htmlFor="rental-start-date">Start date
              <span><CalendarDays size={15} /><input id="rental-start-date" type="date" value={startDate} min={today} onChange={(event) => changeStartDate(event.target.value)} disabled={isSubmitting} required /></span>
            </label>
            <label htmlFor="rental-end-date">End date
              <span><CalendarDays size={15} /><input id="rental-end-date" type="date" value={endDate} min={startDate || today} onChange={(event) => changeEndDate(event.target.value)} disabled={isSubmitting} required /></span>
            </label>
          </div>
          {(dateError || dateRangeError) && <p className="detail-date-error" role="alert">{dateError || dateRangeError}</p>}

          <div className="detail-estimate">
            <div className="detail-estimate-row"><span>Duration</span><strong>{estimate.days > 0 && !estimate.error ? `${estimate.days} ${estimate.days === 1 ? 'day' : 'days'}` : 'Select valid dates'}</strong></div>
            <div className="detail-estimate-row detail-estimate-total"><span>Estimated total</span><strong>{estimate.days > 0 && !estimate.error && validRate ? formatRate(estimate.total, item.currency) : 'Not available'}</strong></div>
            {estimate.days > 0 && !validRate && <p className="detail-estimate-note">The rate is unavailable for an estimate. The server will calculate the request using the current listing rate.</p>}
          </div>

          <button className="button detail-availability-button" type="button" onClick={checkAvailability} disabled={!datesValid || isSubmitting || availabilityStatus === 'checking'}>
            {availabilityStatus === 'checking' ? 'Checking dates...' : availabilityStatus === 'available' ? 'Check again' : 'Check availability'}
          </button>
          <p className={`detail-availability-state is-${availabilityStatus}`} role={availabilityStatus === 'error' || availabilityStatus === 'unavailable' ? 'alert' : 'status'}>
            {availabilityStatus === 'error' ? availabilityError : availability.message || (availabilityStatus === 'not-checked' ? 'Availability has not been checked for these dates.' : '')}
          </p>

          <label className="detail-rental-message-field" htmlFor="rental-message">Message to the equipment owner <span>Optional</span></label>
          <textarea id="rental-message" value={message} maxLength={2000} rows={3} onChange={(event) => setMessage(event.target.value)} disabled={isSubmitting} placeholder="Share any details about your rental request." />
          <small className="detail-message-count">{message.length}/2000 characters</small>
          {requestError && <p className="detail-request-message is-error" role="alert">{requestError}</p>}
          <button className="button button-dark detail-request-button" type="submit" disabled={isSubmitting || !datesValid || availabilityStatus !== 'available'}>
            {isSubmitting ? 'Sending request...' : isAuthenticated ? 'Request to rent' : 'Log in to request rental'}
          </button>
        </form>
      )}
      <p className="detail-rental-disclaimer"><ShieldCheck size={15} /> Confirm rental dates and terms with the equipment provider.</p>
    </aside>
  )
}

function EquipmentDetails({ item }) {
  const specificationEntries = getSpecificationEntries(item.specifications)

  return (
    <section className="detail-info-section" aria-labelledby="equipment-overview-heading">
      <p className="detail-section-kicker">Equipment overview</p>
      <h2 id="equipment-overview-heading">Built for the work ahead.</h2>
      <p className="detail-description">{item.description || 'No description has been provided for this listing.'}</p>
      <dl className="detail-spec-list">
        <div><dt>Category</dt><dd>{item.category || 'Not specified'}</dd></div>
        <div><dt>Brand</dt><dd>{item.brand || 'Not specified'}</dd></div>
        <div><dt>Model</dt><dd>{item.model || 'Not specified'}</dd></div>
        {item.year !== null && item.year !== undefined && <div><dt>Year</dt><dd>{item.year}</dd></div>}
        {item.condition && <div><dt>Condition</dt><dd>{item.condition}</dd></div>}
        {specificationEntries.map(([label, value]) => (
          <div key={label}><dt>{readableLabel(label)}</dt><dd>{readableValue(value)}</dd></div>
        ))}
        <div><dt>Location</dt><dd>{item.location || 'Not specified'}</dd></div>
      </dl>
      <div className="detail-provision-list">
        <div><Tractor size={18} /><span><strong>Operator</strong><small>{item.ownerOperated ? 'Owner operated' : 'Not owner operated'}</small></span></div>
        <div><Truck size={18} /><span><strong>Delivery</strong><small>{item.deliveryAvailable ? 'Delivery available' : 'Delivery not listed'}</small></span></div>
      </div>
    </section>
  )
}

function LoadingState() {
  return (
    <>
      <Header activePage="Browse" />
      <main className="detail-not-found" role="status">
        <p className="detail-section-kicker">Loading listing</p>
        <h1>Loading equipment details...</h1>
      </main>
      <Footer isMarketplace />
    </>
  )
}

function ErrorState({ message, onRetry }) {
  return (
    <>
      <Header activePage="Browse" />
      <main className="detail-not-found" role="alert">
        <p className="detail-section-kicker">Unable to load listing</p>
        <h1>We could not load this equipment.</h1>
        <p>{message}</p>
        <button className="button button-dark" type="button" onClick={onRetry}>Try again</button>
        <Link to="/equipment" className="detail-back-link"><ArrowLeft size={16} /> Back to marketplace</Link>
      </main>
      <Footer isMarketplace />
    </>
  )
}

function NotFound() {
  return (
    <>
      <Header activePage="Browse" />
      <main className="detail-not-found">
        <p className="detail-section-kicker">Listing not found</p>
        <h1>We couldn't find that equipment.</h1>
        <p>The listing may have been removed or is no longer available.</p>
        <Link to="/equipment" className="button button-dark"><ArrowLeft size={16} /> Back to marketplace</Link>
      </main>
      <Footer isMarketplace />
    </>
  )
}

function EquipmentDetailPage() {
  const { id } = useParams()
  const [retryCount, setRetryCount] = useState(0)
  const [result, setResult] = useState({ key: '', status: 'loading', item: null, error: '' })
  const requestKey = `${id ?? ''}:${retryCount}`
  const currentResult = result.key === requestKey
    ? result
    : { status: 'loading', item: null, error: '' }

  useEffect(() => {
    let isActive = true
    setResult({ key: requestKey, status: 'loading', item: null, error: '' })

    async function loadEquipment() {
      try {
        const response = await getEquipmentById(id)
        if (!response || typeof response !== 'object' || Array.isArray(response)) {
          throw new Error('The equipment service returned an unexpected response.')
        }

        if (isActive) {
          setResult({ key: requestKey, status: 'ready', item: normalizeEquipment(response), error: '' })
        }
      } catch (requestError) {
        if (isActive) {
          setResult({
            key: requestKey,
            status: isNotFoundError(requestError) ? 'not-found' : 'error',
            item: null,
            error: requestError instanceof Error
              ? requestError.message
              : 'Please check your connection and try again.',
          })
        }
      }
    }

    loadEquipment()

    return () => {
      isActive = false
    }
  }, [id, requestKey])

  if (currentResult.status === 'loading') return <LoadingState />
  if (currentResult.status === 'not-found') return <NotFound />
  if (currentResult.status === 'error') {
    return <ErrorState message={currentResult.error} onRetry={() => setRetryCount((count) => count + 1)} />
  }

  const item = currentResult.item
  const subtitle = [item.brand, item.model, item.category].filter(Boolean).join(' · ')

  return (
    <>
      <Header activePage="Browse" />
      <main className="equipment-detail-page">
        <div className="detail-page-wrap">
          <nav className="detail-breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link><ChevronRight size={14} />
            <Link to="/equipment">Browse equipment</Link><ChevronRight size={14} />
            <span aria-current="page">{item.name}</span>
          </nav>
          <div className="detail-title-row">
            <div>
              <p className="detail-sample-label"><span /> Active marketplace listing</p>
              <h1>{item.name}</h1>
              {subtitle && <p className="detail-subtitle">{subtitle}</p>}
            </div>
            <p className="detail-location"><MapPin size={16} /> {item.location || 'Location not specified'}</p>
          </div>
          <div className="detail-main-grid">
            <div className="detail-primary-column">
              <EquipmentPhoto key={item.id} item={item} />
              <EquipmentDetails item={item} />
            </div>
            <RentalRatePanel item={item} />
          </div>
        </div>
      </main>
      <Footer isMarketplace />
    </>
  )
}

export default EquipmentDetailPage
