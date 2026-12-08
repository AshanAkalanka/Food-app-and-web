import logo from '../assets/logo.png'
import { Mail, MapPin, Clock } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          {/* Brand column */}
          <div className="footer-brand">
            <div className="footer-logo">
              <img src={logo} alt="Morning Mug" style={{ height: '36px', objectFit: 'contain' }} />
              <span>Morning Mug</span>
            </div>
            <p>
              Handcrafted coffee, bright flavours and fresh food
              served in a warm, modern space in Colombo, Sri Lanka.
            </p>
          </div>

          {/* Explore column */}
          <div className="footer-column">
            <h3>Explore</h3>
            <Link to="/">Home</Link>
            <Link to="/menu">Menu</Link>
            <Link to="/about">About</Link>
            <Link to="/contact">Contact</Link>
          </div>

          {/* Account column */}
          <div className="footer-column">
            <h3>Account</h3>
            <Link to="/login">Sign In</Link>
            <Link to="/register">Register</Link>
            <Link to="/orders">My Orders</Link>
          </div>

          {/* Visit column */}
          <div className="footer-column">
            <h3>Visit Us</h3>
            <p>
              <MapPin size={14} />
              Colombo, Sri Lanka
            </p>
            <p>
              <Clock size={14} />
              Mon – Fri: 7 am – 8 pm
            </p>
            <p>
              <Mail size={14} />
              hello@morningmug.lk
            </p>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© {currentYear} Morning Mug. All rights reserved.</p>
          <p>Crafted with care in Colombo, Sri Lanka.</p>
        </div>
      </div>
    </footer>
  )
}
