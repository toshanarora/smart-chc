import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  ChevronRight,
  Cog,
  Disc,
  Droplets,
  LayoutGrid,
  SlidersHorizontal,
  Sprout,
  Tractor,
  Wheat,
  Wrench,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import EquipmentSearch from '../components/common/EquipmentSearch.jsx'
import EquipmentFilters from '../components/equipment/EquipmentFilters.jsx'
import EquipmentGrid from '../components/equipment/EquipmentGrid.jsx'
import { getCategories, getEquipment } from '../services/api.js'
import { mapEquipmentListing } from '../utils/equipmentMapping.js'
import { compareEquipmentMatches, rankEquipmentMatch } from '../utils/equipmentSearch.js'
import { Footer, Header } from './HomePage.jsx'
import '../styles/marketplace.css'

const initialFilters = { query: '', category: '', location: '', price: '' }

const CATEGORY_ICONS = {
  tractors: Tractor,
  harvesters: Wheat,
  rotavators: Disc,
  'seed-drills': Sprout,
  sprayers: Droplets,
  threshers: Cog,
  'other-equipment': Wrench,
}

function getCategoryIcon(category) {
  const slugKey = String(category?.slug || '').toLowerCase()
  const nameKey = String(category?.name || '').toLowerCase().replace(/\s+/g, '-')
  return CATEGORY_ICONS[slugKey] || CATEGORY_ICONS[nameKey] || Wrench
}

function MarketplacePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const urlSearch = searchParams.get('search') ?? ''
  const urlCategory = searchParams.get('category') ?? ''
  const [filters, setFilters] = useState(() => ({
    ...initialFilters,
    query: urlSearch,
    category: urlCategory,
  }))
  const [sort, setSort] = useState('relevance')
  const [equipment, setEquipment] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryCount, setRetryCount] = useState(0)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  const activeFilterCount = [
    filters.query.trim(),
    filters.category,
    filters.location.trim(),
    filters.price,
  ].filter(Boolean).length

  const hasFilters = activeFilterCount > 0
  const hasQuery = Boolean(filters.query.trim())

  useEffect(() => {
    let isActive = true

    async function loadMarketplaceData() {
      setLoading(true)
      setError('')

      try {
        const [categoryData, equipmentData] = await Promise.all([
          getCategories(),
          getEquipment(),
        ])

        if (!Array.isArray(categoryData) || !Array.isArray(equipmentData)) {
          throw new Error('The marketplace returned data in an unexpected format.')
        }

        if (isActive) {
          setCategories(categoryData)
          setEquipment(equipmentData.map(mapEquipmentListing))
        }
      } catch (requestError) {
        if (isActive) {
          setError(requestError instanceof Error
            ? requestError.message
            : 'Unable to load marketplace listings. Please try again.')
        }
      } finally {
        if (isActive) setLoading(false)
      }
    }

    loadMarketplaceData()

    return () => {
      isActive = false
    }
  }, [retryCount])

  useEffect(() => {
    setFilters((current) => (
      current.query === urlSearch && current.category === urlCategory
        ? current
        : { ...current, query: urlSearch, category: urlCategory }
    ))
  }, [urlSearch, urlCategory])

  const matchingEquipment = useMemo(() => {
    const query = filters.query.trim().toLowerCase()
    const location = filters.location.trim().toLowerCase()
    const filtered = equipment
      .map((item) => ({ item, relevance: query ? rankEquipmentMatch(item, query) : 0 }))
      .filter(({ item, relevance }) => {
        const matchesQuery = !query || relevance !== null
        const matchesCategory = !filters.category || item.category === filters.category
        const matchesLocation = !location || `${item.location} ${item.district}`.toLowerCase().includes(location)
        const matchesPrice = !filters.price
          || (filters.price === 'under-1000' && item.rate !== null && item.rate < 1000)
          || (filters.price === '1000-2000' && item.rate !== null && item.rate >= 1000 && item.rate <= 2000)
          || (filters.price === 'over-2000' && item.rate !== null && item.rate > 2000)
        return matchesQuery && matchesCategory && matchesLocation && matchesPrice
      })

    return filtered
      .sort((first, second) => compareEquipmentMatches(first, second, sort, Boolean(query)))
      .map(({ item }) => item)
  }, [equipment, filters, sort])

  function updateFilter(name, value) {
    setFilters((current) => ({ ...current, [name]: value }))
    if (name === 'query' || name === 'category') {
      const paramKey = name === 'query' ? 'search' : 'category'
      setSearchParams((current) => {
        const next = new URLSearchParams(current)
        if (value) next.set(paramKey, value)
        else next.delete(paramKey)
        return next
      }, { replace: true })
    }
  }

  function submitSearch(value) {
    updateFilter('query', value)
  }

  function clearFilters() {
    setFilters(initialFilters)
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      next.delete('search')
      next.delete('category')
      return next
    }, { replace: true })
  }

  return (
    <>
      <Header activePage="Browse" />
      <main className="marketplace-page">
        <section className="market-header-band" aria-labelledby="marketplace-heading">
          <div className="page-wrap">
            <nav className="market-breadcrumb" aria-label="Breadcrumb">
              <Link to="/">Home</Link>
              <ChevronRight size={13} aria-hidden="true" />
              <span aria-current="page">Equipment Marketplace</span>
            </nav>

            <div className="market-header-top">
              <div className="market-header-copy">
                <p className="market-eyebrow">Smart CHC · Equipment Catalog</p>
                <h1 id="marketplace-heading">
                  Find the right machine<br />
                  <em>for your next field job.</em>
                </h1>
                <p className="market-lede">
                  Browse tractors, harvesters and implements shared by equipment owners across Madhya Pradesh.
                  Compare daily rates, operator support and delivery options.
                </p>
              </div>

              <div className="market-header-aside">
                <span className="market-live-pill">
                  <span className="market-live-dot" aria-hidden="true" />
                  {loading
                    ? 'Loading catalog…'
                    : `${equipment.length} ${equipment.length === 1 ? 'listing' : 'listings'} available`}
                </span>
                <Link to="/list-equipment" className="market-owner-link">
                  Have idle machinery? <strong>List your equipment <ArrowRight size={13} style={{ display: 'inline', verticalAlign: '-2px' }} aria-hidden="true" /></strong>
                </Link>
              </div>
            </div>

            <div className="market-search-bar">
              <EquipmentSearch
                inputId="market-equipment-search"
                className="equipment-search-market-hero"
                value={filters.query}
                onChange={(value) => updateFilter('query', value)}
                onClear={() => updateFilter('query', '')}
                onSubmit={submitSearch}
                ariaLabel="Search equipment by name, brand, model or district"
                placeholder="Search tractors, harvesters, rotavators, brands or districts…"
                submitLabel="Search"
              />
            </div>
          </div>
        </section>

        <div className="market-category-rail-wrap">
          <div className="page-wrap">
            <div className="market-category-rail" role="tablist" aria-label="Equipment categories">
              <button
                type="button"
                role="tab"
                aria-selected={filters.category === ''}
                className={`market-cat-pill${filters.category === '' ? ' is-active' : ''}`}
                onClick={() => updateFilter('category', '')}
              >
                <LayoutGrid size={15} strokeWidth={1.75} aria-hidden="true" />
                <span>All equipment</span>
              </button>

              {categories.map((category) => {
                const Icon = getCategoryIcon(category)
                const isSelected = filters.category === category.name
                return (
                  <button
                    key={category.id || category.name}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={`market-cat-pill${isSelected ? ' is-active' : ''}`}
                    onClick={() => updateFilter('category', isSelected ? '' : category.name)}
                  >
                    <Icon size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>{category.name}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        <div className="page-wrap">
          <div className="market-layout">
            <div className="market-mobile-toolbar">
              <button
                type="button"
                className="market-mobile-filter-btn"
                aria-expanded={mobileFiltersOpen}
                aria-controls="marketplace-filter-panel"
                onClick={() => setMobileFiltersOpen((open) => !open)}
              >
                <SlidersHorizontal size={15} aria-hidden="true" />
                <span>{mobileFiltersOpen ? 'Hide filters' : 'Filters'}</span>
                {activeFilterCount > 0 && (
                  <span className="market-mobile-filter-count">{activeFilterCount}</span>
                )}
              </button>

              <label className="market-sort">
                <span>Sort</span>
                <select value={sort} onChange={(event) => setSort(event.target.value)}>
                  <option value="relevance">Relevance</option>
                  <option value="newest">Newest</option>
                  <option value="price-low">Price: low to high</option>
                  <option value="price-high">Price: high to low</option>
                </select>
              </label>
            </div>

            <EquipmentFilters
              filters={filters}
              categories={categories}
              onFilterChange={updateFilter}
              onClear={clearFilters}
              hasFilters={hasFilters}
              isOpen={mobileFiltersOpen}
            />

            <EquipmentGrid
              items={matchingEquipment}
              filters={filters}
              sort={sort}
              onSortChange={setSort}
              onFilterChange={updateFilter}
              onClear={clearFilters}
              onClearSearch={() => updateFilter('query', '')}
              hasFilters={hasFilters}
              hasQuery={hasQuery}
              query={filters.query}
              loading={loading}
              error={error}
              onRetry={() => setRetryCount((count) => count + 1)}
              isCatalogEmpty={!loading && !error && equipment.length === 0}
            />
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}

export default MarketplacePage
