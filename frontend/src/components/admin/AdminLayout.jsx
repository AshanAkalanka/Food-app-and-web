import {
  Coffee,
  Grid2X2,
  LayoutDashboard,
  ToggleRight,
  Mail,
  Menu,
  ShoppingBag,
  SlidersHorizontal,
  Store,
  Users,
  X,
} from 'lucide-react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import logo from '../../assets/logo.png'
import ScrollToTop from '../ScrollToTop'
import PageLoadingBar from '../PageLoadingBar'

const navigation = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Coffee },
  { to: '/admin/categories', label: 'Categories', icon: Grid2X2 },
  { to: '/admin/branches', label: 'Branches', icon: Store },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/users', label: 'Customers', icon: Users },
  { to: '/admin/messages', label: 'Enquiries', icon: Mail },
  { to: '/admin/settings', label: 'Settings', icon: SlidersHorizontal },
]

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <div className="admin-shell">
      <ScrollToTop />
      <PageLoadingBar />
      {sidebarOpen && (
        <button
          type="button"
          className="admin-sidebar-scrim"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="admin-sidebar-brand">
          <Link to="/admin" onClick={() => setSidebarOpen(false)}>
            <img src={logo} alt="" />
            <div>
              <strong>Morning Mug</strong>
              <span>Management</span>
            </div>
          </Link>
          <button type="button" className="admin-sidebar-close" onClick={() => setSidebarOpen(false)} aria-label="Close navigation">
            <X size={20} />
          </button>
        </div>

        <p className="admin-nav-label">Workspace</p>
        <nav className="admin-nav" aria-label="Admin navigation">
          {navigation.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} onClick={() => setSidebarOpen(false)}>
              <Icon size={19} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          <Link className="admin-store-link" to="/">
            <Store size={17} /> View storefront
          </Link>
          <button className="admin-logout-btn" type="button" onClick={handleLogout}>
            <ToggleRight size={18} /> Sign out
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-title">
            <button type="button" className="admin-menu-button" onClick={() => setSidebarOpen(true)} aria-label="Open navigation">
              <Menu size={21} />
            </button>
            <div>
              <span>Morning Mug</span>
              <strong>Admin workspace</strong>
            </div>
          </div>
          <Link className="admin-user-pill" to="/profile" aria-label="Open profile">
            <span>
              {user?.profileImageUrl
                ? <img src={user.profileImageUrl} alt="" />
                : user?.name?.slice(0, 1).toUpperCase()}
            </span>
            <div>
              <strong>{user?.name}</strong>
              <small>Administrator</small>
            </div>
          </Link>
        </header>

        <div className="admin-content page-transition-wrap" key={location.pathname}>
          <Outlet />
        </div>
      </main>
    </div>
  )
}
