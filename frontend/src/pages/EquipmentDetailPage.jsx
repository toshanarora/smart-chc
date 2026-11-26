import { useState } from 'react'
import { ArrowLeft, ArrowRight, CalendarDays, ChevronRight, MapPin, ShieldCheck, Tractor, Truck } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import EquipmentCard from '../components/equipment/EquipmentCard.jsx'
import { demoEquipment } from '../data/equipment.js'
import { calculateRentalEstimate } from '../utils/rentalEstimate.js'
import { Footer, Header } from './HomePage.jsx'

function getLocalDateString() {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function EquipmentPhoto({ item }) {
  const [imageFailed, setImageFailed] = useState(false)

  return (
    <div className={`detail-photo ${imageFailed ? 'detail-photo-fallback' : ''}`}>
      {imageFailed ? (
        <div className="detail-image-message"><Tractor size={38} strokeWidth={1.3} /><span>Equipment photo unavailable</span></div>
      ) : (
        <img src={item.image} alt={item.alt || item.name} onError={() => setImageFailed(true)} />
      )}
      <span className="detail-photo-caption">Sample listing photo</span>
    </div>
  )
}

function RentalRequestPanel({ item }) {
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [requestMessage, setRequestMessage] = useState('')
  const today = getLocalDateString()
  const estimate = calculateRentalEstimate(startDate, endDate, item.rate)

  function handleSubmit(event) {
    event.preventDefault()
    if (!startDate || !endDate) {
      setRequestMessage('Select both a start date and a return date to see an estimate.')
      return
    }
    if (estimate.error) {
      setRequestMessage(estimate.error)
      return
    }
    setRequestMessage('Demo only: no request was sent. Rental requests will be available when the backend is connected.')
  }

  function updateDate(setDate, value) {
    setDate(value)
    setRequestMessage('')
  }

  return (
    <aside className="detail-rental-card" aria-labelledby="rental-panel-heading">
      <p className="detail-rental-kicker">Sample rental rate</p>
      <h2 id="rental-panel-heading"><strong>₹{item.rate.toLocaleString('en-IN')}</strong><span> / day</span></h2>
      <p className="detail-rental-note">Estimate only. No live availability is connected.</p>
      <form onSubmit={handleSubmit}>
        <div className="detail-date-fields">
          <label htmlFor="rental-start">Start date
            <span><CalendarDays size={16} /><input id="rental-start" type="date" min={today} value={startDate} onChange={(event) => updateDate(setStartDate, event.target.value)} required /></span>
          </label>
          <label htmlFor="rental-end">Return date
            <span><CalendarDays size={16} /><input id="rental-end" type="date" min={startDate || today} value={endDate} onChange={(event) => updateDate(setEndDate, event.target.value)} required /></span>
          </label>
        </div>
        {estimate.error && <p className="detail-date-error" role="alert">{estimate.error}</p>}
        <div className="detail-estimate-row"><span>Rental days</span><strong>{estimate.days || '—'}</strong></div>
        <div className="detail-estimate-row detail-estimate-total"><span>Estimated total</span><strong>{estimate.days ? `₹${estimate.total.toLocaleString('en-IN')}` : '—'}</strong></div>
        <button className="button button-dark detail-request-button" type="submit">Request rental <ArrowRight size={16} /></button>
        {requestMessage && <p className={`detail-request-message ${estimate.error || !startDate || !endDate ? 'is-error' : ''}`} role={estimate.error || !startDate || !endDate ? 'alert' : 'status'}>{requestMessage}</p>}
      </form>
      <p className="detail-rental-disclaimer"><ShieldCheck size={15} /> This is a demonstration. No booking or payment will be made.</p>
    </aside>
  )
}

function EquipmentDetails({ item }) {
  return (
    <section className="detail-info-section" aria-labelledby="equipment-overview-heading">
      <p className="detail-section-kicker">Equipment overview</p>
      <h2 id="equipment-overview-heading">Built for the work ahead.</h2>
      <p className="detail-description">{item.description || 'More equipment details will be added when the owner profile is connected.'}</p>
      <dl className="detail-spec-list">
        <div><dt>Category</dt><dd>{item.category}</dd></div>
        <div><dt>Brand</dt><dd>{item.brand}</dd></div>
        <div><dt>Model</dt><dd>{item.model}</dd></div>
        {item.specification && <div><dt>Specifications</dt><dd>{item.specification}</dd></div>}
        {item.condition && <div><dt>Condition</dt><dd>{item.condition}</dd></div>}
        <div><dt>Location</dt><dd>{item.location}</dd></div>
      </dl>
      <div className="detail-provision-list">
        <div><Tractor size={18} /><span><strong>Operator</strong><small>{item.ownerOperated ? 'Owner operated' : 'Not specified in this sample listing'}</small></span></div>
        <div><Truck size={18} /><span><strong>Delivery</strong><small>{item.deliveryAvailable ? 'May be arranged' : 'Not specified in this sample listing'}</small></span></div>
      </div>
      {item.rentalTerms && <div className="detail-terms"><h3>Rental terms</h3><p>{item.rentalTerms}</p></div>}
    </section>
  )
}

function OwnerInformation({ item }) {
  const ownerName = item.owner?.name
  return (
    <section className="detail-owner-section" aria-labelledby="owner-heading">
      <div className="detail-owner-icon"><MapPin size={19} /></div>
      <div><p className="detail-section-kicker">Equipment owner</p><h2 id="owner-heading">{ownerName || 'Owner information not included'}</h2>
        <p>{ownerName ? (item.owner.location || item.location) : 'Owner name and profile details are not part of this demonstration listing.'}</p>
      </div>
    </section>
  )
}

function RelatedEquipment({ item }) {
  const sameCategory = demoEquipment.filter((candidate) => candidate.id !== item.id && candidate.category === item.category)
  const related = sameCategory.length ? sameCategory.slice(0, 3) : demoEquipment.filter((candidate) => candidate.id !== item.id).slice(0, 3)

  return (
    <section className="detail-related" aria-labelledby="related-heading">
      <div className="detail-related-heading"><div><p className="detail-section-kicker">Keep exploring</p><h2 id="related-heading">{sameCategory.length ? `More ${item.category.toLowerCase()}` : 'More equipment to explore'}</h2></div>
        <Link to="/equipment" className="detail-back-link">Browse all equipment <ArrowRight size={16} /></Link>
      </div>
      {!sameCategory.length && <p className="detail-related-note">There are no other sample listings in this category yet.</p>}
      <div className="market-grid detail-related-grid">{related.map((candidate) => <EquipmentCard key={candidate.id} item={candidate} />)}</div>
    </section>
  )
}

function NotFound() {
  return (
    <>
      <Header activePage="Browse" />
      <main className="detail-not-found"><p className="detail-section-kicker">Listing not found</p><h1>We couldn't find that equipment.</h1><p>The link may be incorrect, or this sample listing may have been removed.</p><Link to="/equipment" className="button button-dark"><ArrowLeft size={16} /> Back to equipment</Link></main>
      <Footer isMarketplace />
    </>
  )
}

function EquipmentDetailPage() {
  const { id } = useParams()
  const item = demoEquipment.find((equipment) => equipment.id === id)

  if (!item) return <NotFound />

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
            <div><p className="detail-sample-label"><span /> Demonstration listing</p><h1>{item.name}</h1><p className="detail-subtitle">{item.brand} · {item.model} <span>·</span> {item.category}</p></div>
            <p className="detail-location"><MapPin size={16} /> {item.location}</p>
          </div>
          <div className="detail-main-grid">
            <div className="detail-primary-column">
              <EquipmentPhoto key={item.id} item={item} />
              <EquipmentDetails item={item} />
              <OwnerInformation item={item} />
            </div>
            <RentalRequestPanel key={item.id} item={item} />
          </div>
          <RelatedEquipment item={item} />
        </div>
      </main>
      <Footer isMarketplace />
    </>
  )
}

export default EquipmentDetailPage
