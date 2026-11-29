import { MapPin, SlidersHorizontal, X } from 'lucide-react'

const PRICE_RANGES = [
  { value: '', label: 'Any daily rate' },
  { value: 'under-1000', label: 'Under ₹1,000 / day' },
  { value: '1000-2000', label: '₹1,000 – ₹2,000 / day' },
  { value: 'over-2000', label: 'Over ₹2,000 / day' },
]

function EquipmentFilters({ filters, categories = [], onFilterChange, onClear, hasFilters, isOpen = false }) {
  return (
    <aside
      id="marketplace-filter-panel"
      className={`market-filters${isOpen ? ' is-open' : ''}`}
      aria-label="Filter equipment listings"
    >
      <div className="market-filter-heading">
        <SlidersHorizontal size={16} aria-hidden="true" />
        <span>Refine results</span>
        {hasFilters && (
          <button type="button" className="market-filter-clear-btn" onClick={onClear}>
            Clear all
          </button>
        )}
      </div>

      <div className="market-filter-group">
        <label className="market-filter-label" htmlFor="market-location-filter">
          <MapPin size={14} aria-hidden="true" />
          <span>District or town</span>
        </label>
        <div className="market-filter-input-wrap">
          <input
            id="market-location-filter"
            className="market-filter-input"
            type="search"
            value={filters.location}
            onChange={(event) => onFilterChange('location', event.target.value)}
            placeholder="e.g. Sehore, Bhopal, Indore"
          />
          {filters.location && (
            <button
              type="button"
              className="market-filter-input-clear"
              onClick={() => onFilterChange('location', '')}
              aria-label="Clear location filter"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="market-filter-group">
        <label className="market-filter-label" htmlFor="market-category-select">
          <span>Equipment category</span>
        </label>
        <select
          id="market-category-select"
          className="market-filter-select"
          value={filters.category}
          onChange={(event) => onFilterChange('category', event.target.value)}
        >
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category.id || category.name} value={category.name}>
              {category.name}
            </option>
          ))}
        </select>
      </div>

      <div className="market-filter-group">
        <span className="market-filter-label">Daily rental rate</span>
        <div className="market-price-options" role="radiogroup" aria-label="Daily rental rate">
          {PRICE_RANGES.map((option) => {
            const isSelected = filters.price === option.value
            return (
              <button
                key={option.value || 'any'}
                type="button"
                role="radio"
                aria-checked={isSelected}
                className={`market-price-option${isSelected ? ' is-active' : ''}`}
                onClick={() => onFilterChange('price', option.value)}
              >
                <span>{option.label}</span>
                <span className="market-price-dot" aria-hidden="true" />
              </button>
            )
          })}
        </div>
      </div>
    </aside>
  )
}

export default EquipmentFilters
