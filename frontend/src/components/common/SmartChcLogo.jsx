import { Link } from 'react-router-dom'

function SmartChcLogo({ size = 'medium', variant = 'default', showWordmark = true, className = '' }) {
  const logoClass = [
    'smart-chc-logo',
    `smart-chc-logo--${size}`,
    variant === 'light' ? 'smart-chc-logo--light' : '',
    showWordmark ? '' : 'smart-chc-logo--mark-only',
    className,
  ].filter(Boolean).join(' ')

  return (
    <Link className={logoClass} to="/" aria-label="Smart CHC home">
      <svg className="smart-chc-logo-mark" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
        <rect className="smart-chc-logo-tile" x="1" y="1" width="46" height="46" rx="15" />
        <circle className="smart-chc-logo-wheel" cx="24" cy="24" r="16" />
        <path className="smart-chc-logo-spokes" d="M24 8v4m16 12h-4M24 40v-4M8 24h4" />
        <path className="smart-chc-logo-crop" d="M24 35V19m0 8c-1.4-4.2-5.2-6.3-10-6.1.2 4.6 4.3 7.5 10 7.3m0-4.2c1.5-4.8 5.1-7.2 10-7-.1 4.8-4.1 8.3-10 8.6" />
        <path className="smart-chc-logo-furrow" d="M17.5 32.5c1.9 1.3 4.1 2 6.5 2.1m6.5-2.1c-1.9 1.3-4.1 2-6.5 2.1" />
      </svg>
      {showWordmark && <span className="smart-chc-wordmark"><strong>smart</strong><span>chc</span></span>}
    </Link>
  )
}

export default SmartChcLogo
