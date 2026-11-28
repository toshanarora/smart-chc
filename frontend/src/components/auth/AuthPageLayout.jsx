import { Link } from 'react-router-dom'
import { Footer, Header } from '../../pages/HomePage.jsx'

function AuthPageLayout({ eyebrow, title, description, children, footerText, footerLinkText, footerLinkTo }) {
  return (
    <>
      <Header activePage="Auth" />
      <main className="auth-page">
        <section className="auth-card" aria-labelledby="auth-title">
          <p className="auth-eyebrow">{eyebrow}</p>
          <h1 id="auth-title">{title}</h1>
          <p className="auth-description">{description}</p>
          {children}
          <p className="auth-switch">{footerText} <Link to={footerLinkTo}>{footerLinkText}</Link></p>
        </section>
      </main>
      <Footer isMarketplace />
    </>
  )
}

export default AuthPageLayout
