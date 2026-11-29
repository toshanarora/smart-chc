import { useState } from 'react'
import { ArrowRight, Check, MapPin, Tractor } from 'lucide-react'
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
          <div className="market-card-image-fallback" role="img" aria-label={`${item.name} image unavailable`}>
            <Tractor size={36} strokeWidth={1.35} aria-hidden="true" />
            <span>{item.category || 'Equipment listing'}</span>
          </div>
        )}
        <span className="market-category-tag">{item.category || 'Equipment'}</span>
        {item.condition && <span className="market-condition-tag">{item.condition}</span>}
      </div>

      <div className="market-card-content">
        <div className="market-card-title-row">
          <div className="market-card-titles">
            {brandModel && <p className="market-brand-model">{brandModel}</p>}
            <h3>{item.name}</h3>
          </div>
          <p className="market-rate">
            <strong>{Number.isFinite(item.rate) ? `₹${item.rate.toLocaleString('en-IN')}` : 'Rate N/A'}</strong>
            {Number.isFinite(item.rate) && <span>/ {rateUnit}</span>}
          </p>
        </div>

        <p className="market-location">
          <MapPin size={14} aria-hidden="true" />
          <span>{item.location || 'Location not specified'}</span>
        </p>

        {(item.specification || item.ownerOperated || item.deliveryAvailable) && (
          <div className="market-card-meta">
            {item.specification && <span>{item.specification}</span>}
            {item.ownerOperated && (
              <span><Check size={12} aria-hidden="true" /> Owner operated</span>
            )}
            {item.deliveryAvailable && (
              <span><Check size={12} aria-hidden="true" /> Delivery available</span>
            )}
          </div>
        )}

        <Link className="market-view-button" to={`/equipment/${item.id}`} aria-label={`View details for ${item.name}`}>
          <span>View details</span>
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </article>
  )
}

export default EquipmentCard
