import { useEffect, useState } from 'react'
import logo from '../assets/logo.png'

import {
  Menu,
  ToggleRight,
  ShoppingBag,
  UserRound,
  X,
} from 'lucide-react'

import {
  Link,
  NavLink,
  useNavigate,
} from 'react-router-dom'

import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false)

  const { user, isAdmin, logout } = useAuth()
  const { itemCount } = useCart()

  const navigate = useNavigate()

  useEffect(() => {
    const closeOnEscape = (event) => event.key === 'Escape' && setMenuOpen(false)
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [])

  const closeMenu = () => {
    setMenuOpen(false)
  }

  const handleLogout = () => {
    logout()
    closeMenu()
    navigate('/')
  }

  return (
    <header className="site-header">
      <Link
        className="brand"
        to="/"
        onClick={closeMenu}
      >
        <img
          src={logo}
          alt="Morning Mug"
          className="brand-logo"
        />
        <span className="brand-text">
          Morning Mug
        </span>
      </Link>

      <nav
        id="main-navigation"
        className={
          menuOpen
            ? 'main-navigation open'
            : 'main-navigation'
        }
      >
        <NavLink to="/" onClick={closeMenu}>
          Home
        </NavLink>

        <NavLink to="/menu" onClick={closeMenu}>
          Menu
        </NavLink>

        <NavLink to="/about" onClick={closeMenu}>
          About
        </NavLink>

        <NavLink to="/contact" onClick={closeMenu}>
          Contact
        </NavLink>

        {user && !isAdmin && (
          <NavLink
            to="/orders"
            onClick={closeMenu}
          >
            My orders
          </NavLink>
        )}

        {isAdmin && (
          <NavLink
            to="/admin"
            onClick={closeMenu}
          >
            Admin Dashboard
          </NavLink>
        )}
      </nav>

      <div className="header-actions">

        {user ? (
          <Link
            className="account-button"
            to="/profile"
            onClick={closeMenu}
            aria-label="Open profile"
          >
            {user.profileImageUrl ? (
              <img className="header-profile-image" src={user.profileImageUrl} alt="" />
            ) : (
              <UserRound size={18} />
            )}
            <span>
              {user.name.split(' ')[0]}
            </span>
          </Link>
        ) : (
          <Link
            className="account-button"
            to="/login"
          >
            <UserRound size={18} />
            <span>Sign in</span>
          </Link>
        )}

        {user && (
          <button
            className="header-logout-button"
            type="button"
            onClick={handleLogout}
            aria-label="Sign out"
          >
            <ToggleRight size={18} />
            <span>Logout</span>
          </button>
        )}

        <Link
          className="cart-button"
          to="/cart"
          aria-label={`Cart containing ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`}
        >
          <ShoppingBag size={21} />

          {itemCount > 0 && (
            <span className="cart-count">
              {itemCount}
            </span>
          )}
        </Link>

        <button
          className="mobile-menu-button"
          type="button"
          onClick={() => setMenuOpen((current) => !current)}
          aria-label="Open navigation"
          aria-expanded={menuOpen}
          aria-controls="main-navigation"
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
    </header>
  )
}
