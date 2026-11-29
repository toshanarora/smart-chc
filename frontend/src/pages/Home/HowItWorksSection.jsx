import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

const STEPS = [
  {
    number: '01',
    title: 'Search nearby',
    description:
      'Find tractors, harvesters and implements by category, district and daily rate. See real listings from local owners — with specs, operator support and delivery options.',
  },
  {
    number: '02',
    title: 'Request dates',
    description:
      'Pick your rental window on the equipment page, check live availability and view an estimated cost — then send your request directly to the owner.',
  },
  {
    number: '03',
    title: 'Get to work',
    description:
      'Once approved, coordinate pickup or field delivery. Get the machinery your farm needs for the season — without buying, maintaining or storing it.',
  },
]

function HowItWorksSection() {
  return (
    <section className="home-how-section" id="how-it-works" aria-labelledby="how-heading">
      <div className="page-wrap">

        <div className="home-how-top">
          <div className="home-how-label">
            <span className="home-how-rule" aria-hidden="true" />
            <p className="home-how-eyebrow">How Smart CHC works</p>
          </div>
          <h2 id="how-heading" className="home-how-title">
            From search<br />to harvest.
          </h2>
        </div>

        <ol className="home-how-steps" aria-label="Three steps to rent equipment">
          {STEPS.map(({ number, title, description }) => (
            <li key={number} className="home-how-step">
              <div className="home-how-step-num" aria-hidden="true">{number}</div>
              <div className="home-how-step-body">
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="home-how-cta">
          <Link className="home-how-action" to="/equipment">
            <span>Browse available equipment</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

      </div>
    </section>
  )
}

export default HowItWorksSection
