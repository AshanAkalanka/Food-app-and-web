import { CheckCircle2, Coffee, Croissant, CupSoda, Edit3, FolderOpen, Leaf, Plus, Search, SlidersHorizontal, Trash2, X, XCircle } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import ImageUpload from '../../components/admin/ImageUpload'
import CustomDropdown from '../../components/CustomDropdown'
import api from '../../services/api'

const emptyForm = {
  name: '', slug: '', description: '', price: '', imageUrl: '',
  isFeatured: false, isAvailable: true, categoryId: '',
}

const slugify = (value) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
const formatCurrency = (amount) => `Rs. ${new Intl.NumberFormat('en-LK', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
}).format(Number(amount) || 0)}`
const getError = (error, fallback) => error.response?.data?.message || fallback

const getCategoryIcon = (slug = '') => {
  if (slug.includes('cold')) return CupSoda
  if (slug.includes('tea') || slug.includes('leaf')) return Leaf
  if (slug.includes('bakery') || slug.includes('croissant') || slug.includes('bite')) return Croissant
  return Coffee
}

export default function AdminProducts() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [formData, setFormData] = useState(emptyForm)
  const [query, setQuery] = useState('')
  const [availability, setAvailability] = useState('all')
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const loadData = async () => {
    try {
      const [productsResponse, categoriesResponse] = await Promise.all([
        api.get('/admin/products'), api.get('/admin/categories'),
      ])
      setProducts(productsResponse.data)
      setCategories(categoriesResponse.data)
      setError('')
    } catch (requestError) {
      setError(getError(requestError, 'Could not load products.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    Promise.all([api.get('/admin/products'), api.get('/admin/categories')])
      .then(([productsResponse, categoriesResponse]) => {
        if (!active) return
        setProducts(productsResponse.data)
        setCategories(categoriesResponse.data)
      })
      .catch((requestError) => active && setError(getError(requestError, 'Could not load products.')))
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [])

  const filteredProducts = useMemo(() => {
    const term = query.toLowerCase().trim()
    return products.filter((product) => {
      const matchesText = !term || `${product.name} ${product.categoryName} ${product.slug}`.toLowerCase().includes(term)
      const matchesStatus = availability === 'all' || (availability === 'available' ? product.isAvailable : !product.isAvailable)
      return matchesText && matchesStatus
    })
  }, [products, query, availability])

  const openModal = (product = null) => {
    setEditingProduct(product)
    setFormError('')
    setFormData(product ? {
      name: product.name,
      slug: product.slug,
      description: product.description,
      price: product.price,
      imageUrl: product.imageUrl,
      isFeatured: product.isFeatured,
      isAvailable: product.isAvailable,
      categoryId: product.categoryId,
    } : { ...emptyForm, categoryId: categories[0]?.id || '' })
    setModalOpen(true)
  }

  const updateName = (name) => {
    setFormData((current) => ({
      ...current,
      name,
      slug: slugify(name),
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!formData.imageUrl) {
      setFormError('Upload a product image before saving.')
      return
    }

    setSaving(true)
    setFormError('')
    try {
      const payload = {
        ...formData,
        slug: formData.slug || slugify(formData.name),
        price: Number(formData.price),
        categoryId: Number(formData.categoryId),
      }
      if (editingProduct) await api.put(`/admin/products/${editingProduct.id}`, payload)
      else await api.post('/admin/products', payload)
      setModalOpen(false)
      await loadData()
    } catch (requestError) {
      setFormError(getError(requestError, 'Could not save this product.'))
    } finally {
      setSaving(false)
    }
  }

  const disableProduct = async (product) => {
    if (!window.confirm(`Disable “${product.name}”? It will disappear from the customer menu.`)) return
    try {
      await api.delete(`/admin/products/${product.id}`)
      await loadData()
    } catch (requestError) {
      setError(getError(requestError, 'Could not disable this product.'))
    }
  }

  if (loading) return <div className="admin-loading"><span className="loader" />Loading products…</div>

  return (
    <div className="admin-page">
      <div className="admin-page-heading">
        <div><p className="admin-eyebrow">Menu library</p><h1>Products</h1><p>Create, price and feature everything your customers can order.</p></div>
        <button className="admin-btn admin-btn-primary" type="button" onClick={() => openModal()} disabled={!categories.length}><Plus size={17} /> Add product</button>
      </div>

      {error && <div className="admin-alert error">{error}<button type="button" onClick={loadData}>Try again</button></div>}
      {!categories.length && <div className="admin-alert">Create a category before adding your first product.</div>}

      <div className="admin-toolbar">
        <label className="admin-search"><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products…" aria-label="Search products" /></label>
        <div style={{ minWidth: '190px' }}>
          <CustomDropdown
            value={availability}
            onChange={(e, val) => setAvailability(val)}
            ariaLabel="Filter product availability"
            options={[
              { value: 'all', label: 'All products', icon: SlidersHorizontal },
              { value: 'available', label: 'Available only', icon: CheckCircle2 },
              { value: 'disabled', label: 'Disabled only', icon: XCircle },
            ]}
          />
        </div>
        <span>{filteredProducts.length} {filteredProducts.length === 1 ? 'product' : 'products'}</span>
      </div>

      <div className="admin-table-wrap">
        <table className="admin-table responsive-table">
          <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Status</th><th>Featured</th><th><span className="visually-hidden">Actions</span></th></tr></thead>
          <tbody>
            {filteredProducts.map((product) => (
              <tr key={product.id}>
                <td data-label="Product"><div className="admin-product-cell">{product.imageUrl ? <img src={product.imageUrl} alt="" /> : <span className="admin-image-placeholder"><Coffee size={18} /></span>}<div><strong>{product.name}</strong><small>/{product.slug}</small></div></div></td>
                <td data-label="Category">{product.categoryName}</td>
                <td data-label="Price"><strong>{formatCurrency(product.price)}</strong></td>
                <td data-label="Status"><span className={`soft-badge ${product.isAvailable ? 'success' : 'neutral'}`}>{product.isAvailable ? 'Available' : 'Disabled'}</span></td>
                <td data-label="Featured">{product.isFeatured ? <span className="soft-badge accent">Featured</span> : <span className="muted-dash">—</span>}</td>
                <td data-label="Actions"><div className="admin-row-actions"><button type="button" className="admin-icon-btn" onClick={() => openModal(product)} aria-label={`Edit ${product.name}`}><Edit3 size={16} /></button>{product.isAvailable && <button type="button" className="admin-icon-btn danger" onClick={() => disableProduct(product)} aria-label={`Disable ${product.name}`}><Trash2 size={16} /></button>}</div></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!filteredProducts.length && <div className="admin-inline-empty"><Coffee size={28} /><strong>No matching products</strong><span>Try changing your search or filter.</span></div>}
      </div>

      {modalOpen && createPortal(
        <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setModalOpen(false)}>
          <section className="admin-modal admin-modal-wide" role="dialog" aria-modal="true" aria-labelledby="product-form-title">
            <div className="admin-modal-header">
              <div>
                <h2 id="product-form-title">{editingProduct ? 'Edit Product' : 'Add New Product'}</h2>
                <p className="admin-modal-subtitle">
                  {editingProduct
                    ? 'Update product details, pricing, availability and presentation for customer ordering.'
                    : 'Add a handcrafted coffee or bakery item to your menu catalog.'}
                </p>
              </div>
              <button type="button" className="admin-modal-close" onClick={() => setModalOpen(false)} aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="admin-form-grid">
              {formError && <p className="admin-alert error">{formError}</p>}
              <ImageUpload value={formData.imageUrl} onChange={(imageUrl) => setFormData((current) => ({ ...current, imageUrl }))} label="Product image" />
              <div className="admin-form-group">
                <label htmlFor="product-name">Product Name *</label>
                <input
                  id="product-name"
                  required
                  maxLength="120"
                  value={formData.name}
                  onChange={(event) => updateName(event.target.value)}
                  placeholder="e.g. Iced vanilla latte"
                />
              </div>
              <div className="admin-form-row">
                <div className="admin-form-group"><label htmlFor="product-price">Price (LKR)</label><input id="product-price" type="number" min="0.01" max="100000" step="0.01" required value={formData.price} onChange={(event) => setFormData({ ...formData, price: event.target.value })} placeholder="1200.00" /></div>
                <div className="admin-form-group">
                  <label htmlFor="product-category">Category</label>
                  <CustomDropdown
                    id="product-category"
                    value={formData.categoryId}
                    onChange={(e, val) => setFormData({ ...formData, categoryId: val })}
                    placeholder="Choose a category"
                    icon={Coffee}
                    options={categories.map((category) => ({
                      value: category.id,
                      label: category.name,
                      icon: getCategoryIcon(category.slug),
                    }))}
                    required
                  />
                </div>
              </div>
              <div className="admin-form-group"><div className="label-row"><label htmlFor="product-description">Description</label><span>{formData.description.length}/1000</span></div><textarea id="product-description" required maxLength="1000" rows="4" value={formData.description} onChange={(event) => setFormData({ ...formData, description: event.target.value })} placeholder="Describe the flavour, ingredients or ideal moment…" /></div>
              <div className="admin-toggle-grid">
                <label className="toggle-card"><input type="checkbox" checked={formData.isAvailable} onChange={(event) => setFormData({ ...formData, isAvailable: event.target.checked })} /><span className="toggle-control" /><span><strong>Available to order</strong><small>Show this item on the customer menu.</small></span></label>
                <label className="toggle-card"><input type="checkbox" checked={formData.isFeatured} onChange={(event) => setFormData({ ...formData, isFeatured: event.target.checked })} /><span className="toggle-control" /><span><strong>Feature on home</strong><small>Highlight this item as a customer favourite.</small></span></label>
              </div>
              <div className="admin-modal-actions">
                <button type="button" className="admin-btn admin-btn-ghost" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>
                  <CheckCircle2 size={17} />
                  {saving ? 'Saving…' : editingProduct ? 'Save Changes' : 'Add Product'}
                </button>
              </div>
            </form>
          </section>
        </div>,
        document.body
      )}
    </div>
  )
}
