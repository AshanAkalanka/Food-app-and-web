import { ArrowLeft, ArrowRight, Coffee, Home } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

export default function NotFound() {
  const location = useLocation()
  const navigate = useNavigate()

  return (
    <section className="not-found-page">
      <div className="not-found-orbit orbit-one" aria-hidden="true" />
      <div className="not-found-orbit orbit-two" aria-hidden="true" />

      <div className="container not-found-layout">
        <div className="not-found-visual" aria-hidden="true">
          <span>4</span>
          <div className="not-found-cup">
            <Coffee size={58} strokeWidth={1.4} />
          </div>
          <span>4</span>
          <small>Nothing brewing here</small>
        </div>

        <div className="not-found-content">
          <p className="not-found-eyebrow">Lost your way?</p>
          <h1>Page not found</h1>
          <p className="not-found-description">
            This page may have moved, the address may be incorrect, or the link
            may no longer be available.
          </p>

          <div className="not-found-path">
            <span>Requested page</span>
            <code>{location.pathname}</code>
          </div>

          <div className="not-found-actions">
            <Link className="button not-found-primary" to="/">
              <Home size={17} /> Return home
            </Link>
            <Link className="button not-found-secondary" to="/menu">
              Browse menu <ArrowRight size={17} />
            </Link>
          </div>

          <button className="not-found-back" type="button" onClick={() => navigate(-1)}>
            <ArrowLeft size={16} /> Go back to the previous page
          </button>
        </div>
      </div>
    </section>
  )
}
