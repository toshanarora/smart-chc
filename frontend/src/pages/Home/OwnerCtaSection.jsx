import { ArrowRight, Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import ownerMachineryImage from '../../assets/owner-machinery.jpg'

const OWNER_POINTS = [
  'Set your own daily rate and machine details',
  'Offer optional operator support or field delivery',
  'Review and approve rental requests directly',
]

function OwnerCtaSection() {
  const { isAuthenticated } = useAuth()

  return (
    <section className="home-owner-section" id="list-equipment" aria-labelledby="owner-cta-heading">
      {/* Full-bleed background */}
      <div className="home-owner-bg" aria-hidden="true">
        <img
          src={ownerMachineryImage}
          alt=""
          className="home-owner-bg-img"
          loading="lazy"
        />
        <div className="home-owner-overlay" />
      </div>

      <div className="home-owner-content">
        <div className="page-wrap">
          <div className="home-owner-inner">

            <div className="home-owner-copy">
              <p className="home-owner-eyebrow">For Equipment Owners</p>
              <h2 id="owner-cta-heading">
                Your machinery<br />can earn while it rests.
              </h2>
              <p className="home-owner-desc">
                Farmers nearby need what you own. List your tractor, harvester or implement on Smart CHC — manage rental requests and earn from every approved booking.
              </p>
              <ul className="home-owner-points" aria-label="Benefits of listing">
                {OWNER_POINTS.map((point) => (
                  <li key={point}>
                    <Check size={15} aria-hidden="true" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="home-owner-actions">
              <Link className="home-owner-btn-primary" to="/list-equipment">
                List your equipment
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
              {isAuthenticated && (
                <Link className="home-owner-btn-secondary" to="/my-listings">
                  My listings
                </Link>
              )}
            </div>

          </div>
        </div>
      </div>
    </section>
  )
}

export default OwnerCtaSection
