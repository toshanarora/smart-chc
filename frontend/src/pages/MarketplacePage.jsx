import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Sprout } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import EquipmentFilters from '../components/equipment/EquipmentFilters.jsx'
import EquipmentGrid from '../components/equipment/EquipmentGrid.jsx'
import { demoEquipment } from '../data/equipment.js'
import { compareEquipmentMatches, rankEquipmentMatch } from '../utils/equipmentSearch.js'
import { Footer, Header } from './HomePage.jsx'

const initialFilters = { query: '', category: '', location: '', price: '' }

function MarketplacePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const urlSearch = searchParams.get('search') ?? ''
  const [filters, setFilters] = useState(() => ({ ...initialFilters, query: urlSearch }))
  const [sort, setSort] = useState('relevance')
  const hasFilters = Object.values(filters).some(Boolean)
  const hasQuery = Boolean(filters.query.trim())

  useEffect(() => {
    setFilters((current) => current.query === urlSearch ? current : { ...current, query: urlSearch })
  }, [urlSearch])

  const matchingEquipment = useMemo(() => {
    const query = filters.query.trim().toLowerCase()
    const location = filters.location.trim().toLowerCase()
    const filtered = demoEquipment.map((item) => ({ item, relevance: query ? rankEquipmentMatch(item, query) : 0 })).filter(({ item, relevance }) => {
      const matchesQuery = !query || relevance !== null
      const matchesCategory = !filters.category || item.category === filters.category
      const matchesLocation = !location || `${item.location} ${item.district}`.toLowerCase().includes(location)
      const matchesPrice = !filters.price
        || (filters.price === 'under-1000' && item.rate < 1000)
        || (filters.price === '1000-2000' && item.rate >= 1000 && item.rate <= 2000)
        || (filters.price === 'over-2000' && item.rate > 2000)
      return matchesQuery && matchesCategory && matchesLocation && matchesPrice
    })

    return filtered.sort((first, second) => compareEquipmentMatches(first, second, sort, Boolean(query))).map(({ item }) => item)
  }, [filters, sort])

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
              <p className="market-eyebrow"><Sprout size={15} /> Equipment marketplace · Preview</p>
              <h1>Find the right machine<br /><em>for your next field job.</em></h1>
              <p className="market-lede">Explore farm equipment examples from across Madhya Pradesh. Filter by machine, location and daily rate.</p>
            </div>
            <Link to="/#list-equipment" className="market-owner-link">Have equipment to share? <span>Learn about listing <ArrowRight size={15} /></span></Link>
          </section>
          <div className="market-demo-banner"><span className="market-demo-dot" /> Marketplace preview <span>These are sample listings for demonstration. No live rental inventory is connected.</span></div>
          <div className="market-layout">
            <EquipmentFilters filters={filters} onFilterChange={updateFilter} onSearchSubmit={submitSearch} onClear={clearFilters} hasFilters={hasFilters} />
            <EquipmentGrid items={matchingEquipment} sort={sort} onSortChange={setSort} onClear={clearFilters} onClearSearch={() => updateFilter('query', '')} hasFilters={hasFilters} hasQuery={hasQuery} query={filters.query} />
          </div>
        </div>
      </main>
      <Footer isMarketplace />
    </>
  )
}

export default MarketplacePage
