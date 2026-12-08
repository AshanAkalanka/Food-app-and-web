import { useEffect, useState } from 'react'
import {
  ArrowRight,
  Coffee,
  ShoppingBag,
  TrendingUp,
  Users,
  CheckCircle2,
  Clock,
  Sparkles,
  ChevronRight,
  Flame,
  Calendar,
  Plus,
  MapPin,
  ArrowUpRight,
  ArrowDownRight,
  Eye,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import api from '../../services/api'

const formatCurrency = (amount) =>
  `Rs. ${new Intl.NumberFormat('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0)}`

const formatShortCurrency = (amount) => {
  const num = Number(amount) || 0
  if (num >= 1000000) return `Rs. ${(num / 1000000).toFixed(1)}M`
  if (num >= 1000) return `Rs. ${(num / 1000).toFixed(1)}k`
  return `Rs. ${num.toFixed(0)}`
}

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [metric, setMetric] = useState('revenue') // 'revenue' | 'orders'
  const [activeBar, setActiveBar] = useState(null)
  const [activeWeekday, setActiveWeekday] = useState(null)

  useEffect(() => {
    let active = true
    api
      .get('/admin/stats')
      .then((response) => active && setStats(response.data))
      .catch(() => active && setError('Dashboard data is unavailable right now.'))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  if (loading)
    return (
      <div className="admin-loading">
        <span className="loader" />
        Loading your workspace…
      </div>
    )

  if (error || !stats)
    return (
      <div className="admin-empty">
        <Coffee size={30} />
        <strong>Could not load the dashboard</strong>
        <span>{error}</span>
      </div>
    )

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const todayFormatted = new Intl.DateTimeFormat('en-LK', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date())

  const cards = [
    {
      label: 'Delivered Revenue',
      value: formatCurrency(stats.totalRevenue),
      subtext: 'Completed sales',
      icon: TrendingUp,
      tone: 'emerald',
      badge: stats.trendPercentage ? `${stats.trendPercentage} trend` : null,
      badgePositive: !String(stats.trendPercentage || '').startsWith('-'),
    },
    {
      label: 'Total Orders',
      value: `${stats.totalOrders} Orders`,
      subtext: `${stats.statusCounts?.Delivered || 0} Delivered`,
      icon: ShoppingBag,
      tone: 'blue',
      badge: `${(stats.statusCounts?.Preparing || 0) + (stats.statusCounts?.Ready || 0) + (stats.statusCounts?.Pending || 0)} In Pipeline`,
      badgePositive: true,
    },
    {
      label: 'Menu Items',
      value: `${stats.totalProducts} Items`,
      subtext: `Across ${stats.totalCategories} categories`,
      icon: Coffee,
      tone: 'amber',
      badge: 'Active Menu',
      badgePositive: true,
    },
    {
      label: 'Registered Customers',
      value: `${stats.totalUsers} Customers`,
      subtext: 'Active accounts',
      icon: Users,
      tone: 'purple',
      badge: 'All Verified',
      badgePositive: true,
    },
  ]

  const dailySales = stats.dailySales || []
  const maxMetricVal = Math.max(
    ...dailySales.map((d) => (metric === 'revenue' ? d.revenue : d.orders)),
    metric === 'revenue' ? 1000 : 10
  )

  const displayAverage =
    metric === 'revenue'
      ? formatCurrency(stats.averageDailyRevenue || 0)
      : `${Math.round(stats.averageDailyOrders || 0)} orders`

  const weekdayStats = stats.weekdayStats || []
  const categoryStats = stats.categoryStats || []
  const statusCounts = stats.statusCounts || {}

  // Peak day computation
  const peakSalesDay = [...dailySales].sort((a, b) => b.revenue - a.revenue)[0]
  const busiestWeekday = [...weekdayStats].sort((a, b) => b.orderCount - a.orderCount)[0]

  return (
    <div className="admin-page admin-overview-page">
      {/* 1. Executive Top Header */}
      <div className="admin-overview-header">
        <div className="admin-overview-header-left">
          <div className="admin-overview-eyebrow-row">
            <span className="admin-overview-pill">
              <span className="live-pulse-dot" /> Live System Active
            </span>
            <span className="admin-date-text">
              <Calendar size={13} />
              {todayFormatted}
            </span>
          </div>
          <h1>{greeting}, Admin</h1>
          <p>Real-time operations, daily activity trends, and menu performance across your network.</p>
        </div>

        <div className="admin-overview-actions">
          <Link className="admin-action-btn ghost" to="/admin/branches">
            <MapPin size={15} /> Branches
          </Link>
          <Link className="admin-action-btn ghost" to="/admin/orders">
            <ShoppingBag size={15} /> Orders
          </Link>
          <Link className="admin-action-btn primary" to="/admin/products">
            <Plus size={16} /> Add Product
          </Link>
        </div>
      </div>

      {/* 2. Top 4 Aligned KPI Metric Cards */}
      <div className="admin-overview-kpi-grid">
        {cards.map(({ label, value, subtext, icon: Icon, tone, badge, badgePositive }) => (
          <article className="overview-kpi-card" key={label}>
            <div className="kpi-card-top">
              <span className="kpi-label">{label}</span>
              <div className={`kpi-icon-pill ${tone}`}>
                <Icon size={19} />
              </div>
            </div>

            <div className="kpi-card-middle">
              <strong className="kpi-value">{value}</strong>
            </div>

            <div className="kpi-card-bottom">
              <span className="kpi-subtext">{subtext}</span>
              {badge && (
                <span className={`kpi-badge ${badgePositive ? 'positive' : 'negative'}`}>
                  {badge}
                </span>
              )}
            </div>
          </article>
        ))}
      </div>

      {/* 3. Main Analytics Section: 30-Day Activity (Left) & Weekly Rhythm (Right) */}
      <div className="overview-analytics-grid">
        {/* Left Card: 30-Day Sales & Volume Histogram */}
        <section className="overview-panel chart-panel">
          <div className="panel-header-with-toggle">
            <div>
              <span className="overview-eyebrow">Performance Trends</span>
              <h3>30-Day Activity</h3>
            </div>

            <div className="metric-toggle-group" role="tablist">
              <button
                type="button"
                className={`metric-toggle-btn ${metric === 'revenue' ? 'active' : ''}`}
                onClick={() => setMetric('revenue')}
              >
                Revenue
              </button>
              <button
                type="button"
                className={`metric-toggle-btn ${metric === 'orders' ? 'active' : ''}`}
                onClick={() => setMetric('orders')}
              >
                Orders
              </button>
            </div>
          </div>

          <div className="chart-stat-callout">
            <div className="chart-stat-item">
              <span className="callout-label">Daily Average</span>
              <div className="callout-value-row">
                <strong className="callout-value">{displayAverage}</strong>
                <span className="callout-unit">/ day</span>
              </div>
            </div>
            <div className="chart-stat-item right">
              <span className="callout-period-badge">
                <Calendar size={13} /> {stats.currentMonth || 'Current Month'}
              </span>
            </div>
          </div>

          {/* Histogram Wrapper */}
          <div className="histogram-wrapper">
            <div className="histogram-gridlines" aria-hidden="true">
              <div className="gridline-row">
                <span className="gridline-label">
                  {metric === 'revenue' ? formatShortCurrency(maxMetricVal) : maxMetricVal}
                </span>
                <div className="gridline-line" />
              </div>
              <div className="gridline-row">
                <span className="gridline-label">
                  {metric === 'revenue' ? formatShortCurrency(maxMetricVal / 2) : Math.round(maxMetricVal / 2)}
                </span>
                <div className="gridline-line" />
              </div>
              <div className="gridline-row">
                <span className="gridline-label">0</span>
                <div className="gridline-line base" />
              </div>
            </div>

            <div className="histogram-bars-container">
              {dailySales.map((dayData, idx) => {
                const val = metric === 'revenue' ? dayData.revenue : dayData.orders
                const heightPercent = val > 0 && maxMetricVal > 0 ? Math.max(Math.round((val / maxMetricVal) * 94), 4) : 0
                const isHovered = activeBar === idx

                return (
                  <div
                    key={dayData.fullDate || idx}
                    className="histogram-col"
                    onMouseEnter={() => setActiveBar(idx)}
                    onMouseLeave={() => setActiveBar(null)}
                  >
                    {isHovered && (
                      <div className="histogram-tooltip">
                        <strong>{dayData.date}</strong>
                        <span>{formatCurrency(dayData.revenue)}</span>
                        <small>{dayData.orders} orders</small>
                      </div>
                    )}

                    <div
                      className={`histogram-bar ${isHovered ? 'active' : ''}`}
                      style={{ height: `${heightPercent}%` }}
                    />

                    {(dayData.day === 2 ||
                      dayData.day === 9 ||
                      dayData.day === 16 ||
                      dayData.day === 23 ||
                      dayData.day === 30) && (
                      <span className="histogram-x-label">{dayData.day}</span>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Footer Metrics Row */}
          <div className="chart-footer-pills">
            <div className="chart-pill-item">
              <span className="pill-title">Trend</span>
              <span className={`pill-val ${String(stats.trendPercentage || '').startsWith('-') ? 'negative' : 'positive'}`}>
                {String(stats.trendPercentage || '').startsWith('-') ? (
                  <ArrowDownRight size={14} />
                ) : (
                  <ArrowUpRight size={14} />
                )}
                {stats.trendPercentage || '0%'}
              </span>
            </div>

            <div className="chart-pill-item">
              <span className="pill-title">Peak Day</span>
              <span className="pill-val dark">
                <Flame size={14} color="#f59e0b" />
                {peakSalesDay && peakSalesDay.revenue > 0 ? `${peakSalesDay.date} (${formatShortCurrency(peakSalesDay.revenue)})` : 'N/A'}
              </span>
            </div>

            <div className="chart-pill-item">
              <span className="pill-title">Fulfillment</span>
              <span className="pill-val positive">
                <CheckCircle2 size={14} color="#16a34a" />
                {stats.fulfillmentRate || '100%'}
              </span>
            </div>
          </div>
        </section>

        {/* Right Card: Weekly Rhythm Capsule Chart */}
        <section className="overview-panel weekly-panel">
          <div className="panel-header-clean">
            <div>
              <span className="overview-eyebrow">Weekly Rhythm</span>
              <h3>Orders by Day</h3>
            </div>
            <span className="panel-badge-pill">7-Day View</span>
          </div>

          <div className="capsule-chart-container">
            {weekdayStats.map((item, idx) => {
              const isHovered = activeWeekday === idx
              const isPeak = busiestWeekday?.day === item.day

              return (
                <div
                  key={item.day || idx}
                  className="capsule-col"
                  onMouseEnter={() => setActiveWeekday(idx)}
                  onMouseLeave={() => setActiveWeekday(null)}
                >
                  {isHovered && (
                    <div className="capsule-tooltip">
                      <strong>{item.day}</strong>
                      <span>{item.orderCount} orders</span>
                      <small>{formatShortCurrency(item.revenue)}</small>
                    </div>
                  )}

                  <div className={`capsule-track ${isPeak ? 'peak-track' : ''}`}>
                    <div
                      className={`capsule-fill ${isPeak ? 'peak-fill' : ''}`}
                      style={{ height: `${item.percentage}%` }}
                    />
                  </div>

                  <span className={`capsule-label ${isHovered || isPeak ? 'active' : ''}`}>
                    {item.code}
                  </span>
                </div>
              )
            })}
          </div>

          <div className="weekly-summary-box">
            <div className="weekly-summary-item">
              <span className="weekly-summary-label">Busiest Day</span>
              <strong className="weekly-summary-val">
                <Flame size={14} color="#f59e0b" />
                {busiestWeekday?.day || 'Friday'} ({busiestWeekday?.orderCount || 0} orders)
              </strong>
            </div>
            <div className="weekly-summary-item right">
              <span className="weekly-summary-label">Weekly Volume</span>
              <strong className="weekly-summary-val">
                {weekdayStats.reduce((sum, d) => sum + (d.orderCount || 0), 0)} orders
              </strong>
            </div>
          </div>
        </section>
      </div>

      {/* 4. Secondary Row: Category Popularity & Pipeline Status */}
      <div className="overview-split-grid">
        {/* Category Share */}
        <section className="overview-panel category-panel">
          <div className="panel-header-clean">
            <div>
              <span className="overview-eyebrow">Menu Popularity</span>
              <h3>Category Split</h3>
            </div>
            <Link to="/admin/categories" className="panel-clean-link">
              View All <ChevronRight size={14} />
            </Link>
          </div>

          <div className="category-progress-list">
            {categoryStats.length ? (
              categoryStats.map((cat) => (
                <div className="category-progress-item" key={cat.slug || cat.name}>
                  <div className="cat-progress-meta">
                    <span className="cat-name">{cat.name}</span>
                    <div className="cat-meta-right">
                      <span className="cat-product-count">{cat.productCount || 0} items</span>
                      <span className="cat-pct">{cat.orderShare}%</span>
                    </div>
                  </div>
                  <div className="cat-progress-track">
                    <div
                      className="cat-progress-fill"
                      style={{ width: `${Math.max(cat.orderShare, 3)}%` }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <p className="overview-empty-text">No category data available yet.</p>
            )}
          </div>
        </section>

        {/* Live Order Pipeline Status */}
        <section className="overview-panel pipeline-panel">
          <div className="panel-header-clean">
            <div>
              <span className="overview-eyebrow">Order Fulfillment</span>
              <h3>Live Pipeline</h3>
            </div>
            <Link to="/admin/orders" className="panel-clean-link">
              Manage Orders <ChevronRight size={14} />
            </Link>
          </div>

          <div className="status-chips-grid">
            <div className="status-chip delivered">
              <div className="status-chip-header">
                <CheckCircle2 size={16} />
                <span className="chip-name">Delivered</span>
              </div>
              <span className="chip-count">{statusCounts.Delivered || 0}</span>
            </div>

            <div className="status-chip preparing">
              <div className="status-chip-header">
                <Flame size={16} />
                <span className="chip-name">Preparing</span>
              </div>
              <span className="chip-count">{statusCounts.Preparing || 0}</span>
            </div>

            <div className="status-chip ready">
              <div className="status-chip-header">
                <Sparkles size={16} />
                <span className="chip-name">Ready</span>
              </div>
              <span className="chip-count">{statusCounts.Ready || 0}</span>
            </div>

            <div className="status-chip pending">
              <div className="status-chip-header">
                <Clock size={16} />
                <span className="chip-name">Pending</span>
              </div>
              <span className="chip-count">{statusCounts.Pending || 0}</span>
            </div>
          </div>

          <div className="pipeline-footer-note">
            <Clock size={13} />
            <span>Average preparation & delivery dispatch turnaround is ~25 mins</span>
          </div>
        </section>
      </div>

      {/* 5. Bottom Section: Incoming Recent Orders Table */}
      <section className="overview-panel orders-panel">
        <div className="panel-header-clean">
          <div>
            <span className="overview-eyebrow">Order Flow</span>
            <h3>Incoming Recent Orders</h3>
          </div>
          <Link to="/admin/orders" className="panel-clean-link">
            View All Orders <ArrowRight size={14} />
          </Link>
        </div>

        {stats.recentOrders && stats.recentOrders.length ? (
          <div className="overview-table-wrap">
            <table className="overview-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Status</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Placed At</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentOrders.map((order) => {
                  const initial = (order.customerName || 'U').charAt(0).toUpperCase()
                  return (
                    <tr key={order.id}>
                      <td>
                        <span className="overview-order-badge">#{order.id}</span>
                      </td>
                      <td>
                        <div className="customer-cell">
                          <span className="customer-avatar-initial">{initial}</span>
                          <strong>{order.customerName}</strong>
                        </div>
                      </td>
                      <td>
                        <span className={`status-badge status-${order.status?.toLowerCase()}`}>
                          {order.status}
                        </span>
                      </td>
                      <td>
                        <span className="items-count-text">{order.itemsCount || 1} items</span>
                      </td>
                      <td>
                        <strong className="order-total-text">{formatCurrency(order.total)}</strong>
                      </td>
                      <td>
                        <span className="order-time-text">
                          {new Date(order.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}{' '}
                          · {new Date(order.createdAt).toLocaleDateString()}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <Link
                          to={`/admin/orders`}
                          className="table-action-pill"
                          title="Manage order in Orders"
                        >
                          <Eye size={13} /> View
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="admin-inline-empty">
            <Clock size={28} />
            <strong>No orders placed yet</strong>
            <span>Incoming customer orders will appear here in real time.</span>
          </div>
        )}
      </section>
    </div>
  )
}
