import { useState } from 'react'
import { ArrowRight, Search } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import heroTractorImage from '../../assets/hero-tractor.jpg'

function HeroSection({ categories = [] }) {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

  function submitSearch(e) {
    e.preventDefault()
    const search = query.trim()
    navigate(search ? `/equipment?search=${encodeURIComponent(search)}` : '/equipment')
  }

  const quickCategories = categories.slice(0, 5)

  return (
    <section className="home-hero" id="home" aria-labelledby="hero-heading">
      {/* Full-bleed background image */}
      <div className="home-hero-bg" aria-hidden="true">
        <img
          src={heroTractorImage}
          alt=""
          className="home-hero-bg-img"
        />
        {/* Gradient overlay: dark at bottom where content sits, transparent at top */}
        <div className="home-hero-overlay" />
      </div>

      {/* Content anchored to bottom of the frame */}
      <div className="home-hero-content">
        <div className="page-wrap">
          <div className="home-hero-inner">

            {/* Top-left eyebrow — floats at the top of the content area */}
            <p className="home-hero-eyebrow">Farm Equipment Rental · Madhya Pradesh</p>

            {/* Large editorial headline */}
            <h1 id="hero-heading" className="home-hero-headline">
              Good equipment<br />
              <em>shouldn&apos;t sit idle.</em>
            </h1>

            <p className="home-hero-desc">
              Connect with machinery owners near you. Rent tractors, harvesters and implements — by the day, for the season.
            </p>

            {/* Prominent integrated search */}
            <form className="home-hero-search" role="search" onSubmit={submitSearch}>
              <label htmlFor="hero-search-input" className="sr-only">
                Search agricultural equipment
              </label>
              <div className="home-hero-search-field">
                <Search size={18} className="home-hero-search-icon" aria-hidden="true" />
                <input
                  id="hero-search-input"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tractor, harvester, rotavator, sprayer…"
                  autoComplete="off"
                />
                <button type="submit" className="home-hero-search-btn">
                  Find equipment
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              </div>

              {quickCategories.length > 0 && (
                <div className="home-hero-quick" aria-label="Browse by category">
                  <span>Browse:</span>
                  {quickCategories.map((category) => (
                    <Link
                      key={category.id || category.name}
                      to={`/equipment?category=${encodeURIComponent(category.name)}`}
                    >
                      {category.name}
                    </Link>
                  ))}
                  <Link to="/equipment" className="home-hero-quick-all">
                    All equipment →
                  </Link>
                </div>
              )}
            </form>

          </div>
        </div>
      </div>
    </section>
  )
}

export default HeroSection
