import {
  Coffee,
  PackageCheck,
} from 'lucide-react'

import {
  useEffect,
  useState,
} from 'react'

import {
  Link,
} from 'react-router-dom'

import api from '../services/api'
import { useCurrency } from '../context/CurrencyContext'

export default function Orders() {
  const { formatCurrency } = useCurrency()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadOrders() {
      try {
        const response = await api.get(
          '/orders/mine',
        )

        setOrders(response.data)
      } catch (requestError) {
        setError(
          requestError.response?.data?.message ||
            'Could not load your orders.',
        )
      } finally {
        setLoading(false)
      }
    }

    loadOrders()
  }, [])

  if (loading) {
    return (
      <div className="loading-state large-loading">
        <span className="loader" />
        <p>Loading your orders...</p>
      </div>
    )
  }

  return (
    <>
      <section className="small-page-header">
        <div className="container">
          <p className="eyebrow">
            Customer account
          </p>

          <h1>My orders</h1>
        </div>
      </section>

      <section className="section container">
        {error && (
          <p className="message error-message">
            {error}
          </p>
        )}

        {orders.length === 0 ? (
          <div className="empty-orders">
            <Coffee size={50} />

            <h2>No orders yet</h2>

            <p>
              Your completed orders will appear
              here.
            </p>

            <Link
              className="button primary-button"
              to="/menu"
            >
              Start an order
            </Link>
          </div>
        ) : (
          <div className="orders-list">
            {orders.map((order) => (
              <article
                key={order.id}
                className="order-card"
              >
                <div className="order-card-header">
                  <div>
                    <p className="eyebrow">
                      Order #{order.id}
                    </p>

                    <h2>
                      {new Date(
                        order.createdAt,
                      ).toLocaleDateString()}
                    </h2>
                  </div>

                  <span
                    className={`status-badge status-${order.status.toLowerCase()}`}
                  >
                    <PackageCheck size={16} />
                    {order.status}
                  </span>
                </div>

                <div className="order-information">
                  <span>
                    {order.orderType}
                  </span>

                  <span>
                    {order.customerName}
                  </span>

                  <span>{order.phone}</span>
                </div>

                <div className="order-items">
                  {order.items.map((item) => (
                    <div
                      key={`${order.id}-${item.productId}`}
                    >
                      <span>
                        {item.quantity} ×{' '}
                        {item.productName}
                      </span>

                      <strong>
                        {formatCurrency(item.subtotal)}
                      </strong>
                    </div>
                  ))}
                </div>

                <div className="order-card-footer">
                  <div>
                    {Number(order.deliveryFee) > 0 && (
                      <small>
                        Includes {formatCurrency(order.deliveryFee)} delivery fee
                      </small>
                    )}

                    <span>Total</span>
                  </div>

                  <strong>
                    {formatCurrency(order.total)}
                  </strong>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  )
}
