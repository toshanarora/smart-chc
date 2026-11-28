import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Sprout } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import EquipmentFilters from '../components/equipment/EquipmentFilters.jsx'
import EquipmentGrid from '../components/equipment/EquipmentGrid.jsx'
import { getCategories, getEquipment } from '../services/api.js'
import { compareEquipmentMatches, rankEquipmentMatch } from '../utils/equipmentSearch.js'
import { Footer, Header } from './HomePage.jsx'

const initialFilters = { query: '', category: '', location: '', price: '' }

function getUsableImageUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return ''

  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : ''
  } catch {
    return ''
  }
}

function mapEquipmentListing(listing) {
  const record = listing ?? {}
  const district = record.district || ''
  const state = record.state || ''
  const rate = record.rate === null || record.rate === undefined || record.rate === ''
    ? null
    : Number(record.rate)
  const name = record.title || 'Untitled equipment'

  return {
    id: record.id,
    name,
    brand: record.brand || '',
    model: record.model || '',
    category: record.category || '',
    rate: Number.isFinite(rate) ? rate : null,
    rateUnit: record.rate_unit || record.rateUnit || '',
    district,
    location: [district, state].filter(Boolean).join(', ') || 'Location not specified',
    image: getUsableImageUrl(record.image),
    alt: `${name} equipment`,
    ownerOperated: Boolean(record.ownerOperated),
    deliveryAvailable: Boolean(record.deliveryAvailable),
  }
}

function MarketplacePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const urlSearch = searchParams.get('search') ?? ''
  const [filters, setFilters] = useState(() => ({ ...initialFilters, query: urlSearch }))
  const [sort, setSort] = useState('relevance')
  const [equipment, setEquipment] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryCount, setRetryCount] = useState(0)
  const hasFilters = Object.values(filters).some(Boolean)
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
    setFilters((current) => current.query === urlSearch ? current : { ...current, query: urlSearch })
  }, [urlSearch])

  const matchingEquipment = useMemo(() => {
    const query = filters.query.trim().toLowerCase()
    const location = filters.location.trim().toLowerCase()
    const filtered = equipment.map((item) => ({ item, relevance: query ? rankEquipmentMatch(item, query) : 0 })).filter(({ item, relevance }) => {
      const matchesQuery = !query || relevance !== null
      const matchesCategory = !filters.category || item.category === filters.category
      const matchesLocation = !location || `${item.location} ${item.district}`.toLowerCase().includes(location)
      const matchesPrice = !filters.price
        || (filters.price === 'under-1000' && item.rate !== null && item.rate < 1000)
        || (filters.price === '1000-2000' && item.rate !== null && item.rate >= 1000 && item.rate <= 2000)
        || (filters.price === 'over-2000' && item.rate !== null && item.rate > 2000)
      return matchesQuery && matchesCategory && matchesLocation && matchesPrice
    })

    return filtered.sort((first, second) => compareEquipmentMatches(first, second, sort, Boolean(query))).map(({ item }) => item)
  }, [equipment, filters, sort])

  function updateFilter(name, value) {
    setFilters((current) => ({ ...current, [name]: value }))
    if (name === 'query') {
      setSearchParams((current) => {
        const next = new URLSearchParams(current)
        if (value) next.set('search', value)
        else next.delete('search')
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
      return next
    }, { replace: true })
  }

  return (
    <>
      <Header activePage="Browse" />
      <main className="marketplace-page">
        <div className="market-page-wrap">
          <div className="market-breadcrumb"><Link to="/">Home</Link><span>/</span><span>Browse equipment</span></div>
          <section className="market-intro">
            <div>
              <p className="market-eyebrow"><Sprout size={15} /> Equipment marketplace</p>
              <h1>Find the right machine<br /><em>for your next field job.</em></h1>
              <p className="market-lede">Browse equipment listings from across Madhya Pradesh. Filter by machine, location and daily rate.</p>
            </div>
            <Link to="/#list-equipment" className="market-owner-link">Have equipment to share? <span>Learn about listing <ArrowRight size={15} /></span></Link>
          </section>
          <div className="market-demo-banner"><span className="market-demo-dot" /> Live marketplace <span>Browse equipment listings currently available from owners.</span></div>
          <div className="market-layout">
            <EquipmentFilters filters={filters} categories={categories} onFilterChange={updateFilter} onSearchSubmit={submitSearch} onClear={clearFilters} hasFilters={hasFilters} />
            <EquipmentGrid
              items={matchingEquipment}
              sort={sort}
              onSortChange={setSort}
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
      <Footer isMarketplace />
    </>
  )
}

export default MarketplacePage
