import { CircleAlert, RefreshCw, SlidersHorizontal, Tractor, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import EquipmentCard from './EquipmentCard.jsx'

const PRICE_LABELS = {
  'under-1000': 'Under ₹1,000 / day',
  '1000-2000': '₹1,000 – ₹2,000 / day',
  'over-2000': 'Over ₹2,000 / day',
}

function EquipmentGrid({
  items,
  filters,
  sort,
  onSortChange,
  onFilterChange,
  onClear,
  onClearSearch,
  hasFilters,
  hasQuery,
  query,
  loading,
  error,
  onRetry,
  isCatalogEmpty,
}) {
  const activeChips = []
  if (filters?.query?.trim()) {
    activeChips.push({ key: 'query', label: `Search: "${filters.query.trim()}"` })
  }
  if (filters?.category) {
    activeChips.push({ key: 'category', label: filters.category })
  }
  if (filters?.location?.trim()) {
    activeChips.push({ key: 'location', label: `Near ${filters.location.trim()}` })
  }
  if (filters?.price) {
    activeChips.push({ key: 'price', label: PRICE_LABELS[filters.price] || filters.price })
  }

  return (
    <section className="market-results" aria-live="polite" aria-labelledby="results-heading">
      <div className="market-results-heading">
        <div>
          <p className="market-results-kicker">Available equipment</p>
          <h2 id="results-heading">
            {loading
              ? 'Loading listings…'
              : `${items.length} ${items.length === 1 ? 'listing' : 'listings'} to explore`}
          </h2>
        </div>

        <label className="market-sort">
          <span>Sort by</span>
          <select value={sort} onChange={(event) => onSortChange(event.target.value)}>
            <option value="relevance">Relevance</option>
            <option value="newest">Newest</option>
            <option value="price-low">Price: low to high</option>
            <option value="price-high">Price: high to low</option>
          </select>
        </label>
      </div>

      {activeChips.length > 0 && (
        <div className="market-active-chips" aria-label="Active filters">
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              className="market-active-chip"
              onClick={() => onFilterChange(chip.key, '')}
              aria-label={`Remove filter ${chip.label}`}
            >
              <span>{chip.label}</span>
              <X size={13} aria-hidden="true" />
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="market-grid" aria-busy="true" aria-label="Loading equipment listings">
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <div className="market-card-skeleton" key={index}>
              <div className="market-skeleton-media" />
              <div className="market-skeleton-body">
                <div className="market-skeleton-line is-short" />
                <div className="market-skeleton-line is-title" />
                <div className="market-skeleton-line is-meta" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="market-state-box" role="alert">
          <CircleAlert size={24} aria-hidden="true" />
          <div>
            <h3>We could not load equipment listings</h3>
            <p>{error}</p>
          </div>
          <div className="market-state-actions">
            <button type="button" className="market-state-btn is-primary" onClick={onRetry}>
              <RefreshCw size={15} aria-hidden="true" />
              <span>Try again</span>
            </button>
          </div>
        </div>
      ) : isCatalogEmpty ? (
        <div className="market-state-box">
          <Tractor size={26} strokeWidth={1.5} aria-hidden="true" />
          <div>
            <h3>No equipment is currently listed</h3>
            <p>
              Equipment owners can list their tractors, harvesters or implements for local farmers to rent.
            </p>
          </div>
          <div className="market-state-actions">
            <Link className="market-state-btn is-primary" to="/list-equipment">
              List your equipment
            </Link>
          </div>
        </div>
      ) : items.length > 0 ? (
        <div className="market-grid">
          {items.map((item) => <EquipmentCard item={item} key={item.id} />)}
        </div>
      ) : (
        <div className="market-state-box">
          <SlidersHorizontal size={24} strokeWidth={1.6} aria-hidden="true" />
          <div>
            <h3>{hasQuery ? `No listings match “${query.trim()}”` : 'No listings match those filters'}</h3>
            <p>
              {hasQuery
                ? 'Try another equipment name, brand or district, or clear your search to see all available machinery.'
                : 'Try adjusting your location, category or daily rate range to see more equipment.'}
            </p>
          </div>
          <div className="market-state-actions">
            {hasQuery && (
              <button type="button" className="market-state-btn is-primary" onClick={onClearSearch}>
                Clear search
              </button>
            )}
            {hasFilters && (
              <button type="button" className="market-state-btn" onClick={onClear}>
                Clear all filters
              </button>
            )}
          </div>
        </div>
      )}

      <p className="market-demo-note">
        Listings shown are active in the Smart CHC marketplace; rental dates and delivery should be confirmed with the owner.
      </p>
    </section>
  )
}

export default EquipmentGrid
