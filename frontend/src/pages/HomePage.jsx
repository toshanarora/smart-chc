import { useCallback, useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Leaf } from 'lucide-react'
import NotificationCenter from '../components/common/NotificationCenter.jsx'
import AccountMenu from '../components/common/AccountMenu.jsx'
import SmartChcLogo from '../components/common/SmartChcLogo.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { equipmentCategories } from '../data/equipment.js'
import { getCategories, getEquipment } from '../services/api.js'
import { mapEquipmentListing } from '../utils/equipmentMapping.js'
import HeroSection from './Home/HeroSection.jsx'
import CategoriesSection from './Home/CategoriesSection.jsx'
import FeaturedEquipmentSection from './Home/FeaturedEquipmentSection.jsx'
import HowItWorksSection from './Home/HowItWorksSection.jsx'
import OwnerCtaSection from './Home/OwnerCtaSection.jsx'
import '../styles/homepage.css'

const FALLBACK_CATEGORIES = equipmentCategories.map((name) => ({
  id: name.toLowerCase().replace(/\s+/g, '-'),
  name,
  slug: name.toLowerCase().replace(/\s+/g, '-'),
}))

export function Header({ activePage = 'Home' }) {
  const { isAuthenticated } = useAuth()

  return (
    <header className="site-header">
      <div className="header-inner">
        <SmartChcLogo size="medium" />
        <nav className="main-nav" aria-label="Primary navigation">
          <NavLink className={activePage === 'Browse' ? 'main-nav-link nav-current' : 'main-nav-link'} to="/equipment">
            Browse equipment
          </NavLink>
        </nav>
        <div className="header-actions">
          {isAuthenticated && <NotificationCenter />}
          <AccountMenu />
        </div>
      </div>
    </header>
  )
}

export function Footer() {
  const { isAuthenticated } = useAuth()

  return (
    <footer className="site-footer" id="about">
      <div className="page-wrap">
        <div className="footer-main">
          <div className="footer-brand-block">
            <SmartChcLogo size="medium" variant="light" />
            <p>
              Connecting farmers with local machinery owners — so the right equipment reaches every field, every season.
            </p>
            <em className="footer-brand-tagline">
              Good equipment shouldn&apos;t sit idle. Good farmers shouldn&apos;t have to wait.
            </em>
            <span className="footer-project">An EPICS project · VIT Bhopal</span>
          </div>

          <div className="footer-links">
            <div>
              <h3>Marketplace</h3>
              <Link to="/equipment">Browse equipment</Link>
              <Link to="/#categories">Equipment categories</Link>
              <Link to="/#equipment">Featured listings</Link>
              <Link to="/#how-it-works">How Smart CHC works</Link>
            </div>
            <div>
              <h3>For Owners</h3>
              <Link to="/list-equipment">List equipment</Link>
              <Link to="/my-listings">My listings</Link>
              <Link to="/incoming-rental-requests">Incoming requests</Link>
            </div>
            <div>
              <h3>Account</h3>
              {isAuthenticated ? (
                <>
                  <Link to="/list-equipment">Add a listing</Link>
                  <Link to="/my-listings">Manage listings</Link>
                  <Link to="/incoming-rental-requests">Rental requests</Link>
                </>
              ) : (
                <>
                  <Link to="/login">Log in</Link>
                  <Link to="/register">Create an account</Link>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© 2026 Smart CHC · VIT Bhopal EPICS</span>
          <span>
            Built for Indian agriculture <Leaf size={14} aria-hidden="true" />
          </span>
        </div>
      </div>
    </footer>
  )
}

function HomePage() {
  const location = useLocation()
  const [categories, setCategories] = useState(FALLBACK_CATEGORIES)
  const [equipment, setEquipment] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryCount, setRetryCount] = useState(0)

  const retryLoad = useCallback(() => {
    setRetryCount((count) => count + 1)
  }, [])

  useEffect(() => {
    let isActive = true

    async function loadHomeData() {
      setLoading(true)
      setError('')

      const [categoriesResult, equipmentResult] = await Promise.allSettled([
        getCategories(),
        getEquipment(),
      ])

      if (!isActive) return

      if (categoriesResult.status === 'fulfilled' && Array.isArray(categoriesResult.value) && categoriesResult.value.length > 0) {
        setCategories(categoriesResult.value)
      }

      if (equipmentResult.status === 'fulfilled' && Array.isArray(equipmentResult.value)) {
        setEquipment(equipmentResult.value.map(mapEquipmentListing))
      } else {
        setEquipment([])
        const reason = equipmentResult.status === 'rejected' ? equipmentResult.reason : null
        setError(reason instanceof Error ? reason.message : 'Unable to load equipment listings right now.')
      }

      setLoading(false)
    }

    loadHomeData()

    return () => {
      isActive = false
    }
  }, [retryCount])

  useEffect(() => {
    if (location.pathname !== '/' || !location.hash) return undefined

    const targetId = decodeURIComponent(location.hash.slice(1))
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [location.pathname, location.hash])

  return (
    <>
      <Header activePage="Home" />
      <main className="home-main">
        <HeroSection categories={categories} />
        <CategoriesSection categories={categories} />
        <FeaturedEquipmentSection
          equipment={equipment}
          loading={loading}
          error={error}
          onRetry={retryLoad}
        />
        <HowItWorksSection />
        <OwnerCtaSection />
      </main>
      <Footer />
    </>
  )
}

export default HomePage
