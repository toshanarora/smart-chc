import { ArrowUpRight, Check, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'

function EquipmentCard({ item }) {
  return (
    <article className="market-card">
      <div className="market-card-photo-wrap">
        <img className="market-card-photo" src={item.image} alt={item.alt} loading="lazy" />
        <span className="market-demo-tag">Sample listing</span>
        <span className="market-category-tag">{item.category}</span>
      </div>
      <div className="market-card-content">
        <div className="market-card-title-row">
          <div>
            <p className="market-brand-model">{item.brand} · {item.model}</p>
            <h3>{item.name}</h3>
          </div>
          <p className="market-rate"><strong>₹{item.rate.toLocaleString('en-IN')}</strong><span>/ day</span></p>
        </div>
        <p className="market-location"><MapPin size={15} /> {item.location}</p>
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
