import { SlidersHorizontal } from 'lucide-react'
import EquipmentCard from './EquipmentCard.jsx'

function EquipmentGrid({ items, sort, onSortChange, onClear, onClearSearch, hasFilters, hasQuery, query, loading, error, onRetry, isCatalogEmpty }) {
  return (
    <section className="market-results" aria-live="polite" aria-labelledby="results-heading">
      <div className="market-results-heading">
        <div><p className="market-results-kicker">Available equipment</p><h2 id="results-heading">{items.length} {items.length === 1 ? 'listing' : 'listings'} to explore</h2></div>
        <label className="market-sort"><span>Sort by</span>
          <select value={sort} onChange={(event) => onSortChange(event.target.value)}>
            <option value="relevance">Relevance</option>
            <option value="newest">Newest</option>
            <option value="price-low">Price: low to high</option>
            <option value="price-high">Price: high to low</option>
          </select>
        </label>
      </div>
      {loading ? (
        <p className="market-empty" role="status">Loading equipment listings...</p>
      ) : error ? (
        <div className="market-empty" role="alert">
          <h3>We could not load equipment listings.</h3>
          <p>{error}</p>
          <button type="button" onClick={onRetry}>Try again</button>
        </div>
      ) : isCatalogEmpty ? (
        <div className="market-empty">
          <SlidersHorizontal size={22} />
          <h3>No equipment is currently available.</h3>
          <p>New equipment listings may appear here later. Please check again soon.</p>
        </div>
      ) : items.length > 0 ? (
        <div className="market-grid">{items.map((item) => <EquipmentCard item={item} key={item.id} />)}</div>
      ) : (
        <div className="market-empty">
          <SlidersHorizontal size={22} />
          <h3>{hasQuery ? `No listings match “${query.trim()}”.` : 'No listings match those filters.'}</h3>
          <p>{hasQuery ? 'Try another equipment name, brand or model, or clear the search to keep browsing.' : 'Try another location or price range, or clear your filters to see all available equipment.'}</p>
          {hasQuery && <button type="button" onClick={onClearSearch}>Clear search</button>}
          {hasFilters && <button type="button" onClick={onClear}>Clear all filters</button>}
        </div>
      )}
      <p className="market-demo-note">Listings shown are active in the marketplace; rental dates should be confirmed with the owner.</p>
    </section>
  )
}

export default EquipmentGrid
