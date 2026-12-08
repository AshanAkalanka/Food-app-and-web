import { CheckCircle2, Clock, Filter, Flame, PackageCheck, PackageSearch, Search, XCircle } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import CustomDropdown from '../../components/CustomDropdown'
import api from '../../services/api'

const statuses = ['Pending', 'Preparing', 'Ready', 'Delivered', 'Cancelled']
const formatCurrency = (amount) => `Rs. ${new Intl.NumberFormat('en-LK', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
}).format(Number(amount) || 0)}`

export default function AdminOrders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [updatingId, setUpdatingId] = useState(null)

  useEffect(() => {
    let active = true
    api.get('/admin/orders', { params: { status: statusFilter || undefined } })
      .then((response) => { if (active) { setOrders(response.data); setError('') } })
      .catch((requestError) => active && setError(requestError.response?.data?.message || 'Could not load orders.'))
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [statusFilter])

  const filteredOrders = useMemo(() => {
    const term = query.toLowerCase().trim()
    return orders.filter((order) => !term || `#${order.id} ${order.customerName} ${order.phone} ${order.userEmail}`.toLowerCase().includes(term))
  }, [orders, query])

  const updateStatus = async (id, status) => {
    const previous = orders
    setUpdatingId(id)
    setOrders((current) => current.map((order) => order.id === id ? { ...order, status } : order))
    try { await api.put(`/admin/orders/${id}/status`, { status }); setError('') }
    catch (requestError) { setOrders(previous); setError(requestError.response?.data?.message || 'Could not update the order status.') }
    finally { setUpdatingId(null) }
  }

  return (
    <div className="admin-page">
      <div className="admin-page-heading"><div><p className="admin-eyebrow">Order operations</p><h1>Orders</h1><p>Move each order from the counter to the customer with clear status updates.</p></div></div>
      {error && <div className="admin-alert error">{error}</div>}
      <div className="admin-toolbar">
        <label className="admin-search"><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search order, customer or phone…" aria-label="Search orders" /></label>
        <div style={{ minWidth: '190px' }}>
          <CustomDropdown
            value={statusFilter}
            onChange={(e, val) => { setLoading(true); setStatusFilter(val) }}
            ariaLabel="Filter by order status"
            options={[
              { value: '', label: 'All statuses', icon: Filter },
              { value: 'Pending', label: 'Pending', icon: Clock },
              { value: 'Preparing', label: 'Preparing', icon: Flame },
              { value: 'Ready', label: 'Ready', icon: PackageCheck },
              { value: 'Delivered', label: 'Delivered', icon: CheckCircle2 },
              { value: 'Cancelled', label: 'Cancelled', icon: XCircle },
            ]}
          />
        </div>
        <span>{filteredOrders.length} {filteredOrders.length === 1 ? 'order' : 'orders'}</span>
      </div>
      {loading && !orders.length ? <div className="admin-loading"><span className="loader" />Loading orders…</div> : (
        <div className="admin-table-wrap">
          <table className="admin-table responsive-table orders-table">
            <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Fulfilment</th><th>Total</th><th>Status</th><th>Placed</th></tr></thead>
            <tbody>{filteredOrders.map((order) => (
              <tr key={order.id}>
                <td data-label="Order"><strong>#{order.id}</strong></td>
                <td data-label="Customer"><div className="stacked-cell"><strong>{order.customerName}</strong><span>{order.phone}</span><small>{order.userEmail}</small></div></td>
                <td data-label="Items"><div className="stacked-cell order-items-summary">{order.items.map((item) => <span key={item.productId}>{item.quantity} × {item.productName}</span>)}</div></td>
                <td data-label="Fulfilment"><div className="stacked-cell"><strong>{order.orderType}</strong>{order.address && <span>{order.address}</span>}</div></td>
                <td data-label="Total"><div className="stacked-cell"><strong>{formatCurrency(order.total)}</strong>{Number(order.deliveryFee) > 0 && <small>{formatCurrency(order.deliveryFee)} delivery</small>}</div></td>
                <td data-label="Status">
                  <div style={{ minWidth: '165px' }}>
                    <CustomDropdown
                      className="table-status-dropdown"
                      value={order.status}
                      disabled={updatingId === order.id}
                      onChange={(e, val) => updateStatus(order.id, val)}
                      options={[
                        { value: 'Pending', label: 'Pending', icon: Clock },
                        { value: 'Preparing', label: 'Preparing', icon: Flame },
                        { value: 'Ready', label: 'Ready', icon: PackageCheck },
                        { value: 'Delivered', label: 'Delivered', icon: CheckCircle2 },
                        { value: 'Cancelled', label: 'Cancelled', icon: XCircle },
                      ]}
                    />
                  </div>
                </td>
                <td data-label="Placed"><span className="date-cell">{new Date(order.createdAt).toLocaleDateString()}<small>{new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small></span></td>
              </tr>
            ))}</tbody>
          </table>
          {!filteredOrders.length && <div className="admin-inline-empty"><PackageSearch size={30} /><strong>No orders found</strong><span>New orders or matching results will appear here.</span></div>}
        </div>
      )}
    </div>
  )
}
