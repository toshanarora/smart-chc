import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import EquipmentSearch from '../components/common/EquipmentSearch.jsx'
import NotificationCenter from '../components/common/NotificationCenter.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import {
  ArrowDownRight,
  ArrowRight,
  Check,
  CircleHelp,
  Leaf,
  MapPin,
  Menu,
  Search,
  Sprout,
  Tractor,
  Wheat,
  X,
} from 'lucide-react'

const equipment = [
  {
    name: 'Mahindra 575 DI',
    type: '45 HP Tractor',
    rate: '₹900',
    unit: '/ day',
    location: 'Sehore, Madhya Pradesh',
    image: 'photo-1708417134532-58723b020afe?auto=format&fit=crop&w=1000&q=85',
    label: 'Popular choice',
    imagePosition: 'center 56%',
  },
  {
    name: 'Shaktiman 7-ft',
    type: 'Rotavator · 2022',
    rate: '₹1,200',
    unit: '/ day',
    location: 'Vidisha, Madhya Pradesh',
    image: 'photo-1674312381246-256e21d3493d?auto=format&fit=crop&w=1000&q=85',
    label: 'Owner operated',
    imagePosition: 'center 64%',
  },
  {
    name: 'John Deere 5310',
    type: '55 HP Tractor',
    rate: '₹1,500',
    unit: '/ day',
    location: 'Dewas, Madhya Pradesh',
    image: 'photo-1630394257979-0104638432aa?auto=format&fit=crop&w=1000&q=85',
    label: 'Delivery available',
    imagePosition: 'center 58%',
  },
]

const categories = [
  { name: 'Tractors', detail: '35–60 HP', icon: Tractor },
  { name: 'Harvesters', detail: 'For every season', icon: Wheat },
  { name: 'Rotavators', detail: 'Prepare your soil', icon: Leaf },
  { name: 'Seed drills', detail: 'Plant with precision', icon: Sprout },
  { name: 'Sprayers', detail: 'Crop care tools', icon: CircleHelp },
]

function Brand({ light = false }) {
  return (
    <Link className={`brand ${light ? 'brand-light' : ''}`} to="/" aria-label="Smart CHC home">
      <span className="brand-mark"><Wheat size={21} strokeWidth={1.8} /></span>
      <span className="brand-name">smart<span>chc</span></span>
    </Link>
  )
}

export function Header({ activePage = 'Home' }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { isAuthenticated, hasRole, logout } = useAuth()

  function handleLogout() {
    logout()
    setMenuOpen(false)
  }

  return (
    <header className="site-header">
      <div className="header-inner">
        <Brand />
        <button className="mobile-menu-button" type="button" aria-label={menuOpen ? 'Close menu' : 'Open menu'} onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
        <nav className={`main-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Main navigation">
          <Link className={activePage === 'Home' ? 'nav-current' : ''} to="/" onClick={() => setMenuOpen(false)}>Home</Link>
          <Link className={activePage === 'Browse' ? 'nav-current' : ''} to="/equipment" onClick={() => setMenuOpen(false)}>Browse equipment</Link>
          {isAuthenticated && <Link className={activePage === 'My Listings' ? 'nav-current' : ''} to="/my-listings" onClick={() => setMenuOpen(false)}>My Listings</Link>}
          {isAuthenticated && hasRole('ADMIN') && <Link className={activePage === 'Admin Dashboard' ? 'nav-current' : ''} to="/admin" onClick={() => setMenuOpen(false)}>Admin Dashboard</Link>}
          <Link to="/#how-it-works" onClick={() => setMenuOpen(false)}>How it works</Link>
          <Link to="/#about" onClick={() => setMenuOpen(false)}>About</Link>
          <div className="mobile-nav-actions">
            {isAuthenticated
              ? <button className="nav-login auth-logout" type="button" onClick={handleLogout}>Log out</button>
              : <Link className="nav-login" to="/login" onClick={() => setMenuOpen(false)}>Log in</Link>}
            <Link className="button button-dark nav-list-button" to="/list-equipment" onClick={() => setMenuOpen(false)}>List your equipment <ArrowRight size={15} /></Link>
          </div>
        </nav>
        <div className="header-actions">
          {isAuthenticated
            ? <button className="nav-login auth-logout" type="button" onClick={handleLogout}>Log out</button>
            : <Link className="nav-login" to="/login">Log in</Link>}
          <Link className="button button-dark nav-list-button" to="/list-equipment">List your equipment <ArrowRight size={15} /></Link>
        </div>
        {isAuthenticated && <NotificationCenter />}
      </div>
    </header>
  )
}

function SearchPanel() {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

  function submitSearch(value) {
    const search = value.trim()
    navigate(search ? `/equipment?search=${encodeURIComponent(search)}` : '/equipment')
  }

  return (
    <div className="search-panel" id="search">
      <EquipmentSearch
        className="equipment-search-home"
        value={query}
        onChange={setQuery}
        onClear={() => setQuery('')}
        onSubmit={submitSearch}
        ariaLabel="Search equipment by name, brand or model"
        placeholder="What equipment do you need?"
        submitLabel="Find equipment"
      />
    </div>
  )
}

function Hero() {
  return (
    <section className="hero" id="home">
      <div className="hero-photo" role="img" aria-label="A tractor working across a green field at sunrise" />
      <div className="hero-shade" />
      <div className="hero-content page-wrap">
        <p className="eyebrow hero-eyebrow"><span /> Built for the people who grow India</p>
        <h1>Good tools.<br /><em>Better harvests.</em></h1>
        <p className="hero-intro">Find the farm equipment you need, from farmers near you. Or put your idle machinery to work and earn from it.</p>
          <Link className="hero-link" to="/equipment">Explore equipment <ArrowDownRight size={18} /></Link>
      </div>
      <div className="hero-caption"><span>01 / 05</span><span>Made for Indian farms</span></div>
      <div className="hero-bottom page-wrap"><span>Local equipment. Shared opportunity.</span><span className="hero-bottom-line" /></div>
      <SearchPanel />
    </section>
  )
}

function Categories() {
  return (
    <section className="categories-section section-pad" aria-labelledby="categories-heading">
      <div className="page-wrap">
        <div className="section-heading category-heading">
          <div><p className="eyebrow">The right tool for the job</p><h2 id="categories-heading">What are you looking for?</h2></div>
          <Link className="text-link" to="/equipment">Browse all equipment <ArrowRight size={17} /></Link>
        </div>
        <div className="category-list">
          {categories.map(({ name, detail, icon: Icon }, index) => (
            <a className="category-item" href="#equipment" key={name}>
              <span className="category-number">0{index + 1}</span>
              <span className="category-icon"><Icon size={26} strokeWidth={1.55} /></span>
              <span className="category-copy"><strong>{name}</strong><small>{detail}</small></span>
              <ArrowRight className="category-arrow" size={18} />
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}

function EquipmentCard({ item }) {
  return (
    <article className="equipment-card">
      <div className="equipment-image" style={{ backgroundImage: `url("https://images.unsplash.com/${item.image}")`, backgroundPosition: item.imagePosition }}>
        <span className="sample-tag">Sample listing</span>
        <span className="equipment-label"><Check size={12} /> {item.label}</span>
      </div>
      <div className="equipment-info">
        <div className="equipment-title-row"><div><p className="equipment-type">{item.type}</p><h3>{item.name}</h3></div>
          <p className="equipment-price"><strong>{item.rate}</strong><span>{item.unit}</span></p></div>
        <p className="equipment-location"><MapPin size={14} /> {item.location}</p>
      </div>
    </article>
  )
}

function FeaturedEquipment() {
  return (
    <section className="equipment-section section-pad" id="equipment" aria-labelledby="equipment-heading">
      <div className="page-wrap">
        <div className="section-heading equipment-heading">
          <div><p className="eyebrow">From farms around you</p><h2 id="equipment-heading">Ready when your field is.</h2><p className="section-description">A few examples of the machinery farmers can share through Smart CHC.</p></div>
          <Link className="text-link" to="/equipment">See all equipment <ArrowRight size={17} /></Link>
        </div>
        <div className="equipment-grid">{equipment.map((item) => <EquipmentCard item={item} key={item.name} />)}</div>
        <p className="demo-disclaimer"><CircleHelp size={15} /> Sample equipment and rates shown for demonstration. Listings are not currently available to book.</p>
      </div>
    </section>
  )
}

function HowItWorks() {
  return (
    <section className="how-section section-pad" id="how-it-works">
      <div className="page-wrap how-layout">
        <div className="how-intro"><p className="eyebrow">Simple by design</p><h2>Good things grow<br />when we <em>share.</em></h2><p>Access the machinery you need, or help another farmer get more from theirs.</p><a className="text-link light-link" href="#about">A little more about us <ArrowRight size={17} /></a></div>
        <div className="how-steps">
          <article className="how-step"><span className="step-index">01</span><div><h3>Find what you need</h3><p>Browse equipment shared by local owners. Compare the details, rates and where to find it.</p></div><Search size={20} /></article>
          <article className="how-step"><span className="step-index">02</span><div><h3>Connect with an owner</h3><p>Choose the dates that suit your work and arrange the rental directly with the equipment owner.</p></div><MapPin size={20} /></article>
          <article className="how-step"><span className="step-index">03</span><div><h3>Put it to work</h3><p>Get the job done with the right machine, without the cost of owning one yourself.</p></div><Wheat size={20} /></article>
        </div>
      </div>
    </section>
  )
}

function OwnerCallout() {
  return (
    <section className="owner-section" id="list-equipment">
      <div className="owner-image" role="img" aria-label="Agricultural fields ready for the growing season" />
      <div className="owner-content"><p className="eyebrow">For equipment owners</p><h2>Your machine has<br />more <em>to give.</em></h2><p>Share the equipment you don't use every day. Help a nearby farmer get the job done, and earn a little more from what you own.</p><Link to="/list-equipment" className="button button-dark">List your equipment <ArrowRight size={17} /></Link></div>
      <span className="owner-mark">GROW<br />TOGETHER</span>
    </section>
  )
}

export function Footer() {
  return (
    <footer className="site-footer" id="about">
      <div className="page-wrap">
        <div className="footer-main"><div className="footer-brand-block"><Brand light /><p>A farmer-to-farmer equipment sharing initiative, built with care for Indian agriculture.</p><span className="footer-project">An EPICS project · VIT Bhopal</span></div>
          <div className="footer-links"><div><h3>Explore</h3><Link to="/equipment">Browse equipment</Link><Link to="/#how-it-works">How it works</Link><Link to="/#about">About Smart CHC</Link></div><div><h3>Get involved</h3><Link to="/list-equipment">List equipment</Link><Link to="/register">Create an account</Link><Link to="/login">Log in</Link><Link to="/#about">Contact the team</Link></div></div>
        </div>
        <div className="footer-bottom"><span>© 2026 Smart CHC · VIT Bhopal EPICS</span><span>Built for shared growth <Leaf size={14} /></span></div>
      </div>
    </footer>
  )
}

function HomePage() {
  const location = useLocation()

  useEffect(() => {
    if (location.pathname !== '/' || !location.hash) return undefined

    const targetId = decodeURIComponent(location.hash.slice(1))
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [location.pathname, location.hash])

  return <><Header /><main><Hero /><Categories /><FeaturedEquipment /><HowItWorks /><OwnerCallout /></main><Footer /></>
}

export default HomePage
