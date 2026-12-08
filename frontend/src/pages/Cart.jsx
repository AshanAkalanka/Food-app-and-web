import {
  Minus,
  Plus,
  CheckCircle2,
  ShoppingBag,
  Trash2,
} from 'lucide-react'

import {
  useEffect,
  useState,
} from 'react'

import {
  Link,
  useNavigate,
} from 'react-router-dom'

import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useCurrency } from '../context/CurrencyContext'
import api from '../services/api'

export default function Cart() {
  const {
    items,
    subtotal,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart()

  const {
    user,
    isAuthenticated,
  } = useAuth()

  const navigate = useNavigate()
  const { formatCurrency } = useCurrency()

  const [orderType, setOrderType] =
    useState('Pickup')

  const [form, setForm] = useState({
    customerName: '',
    phone: '',
    address: '',
  })

  const [submitting, setSubmitting] =
    useState(false)

  const [error, setError] = useState('')

  const [storeSettings, setStoreSettings] = useState({
    deliveryCharge: 2.5,
    minimumOrderAmount: 0,
    freeDeliveryThreshold: null,
    isAcceptingOrders: true,
    estimatedDeliveryMinutes: 35,
    pickupPreparationMinutes: 15,
  })

  useEffect(() => {
    if (!user) return undefined
    const timer = window.setTimeout(() => {
      setForm((current) => current.customerName ? current : { ...current, customerName: user.name })
    }, 0)
    return () => window.clearTimeout(timer)
  }, [user])

  useEffect(() => {
    let active = true

    api.get('/store/settings')
      .then((response) => {
        if (active) {
          setStoreSettings({
            ...response.data,
            deliveryCharge: Number(response.data.deliveryCharge) || 0,
            minimumOrderAmount: Number(response.data.minimumOrderAmount) || 0,
            freeDeliveryThreshold: response.data.freeDeliveryThreshold == null
              ? null
              : Number(response.data.freeDeliveryThreshold),
          })
        }
      })
      .catch(() => {
        // Keep the safe default while the API is unavailable.
      })

    return () => {
      active = false
    }
  }, [])

  const hasFreeDelivery =
    storeSettings.freeDeliveryThreshold != null &&
    subtotal >= storeSettings.freeDeliveryThreshold

  const deliveryFee =
    orderType === 'Delivery' && !hasFreeDelivery
      ? storeSettings.deliveryCharge
      : 0

  const total = subtotal + deliveryFee
  const minimumNotMet = subtotal < storeSettings.minimumOrderAmount

  const handleChange = (event) => {
    const { name, value } = event.target

    setForm((current) => ({
      ...current,
      [name]: value,
    }))
  }

  const placeOrder = async (event) => {
    event.preventDefault()

    if (!isAuthenticated) {
      navigate('/login', {
        state: {
          from: '/cart',
        },
      })

      return
    }

    setSubmitting(true)
    setError('')

    try {
      await api.post('/orders', {
        customerName: form.customerName,
        phone: form.phone,
        address:
          orderType === 'Delivery'
            ? form.address
            : '',
        orderType,
        items: items.map((item) => ({
          productId: item.id,
          quantity: item.quantity,
        })),
      })

      clearCart()
      navigate('/orders')
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          'Could not place your order.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (items.length === 0) {
    return (
      <section className="empty-cart container">
        <ShoppingBag size={54} />

        <h1>Your cart is empty</h1>

        <p>
          Explore the menu and add something
          delicious.
        </p>

        <Link
          className="button primary-button"
          to="/menu"
        >
          Explore menu
        </Link>
      </section>
    )
  }

  return (
    <>
      <section className="small-page-header">
        <div className="container">
          <p className="eyebrow">Your order</p>
          <h1>Shopping cart</h1>
        </div>
      </section>

      <section className="section container cart-layout">
        <div className="cart-items">
          {items.map((item) => (
            <article
              key={item.id}
              className="cart-item"
            >
              <img
                src={item.imageUrl}
                alt={item.name}
              />

              <div className="cart-item-info">
                <p className="eyebrow">
                  {item.categoryName}
                </p>

                <h2>{item.name}</h2>

                <strong>
                  {formatCurrency(item.price)}
                </strong>
              </div>

              <div className="cart-item-actions">
                <div className="quantity-control">
                  <button
                    type="button"
                    onClick={() =>
                      updateQuantity(
                        item.id,
                        item.quantity - 1,
                      )
                    }
                  >
                    <Minus size={16} />
                  </button>

                  <span>{item.quantity}</span>

                  <button
                    type="button"
                    onClick={() =>
                      updateQuantity(
                        item.id,
                        item.quantity + 1,
                      )
                    }
                  >
                    <Plus size={16} />
                  </button>
                </div>

                <strong>
                  {formatCurrency(
                    Number(item.price) *
                    item.quantity
                  )}
                </strong>

                <button
                  type="button"
                  className="remove-button"
                  onClick={() =>
                    removeItem(item.id)
                  }
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </article>
          ))}
        </div>

        <form
          className="checkout-panel"
          onSubmit={placeOrder}
        >
          <p className="eyebrow">Checkout</p>

          <h2>Complete your order</h2>

          {!storeSettings.isAcceptingOrders && (
            <p className="checkout-store-notice closed">
              Online ordering is temporarily paused.
            </p>
          )}

          <div className="order-type-buttons">
            <button
              type="button"
              className={
                orderType === 'Pickup'
                  ? 'active'
                  : ''
              }
              onClick={() =>
                setOrderType('Pickup')
              }
            >
              Pickup
            </button>

            <button
              type="button"
              className={
                orderType === 'Delivery'
                  ? 'active'
                  : ''
              }
              onClick={() =>
                setOrderType('Delivery')
              }
            >
              Delivery
            </button>
          </div>

          <p className="checkout-fulfilment-time">
            Estimated {orderType === 'Delivery' ? 'delivery' : 'pickup'} time:{' '}
            <strong>
              {orderType === 'Delivery'
                ? storeSettings.estimatedDeliveryMinutes
                : storeSettings.pickupPreparationMinutes} minutes
            </strong>
          </p>

          <label htmlFor="customerName">
            Full name
          </label>

          <input
            id="customerName"
            name="customerName"
            type="text"
            value={form.customerName}
            onChange={handleChange}
            required
          />

          <label htmlFor="phone">
            Phone number
          </label>

          <input
            id="phone"
            name="phone"
            type="tel"
            value={form.phone}
            onChange={handleChange}
            required
          />

          {orderType === 'Delivery' && (
            <>
              <label htmlFor="address">
                Delivery address
              </label>

              <textarea
                id="address"
                name="address"
                value={form.address}
                onChange={handleChange}
                rows="4"
                required
              />
            </>
          )}

          <div className="checkout-summary">
            {storeSettings.minimumOrderAmount > 0 && (
              <p className={minimumNotMet ? 'minimum-warning' : 'minimum-reached'}>
                Minimum order: {formatCurrency(storeSettings.minimumOrderAmount)}
              </p>
            )}

            {orderType === 'Delivery' && storeSettings.freeDeliveryThreshold != null && (
              <p className={hasFreeDelivery ? 'minimum-reached' : ''}>
                {hasFreeDelivery
                  ? 'Free delivery unlocked'
                  : `Free delivery over ${formatCurrency(storeSettings.freeDeliveryThreshold)}`}
              </p>
            )}

            <div>
              <span>Subtotal</span>
              <strong>
                {formatCurrency(subtotal)}
              </strong>
            </div>

            <div>
              <span>Delivery fee</span>
              <strong>
                {formatCurrency(deliveryFee)}
              </strong>
            </div>

            <div className="checkout-total">
              <span>Total</span>
              <strong>
                {formatCurrency(total)}
              </strong>
            </div>
          </div>

          {error && (
            <p className="message error-message">
              {error}
            </p>
          )}

          {!isAuthenticated && (
            <p className="checkout-login-message">
              You will be asked to sign in before
              placing the order.
            </p>
          )}

          <button
            className="button primary-button full-button"
            type="submit"
            disabled={submitting || !storeSettings.isAcceptingOrders || minimumNotMet}
          >
            {submitting
              ? 'Placing order...'
              : !storeSettings.isAcceptingOrders
                ? 'Ordering paused'
                : minimumNotMet
                  ? `Add ${formatCurrency(storeSettings.minimumOrderAmount - subtotal)} more`
              : (<><CheckCircle2 size={18} /> Place order</>)}
          </button>
        </form>
      </section>
    </>
  )
}
