import { CheckCircle2, Edit3, FolderOpen, Plus, Search, Trash2, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import ImageUpload from '../../components/admin/ImageUpload'
import api from '../../services/api'

const emptyForm = { name: '', slug: '', description: '', imageUrl: '' }
const slugify = (value) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
const getError = (error, fallback) => error.response?.data?.message || (typeof error.response?.data === 'string' ? error.response.data : fallback)

export default function AdminCategories() {
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState(null)
  const [formData, setFormData] = useState(emptyForm)
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const loadData = async () => {
    try {
      const response = await api.get('/admin/categories')
      setCategories(response.data)
      setError('')
    } catch (requestError) {
      setError(getError(requestError, 'Could not load categories.'))
    } finally { setLoading(false) }
  }

  useEffect(() => {
    let active = true
    api.get('/admin/categories')
      .then((response) => active && setCategories(response.data))
      .catch((requestError) => active && setError(getError(requestError, 'Could not load categories.')))
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [])

  const filteredCategories = useMemo(() => {
    const term = query.toLowerCase().trim()
    return categories.filter((category) => !term || `${category.name} ${category.slug}`.toLowerCase().includes(term))
  }, [categories, query])

  const openModal = (category = null) => {
    setEditingCategory(category)
    setFormError('')
    setFormData(category ? { name: category.name, slug: category.slug, description: category.description, imageUrl: category.imageUrl } : emptyForm)
    setModalOpen(true)
  }

  const updateName = (name) => setFormData((current) => ({ ...current, name, slug: slugify(name) }))

  const saveCategory = async (event) => {
    event.preventDefault()
    if (!formData.imageUrl) { setFormError('Upload a category cover image before saving.'); return }
    setSaving(true)
    setFormError('')
    try {
      const payload = { ...formData, slug: formData.slug || slugify(formData.name) }
      if (editingCategory) await api.put(`/admin/categories/${editingCategory.id}`, payload)
      else await api.post('/admin/categories', payload)
      setModalOpen(false)
      await loadData()
    } catch (requestError) {
      setFormError(getError(requestError, 'Could not save this category.'))
    } finally { setSaving(false) }
  }

  const deleteCategory = async (category) => {
    if (!window.confirm(`Delete “${category.name}”? This cannot be undone.`)) return
    try { await api.delete(`/admin/categories/${category.id}`); await loadData() }
    catch (requestError) { setError(getError(requestError, 'This category could not be deleted.')) }
  }

  if (loading) return <div className="admin-loading"><span className="loader" />Loading categories…</div>

  return (
    <div className="admin-page">
      <div className="admin-page-heading"><div><p className="admin-eyebrow">Menu structure</p><h1>Categories</h1><p>Organize your menu into clear, inviting collections.</p></div><button className="admin-btn admin-btn-primary" type="button" onClick={() => openModal()}><Plus size={17} /> Add category</button></div>
      {error && <div className="admin-alert error">{error}<button type="button" onClick={loadData}>Try again</button></div>}
      <div className="admin-toolbar"><label className="admin-search"><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search categories…" aria-label="Search categories" /></label><span>{filteredCategories.length} {filteredCategories.length === 1 ? 'category' : 'categories'}</span></div>
      <div className="category-admin-grid">
        {filteredCategories.map((category) => (
          <article className="category-admin-card" key={category.id}>
            <div className="category-admin-image">
              {category.imageUrl ? (
                <img
                  src={category.imageUrl}
                  alt={category.name}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none'
                  }}
                />
              ) : (
                <FolderOpen size={32} />
              )}
              <span>{category.productCount} {category.productCount === 1 ? 'product' : 'products'}</span>
            </div>
            <div className="category-admin-content"><div><strong>{category.name}</strong><small>/{category.slug}</small></div><p>{category.description}</p><div className="category-admin-actions"><button type="button" className="admin-btn admin-btn-ghost" onClick={() => openModal(category)}><Edit3 size={15} /> Edit</button><button type="button" className="admin-icon-btn danger" onClick={() => deleteCategory(category)} disabled={category.productCount > 0} aria-label={`Delete ${category.name}`} title={category.productCount ? 'Move or remove products before deleting' : 'Delete category'}><Trash2 size={16} /></button></div></div>
          </article>
        ))}
      </div>
      {!filteredCategories.length && <div className="admin-inline-empty"><FolderOpen size={29} /><strong>No matching categories</strong><span>Create one or change your search.</span></div>}

      {modalOpen && createPortal(
        <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setModalOpen(false)}>
          <section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="category-form-title">
            <div className="admin-modal-header">
              <div>
                <h2 id="category-form-title">{editingCategory ? 'Edit Category' : 'Add New Category'}</h2>
                <p className="admin-modal-subtitle">
                  {editingCategory
                    ? 'Update collection name, slug and display description.'
                    : 'Organise your menu with a distinct coffee or food collection.'}
                </p>
              </div>
              <button type="button" className="admin-modal-close" onClick={() => setModalOpen(false)} aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={saveCategory} className="admin-form-grid">
              {formError && <p className="admin-alert error">{formError}</p>}
              <ImageUpload value={formData.imageUrl} onChange={(imageUrl) => setFormData((current) => ({ ...current, imageUrl }))} label="Category cover" />
              <div className="admin-form-group">
                <label htmlFor="category-name">Category Name *</label>
                <input
                  id="category-name"
                  required
                  maxLength="80"
                  value={formData.name}
                  onChange={(event) => updateName(event.target.value)}
                  placeholder="e.g. Cold coffee"
                />
              </div>
              <div className="admin-form-group"><div className="label-row"><label htmlFor="category-description">Description</label><span>{formData.description.length}/500</span></div><textarea id="category-description" required maxLength="500" rows="4" value={formData.description} onChange={(event) => setFormData({ ...formData, description: event.target.value })} placeholder="A short invitation customers will see on the home page…" /></div>
              <div className="admin-modal-actions">
                <button type="button" className="admin-btn admin-btn-ghost" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>
                  <CheckCircle2 size={17} />
                  {saving ? 'Saving…' : editingCategory ? 'Save Changes' : 'Add Category'}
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

