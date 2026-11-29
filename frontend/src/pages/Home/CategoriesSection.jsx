import {
  ArrowRight,
  Cog,
  Disc,
  Droplets,
  LayoutGrid,
  Sprout,
  Tractor,
  Wheat,
  Wrench,
} from 'lucide-react'
import { Link } from 'react-router-dom'

const CATEGORY_META = {
  tractors: {
    subtitle: 'Tillage, haulage & PTO work',
    icon: Tractor,
    accent: '#2a5c3c',
  },
  harvesters: {
    subtitle: 'Combine & grain harvesting',
    icon: Wheat,
    accent: '#7a5218',
  },
  rotavators: {
    subtitle: 'Seedbed & soil preparation',
    icon: Disc,
    accent: '#3b5e28',
  },
  'seed-drills': {
    subtitle: 'Row planting & sowing',
    icon: Sprout,
    accent: '#405c35',
  },
  sprayers: {
    subtitle: 'Boom & crop protection',
    icon: Droplets,
    accent: '#1e4f5a',
  },
  threshers: {
    subtitle: 'Grain separation units',
    icon: Cog,
    accent: '#5a3e1c',
  },
  'other-equipment': {
    subtitle: 'Cultivators & implements',
    icon: Wrench,
    accent: '#3c3c28',
  },
}

function getCategoryMeta(category) {
  const slugKey = String(category?.slug || '').toLowerCase()
  const nameKey = String(category?.name || '').toLowerCase().replace(/\s+/g, '-')
  return CATEGORY_META[slugKey] || CATEGORY_META[nameKey] || {
    subtitle: 'View available listings',
    icon: Wrench,
    accent: '#3c3c28',
  }
}

function CategoriesSection({ categories = [] }) {
  return (
    <section className="home-cat-section" id="categories" aria-labelledby="categories-heading">
      <div className="page-wrap">

        {/* Section label bar */}
        <div className="home-cat-bar">
          <div className="home-cat-label">
            <span className="home-cat-rule" aria-hidden="true" />
            <p id="categories-heading" className="home-cat-heading">Equipment categories</p>
          </div>
          <Link className="home-cat-viewall" to="/equipment">
            <span>Browse all listings</span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>

        {/* Category directory — horizontal label list style */}
        <div className="home-cat-list" role="list">
          {categories.map((category, index) => {
            const { subtitle, icon: Icon } = getCategoryMeta(category)
            return (
              <Link
                key={category.id || category.name}
                className="home-cat-entry"
                to={`/equipment?category=${encodeURIComponent(category.name)}`}
                role="listitem"
              >
                <span className="home-cat-num" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="home-cat-entry-icon" aria-hidden="true">
                  <Icon size={18} strokeWidth={1.6} />
                </span>
                <span className="home-cat-entry-copy">
                  <strong>{category.name}</strong>
                  <span>{subtitle}</span>
                </span>
                <ArrowRight className="home-cat-entry-arrow" size={15} aria-hidden="true" />
              </Link>
            )
          })}

          <Link
            className="home-cat-entry home-cat-entry-all"
            to="/equipment"
            role="listitem"
          >
            <span className="home-cat-num" aria-hidden="true">
              <LayoutGrid size={15} strokeWidth={1.6} />
            </span>
            <span className="home-cat-entry-copy">
              <strong>Full catalog</strong>
              <span>Filter by district & daily rate</span>
            </span>
            <ArrowRight className="home-cat-entry-arrow" size={15} aria-hidden="true" />
          </Link>
        </div>

      </div>
    </section>
  )
}

export default CategoriesSection
