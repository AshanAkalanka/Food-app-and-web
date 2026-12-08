import { Bike, CheckCircle2, Clock3, Save, ShoppingBag } from 'lucide-react'
import { useEffect, useState } from 'react'
import api from '../../services/api'

const formatCurrency = (amount) => `Rs. ${new Intl.NumberFormat('en-LK', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
}).format(Number(amount) || 0)}`

const initialForm = {
  deliveryCharge: '250.00',
  minimumOrderAmount: '0.00',
  freeDeliveryThreshold: '2500.00',
  isAcceptingOrders: true,
  estimatedDeliveryMinutes: '35',
  pickupPreparationMinutes: '15',
}

const mapSettingsToForm = (settings) => ({
  deliveryCharge: Number(settings.deliveryCharge).toFixed(2),
  minimumOrderAmount: Number(settings.minimumOrderAmount).toFixed(2),
  freeDeliveryThreshold: settings.freeDeliveryThreshold == null
    ? ''
    : Number(settings.freeDeliveryThreshold).toFixed(2),
  isAcceptingOrders: settings.isAcceptingOrders,
  estimatedDeliveryMinutes: String(settings.estimatedDeliveryMinutes),
  pickupPreparationMinutes: String(settings.pickupPreparationMinutes),
})

export default function AdminSettings() {
  const [form, setForm] = useState(initialForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true

    api.get('/admin/settings')
      .then((response) => active && setForm(mapSettingsToForm(response.data)))
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || 'Could not load store settings.')
        }
      })
      .finally(() => active && setLoading(false))

    return () => {
      active = false
    }
  }, [])

  const updateField = (event) => {
    const { name, value, checked, type } = event.target
    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  const saveSettings = async (event) => {
    event.preventDefault()

    const payload = {
      deliveryCharge: Number(form.deliveryCharge),
      minimumOrderAmount: Number(form.minimumOrderAmount),
      freeDeliveryThreshold: form.freeDeliveryThreshold === ''
        ? null
        : Number(form.freeDeliveryThreshold),
      isAcceptingOrders: form.isAcceptingOrders,
      estimatedDeliveryMinutes: Number(form.estimatedDeliveryMinutes),
      pickupPreparationMinutes: Number(form.pickupPreparationMinutes),
    }

    if ([payload.deliveryCharge, payload.minimumOrderAmount].some((value) => !Number.isFinite(value) || value < 0)) {
      setError('Enter valid prices of zero or more.')
      return
    }

    setSaving(true)
    setError('')
    setMessage('')

    try {
      const response = await api.put('/admin/settings', payload)
      setForm(mapSettingsToForm(response.data))
      setMessage('Store settings saved. New checkouts use these values immediately.')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not save store settings.')
    } finally {
      setSaving(false)
    }
  }

  const previewCharge = Number(form.deliveryCharge)
  const threshold = Number(form.freeDeliveryThreshold)

  return (
    <div className="admin-page">
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">Store configuration</p>
          <h1>Settings</h1>
          <p>Control online ordering, delivery costs, minimum spend and customer wait-time guidance.</p>
        </div>
      </div>

      {error && <div className="admin-alert error">{error}</div>}
      {message && <div className="admin-alert"><span><CheckCircle2 size={17} /> {message}</span></div>}

      <div className="settings-layout">
        <form className="admin-panel settings-form" onSubmit={saveSettings}>
          <div className="admin-panel-header">
            <div>
              <p className="admin-eyebrow">Ordering & fulfilment</p>
              <h2>Checkout controls</h2>
            </div>
            <Bike size={22} />
          </div>

          <div className="settings-form-body">
            <label className="toggle-card settings-order-toggle">
              <input name="isAcceptingOrders" type="checkbox" checked={form.isAcceptingOrders} onChange={updateField} />
              <span className="toggle-control" />
              <span>
                <strong>Accept online orders</strong>
                <small>Turn this off to pause new pickup and delivery orders.</small>
              </span>
            </label>

            <div className="settings-field-grid">
              <label>
                <span>Delivery charge</span>
                <div className="money-input"><span>Rs.</span><input name="deliveryCharge" type="number" min="0" max="100000" step="0.01" value={form.deliveryCharge} onChange={updateField} required /></div>
                <small>Applied to delivery orders.</small>
              </label>

              <label>
                <span>Minimum order</span>
                <div className="money-input"><span>Rs.</span><input name="minimumOrderAmount" type="number" min="0" max="100000" step="0.01" value={form.minimumOrderAmount} onChange={updateField} required /></div>
                <small>Use 0.00 for no minimum.</small>
              </label>

              <label>
                <span>Free delivery over</span>
                <div className="money-input"><span>Rs.</span><input name="freeDeliveryThreshold" type="number" min="0" max="100000" step="0.01" value={form.freeDeliveryThreshold} onChange={updateField} placeholder="Disabled" /></div>
                <small>Leave empty to disable this offer.</small>
              </label>

              <label>
                <span>Delivery estimate</span>
                <div className="time-input"><Clock3 size={17} /><input name="estimatedDeliveryMinutes" type="number" min="5" max="240" value={form.estimatedDeliveryMinutes} onChange={updateField} required /><span>min</span></div>
              </label>

              <label>
                <span>Pickup preparation</span>
                <div className="time-input"><Clock3 size={17} /><input name="pickupPreparationMinutes" type="number" min="5" max="240" value={form.pickupPreparationMinutes} onChange={updateField} required /><span>min</span></div>
              </label>
            </div>

            <button className="admin-btn admin-btn-primary settings-save" type="submit" disabled={loading || saving}>
              <Save size={16} />
              {saving ? 'Saving…' : 'Save settings'}
            </button>
          </div>
        </form>

        <aside className="admin-panel settings-preview">
          <ShoppingBag size={25} />
          <p className="admin-eyebrow">Checkout preview</p>
          <h2>{form.isAcceptingOrders ? 'Orders are open' : 'Orders are paused'}</h2>

          <div><span>Pickup</span><strong>{formatCurrency(0)}</strong></div>
          <div><span>Delivery</span><strong>{formatCurrency(Number.isFinite(previewCharge) ? previewCharge : 0)}</strong></div>
          <div><span>Free delivery</span><strong>{Number.isFinite(threshold) && form.freeDeliveryThreshold !== '' ? `Over ${formatCurrency(threshold)}` : 'Disabled'}</strong></div>
          <div><span>Currency</span><strong>LKR (Rs.)</strong></div>
          <small>The server validates every total, minimum spend and delivery discount so checkout values cannot be altered by customers.</small>
        </aside>
      </div>
    </div>
  )
}
