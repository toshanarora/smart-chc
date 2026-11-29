import { useState } from 'react'
import { ArrowUpRight, Check, MapPin, Tractor } from 'lucide-react'
import { Link } from 'react-router-dom'

function EquipmentCard({ item }) {
  const [imageFailed, setImageFailed] = useState(!item.image)
  const brandModel = [item.brand, item.model].filter(Boolean).join(' · ')
  const rateUnit = item.rateUnit
    ? item.rateUnit.replaceAll('_', ' ').toLowerCase()
    : 'day'

  return (
    <article className="market-card">
      <div className="market-card-photo-wrap">
        {item.image && !imageFailed ? (
          <img
            className="market-card-photo"
            src={item.image}
            alt={item.alt || item.name}
            loading="lazy"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="market-card-image-fallback" role="img" aria-label="Equipment image unavailable">
            <Tractor size={38} strokeWidth={1.35} aria-hidden="true" />
            <span>Equipment photo unavailable</span>
          </div>
        )}
        <span className="market-demo-tag">Rental listing</span>
        <span className="market-category-tag">{item.category || 'Equipment'}</span>
      </div>
      <div className="market-card-content">
        <div className="market-card-title-row">
          <div>
            {brandModel && <p className="market-brand-model">{brandModel}</p>}
            <h3>{item.name}</h3>
          </div>
          <p className="market-rate">
            <strong>{Number.isFinite(item.rate) ? `₹${item.rate.toLocaleString('en-IN')}` : 'Rate unavailable'}</strong>
            {Number.isFinite(item.rate) && <span>/ {rateUnit}</span>}
          </p>
        </div>
        <p className="market-location"><MapPin size={15} /> {item.location || 'Location not specified'}</p>
        <div className="market-card-meta">
          {item.specification && <span>{item.specification}</span>}
          {item.ownerOperated && <span><Check size={12} /> Owner operated</span>}
          {item.deliveryAvailable && <span><Check size={12} /> Delivery may be arranged</span>}
        </div>
        <Link className="market-view-button" to={`/equipment/${item.id}`} aria-label={`View details for ${item.name}`}>
          View details <ArrowUpRight size={16} />
        </Link>
      </div>
    </article>
  )
}

export default EquipmentCard
