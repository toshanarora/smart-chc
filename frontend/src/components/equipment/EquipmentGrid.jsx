import { SlidersHorizontal } from 'lucide-react'
import EquipmentCard from './EquipmentCard.jsx'

function EquipmentGrid({ items, sort, onSortChange, onClear, onClearSearch, hasFilters, hasQuery, query }) {
  return (
    <section className="market-results" aria-live="polite" aria-labelledby="results-heading">
      <div className="market-results-heading">
        <div><p className="market-results-kicker">Sample equipment</p><h2 id="results-heading">{items.length} {items.length === 1 ? 'listing' : 'listings'} to explore</h2></div>
        <label className="market-sort"><span>Sort by</span>
          <select value={sort} onChange={(event) => onSortChange(event.target.value)}>
            <option value="relevance">Relevance</option>
            <option value="newest">Newest</option>
            <option value="price-low">Price: low to high</option>
            <option value="price-high">Price: high to low</option>
          </select>
        </label>
      </div>
      {items.length > 0 ? (
        <div className="market-grid">{items.map((item) => <EquipmentCard item={item} key={item.id} />)}</div>
      ) : (
        <div className="market-empty"><SlidersHorizontal size={22} /><h3>{hasQuery ? `No sample listings match “${query.trim()}”.` : 'No sample listings match those filters.'}</h3><p>{hasQuery ? 'Try another equipment name, brand or model, or clear the search to keep browsing.' : 'Try another location or price range, or clear your filters to see all demo equipment.'}</p>{hasQuery && <button type="button" onClick={onClearSearch}>Clear search</button>}{hasFilters && <button type="button" onClick={onClear}>Clear all filters</button>}</div>
      )}
      <p className="market-demo-note">All equipment, locations and rates on this page are illustrative demo data. No real-time availability is shown.</p>
    </section>
  )
}

export default EquipmentGrid
