import { useEffect, useState } from 'react'
import { ArrowLeft, ChevronRight, MapPin, ShieldCheck, Tractor, Truck } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { getEquipmentById } from '../services/api.js'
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
  return (
    <aside className="detail-rental-card" aria-labelledby="rental-panel-heading">
      <p className="detail-rental-kicker">Rental rate</p>
      <h2 id="rental-panel-heading"><strong>{formatRate(item.rate, item.currency)}</strong><span> / {formatRateUnit(item.rateUnit)}</span></h2>
      <p className="detail-rental-note">A rental estimate is not available for this listing yet.</p>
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
