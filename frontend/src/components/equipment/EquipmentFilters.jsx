import { SlidersHorizontal } from 'lucide-react'
import EquipmentSearch from '../common/EquipmentSearch.jsx'
import { equipmentCategories } from '../../data/equipment.js'

function EquipmentFilters({ filters, onFilterChange, onSearchSubmit, onClear, hasFilters }) {
  return (
    <section className="market-filters" aria-label="Filter equipment listings">
      <div className="market-filter-heading"><SlidersHorizontal size={17} /><span>Refine your search</span>
        {hasFilters && <button type="button" onClick={onClear}>Clear all</button>}
      </div>
      <div className="market-filter search-filter"><label htmlFor="market-equipment-search">Search equipment</label>
        <EquipmentSearch inputId="market-equipment-search" className="equipment-search-market" value={filters.query} onChange={(value) => onFilterChange('query', value)} onClear={() => onFilterChange('query', '')} onSubmit={onSearchSubmit} placeholder="Name, brand or model" />
      </div>
      <label className="market-filter"><span>Equipment category</span>
        <select value={filters.category} onChange={(event) => onFilterChange('category', event.target.value)}>
          <option value="">All categories</option>
          {equipmentCategories.map((category) => <option key={category} value={category}>{category}</option>)}
        </select>
      </label>
      <label className="market-filter"><span>Location</span>
        <input type="search" value={filters.location} onChange={(event) => onFilterChange('location', event.target.value)} placeholder="Enter district or town" />
      </label>
      <label className="market-filter"><span>Daily rental price</span>
        <select value={filters.price} onChange={(event) => onFilterChange('price', event.target.value)}>
          <option value="">Any daily rate</option>
          <option value="under-1000">Under ₹1,000</option>
          <option value="1000-2000">₹1,000–₹2,000</option>
          <option value="over-2000">Over ₹2,000</option>
        </select>
      </label>
    </section>
  )
}

export default EquipmentFilters
