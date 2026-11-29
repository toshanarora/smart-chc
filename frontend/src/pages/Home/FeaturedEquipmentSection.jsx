import { useState } from 'react'
import { ArrowRight, Check, CircleAlert, MapPin, RefreshCw, Tractor } from 'lucide-react'
import { Link } from 'react-router-dom'

function FeaturedEquipmentCard({ item }) {
  const [imageFailed, setImageFailed] = useState(!item.image)
  const brandModel = [item.brand, item.model].filter(Boolean).join(' · ')
  const rateUnit = item.rateUnit
    ? item.rateUnit.replaceAll('_', ' ').toLowerCase()
    : 'day'

  return (
    <article className="home-equipment-card">
      <div className="home-equipment-media">
        {item.image && !imageFailed ? (
          <img
            src={item.image}
            alt={item.alt || item.name}
            loading="lazy"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="home-equipment-fallback" role="img" aria-label={`${item.name} image unavailable`}>
            <Tractor size={34} strokeWidth={1.35} aria-hidden="true" />
            <span>{item.category || 'Equipment listing'}</span>
          </div>
        )}
        {item.category && <span className="home-equipment-category">{item.category}</span>}
        {item.condition && <span className="home-equipment-condition">{item.condition}</span>}
      </div>

      <div className="home-equipment-body">
        <div className="home-equipment-header">
          <div className="home-equipment-titles">
            {brandModel && <p className="home-equipment-brand">{brandModel}</p>}
            <h3>{item.name}</h3>
          </div>
          <p className="home-equipment-rate">
            <strong>{Number.isFinite(item.rate) ? `₹${item.rate.toLocaleString('en-IN')}` : 'Rate N/A'}</strong>
            {Number.isFinite(item.rate) && <span>/ {rateUnit}</span>}
          </p>
        </div>

        <p className="home-equipment-location">
          <MapPin size={14} aria-hidden="true" />
          <span>{item.location || 'Location not specified'}</span>
        </p>

        {(item.ownerOperated || item.deliveryAvailable) && (
          <div className="home-equipment-meta">
            {item.ownerOperated && (
              <span><Check size={12} aria-hidden="true" /> Owner operated</span>
            )}
            {item.deliveryAvailable && (
              <span><Check size={12} aria-hidden="true" /> Delivery available</span>
            )}
          </div>
        )}

        <Link className="home-equipment-cta" to={`/equipment/${item.id}`} aria-label={`View details for ${item.name}`}>
          <span>View details</span>
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </article>
  )
}

function FeaturedEquipmentSection({ equipment = [], loading, error, onRetry }) {
  const featuredItems = equipment.slice(0, 6)

  return (
    <section className="home-featured-section" id="equipment" aria-labelledby="featured-equipment-heading">
      <div className="page-wrap">
        <div className="home-section-header">
          <div>
            <p className="home-section-eyebrow">Available Equipment</p>
            <h2 id="featured-equipment-heading">Machinery listed near you</h2>
            <p className="home-section-subtitle">
              Active listings from equipment owners across Madhya Pradesh and nearby districts.
            </p>
          </div>
          <Link className="home-section-link" to="/equipment">
            <span>Browse all listings</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <div className="home-equipment-grid" aria-busy="true" aria-label="Loading available equipment">
            {[0, 1, 2].map((index) => (
              <div className="home-equipment-skeleton" key={index}>
                <div className="home-skeleton-media" />
                <div className="home-skeleton-body">
                  <div className="home-skeleton-line is-short" />
                  <div className="home-skeleton-line is-title" />
                  <div className="home-skeleton-line is-meta" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="home-featured-state" role="alert">
            <CircleAlert size={22} aria-hidden="true" />
            <div>
              <h3>Unable to load active listings</h3>
              <p>{error}</p>
            </div>
            <div className="home-featured-state-actions">
              <button className="button button-dark" type="button" onClick={onRetry}>
                <RefreshCw size={15} aria-hidden="true" />
                <span>Try again</span>
              </button>
              <Link className="home-section-link" to="/equipment">
                <span>Go to marketplace</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        ) : featuredItems.length === 0 ? (
          <div className="home-featured-state">
            <Tractor size={24} strokeWidth={1.5} aria-hidden="true" />
            <div>
              <h3>No active listings right now</h3>
              <p>
                Equipment owners can list their machinery for rent — or check back shortly as new listings are added regularly.
              </p>
            </div>
            <div className="home-featured-state-actions">
              <Link className="button button-dark" to="/list-equipment">
                <span>List your equipment</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <Link className="home-section-link" to="/equipment">
                <span>Open marketplace</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="home-equipment-grid">
            {featuredItems.map((item) => (
              <FeaturedEquipmentCard item={item} key={item.id} />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

export default FeaturedEquipmentSection
