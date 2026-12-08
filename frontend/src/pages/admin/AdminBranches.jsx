import {
  CheckCircle2,
  Clock,
  Compass,
  Edit3,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Store,
  Trash2,
  Truck,
  X,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Link as LinkIcon,
  UploadCloud,
  ShieldCheck,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import ImageUpload from '../../components/admin/ImageUpload'
import api from '../../services/api'

const TABS = [
  { id: 'location', label: 'Location & Identity', icon: MapPin },
  { id: 'delivery', label: 'Delivery & Operations', icon: Truck },
  { id: 'imagery', label: 'Cover Imagery', icon: ImageIcon },
]

const COVER_PRESETS = [
  {
    name: 'Colombo Flagship',
    url: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=1170&auto=format&fit=crop',
    tag: 'Modern Roastery',
  },
  {
    name: 'Galle Fort Heritage',
    url: 'https://images.unsplash.com/photo-1613274554329-70f997f5789f?q=80&w=687&auto=format&fit=crop',
    tag: 'Colonial Warmth',
  },
  {
    name: 'Kandy Hill Country',
    url: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=1200&q=85',
    tag: 'Veranda & Greenery',
  },
  {
    name: 'Artisan Espresso Bar',
    url: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1200&q=85',
    tag: 'Barista Counter',
  },
]

const TYPE_SUGGESTIONS = [
  'Flagship Café & Roastery',
  'Artisan Bakery & Café',
  'Express Espresso Bar',
  'Beachfront Roastery',
]

const CUISINE_SUGGESTIONS = [
  'Specialty Coffee & Pastries',
  'Artisan Brews & Brunch',
  'Single-Origin Roastery',
  'Espresso & Bakery Bites',
]

const QUICK_CITIES = [
  { name: 'Colombo 03', full: 'Morning Mug - Colombo 03', address: '42 Galle Road, Colombo 03, Sri Lanka' },
  { name: 'Galle Fort', full: 'Morning Mug - Galle Fort', address: '18 Church Street, Galle Fort, Sri Lanka' },
  { name: 'Kandy Lake', full: 'Morning Mug - Kandy Lake', address: '55 Dalada Veediya, Kandy, Sri Lanka' },
  { name: 'Negombo Beach', full: 'Morning Mug - Negombo', address: '72 Porutota Road, Negombo, Sri Lanka' },
]

const emptyForm = {
  name: '',
  type: 'Coffee & Bakery Branch',
  cuisine: 'Specialty Coffee & Pastries',
  description: '',
  address: '',
  deliveryTime: 25,
  deliveryFee: 250,
  minimumOrder: 0,
  rating: 4.8,
  sortOrder: 1,
  bannerImage: '',
  image: '',
  isActive: true,
}

const getError = (error, fallback) =>
  error.response?.data?.message ||
  (typeof error.response?.data === 'string' ? error.response.data : fallback)

export default function AdminBranches() {
  const [branches, setBranches] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingBranch, setEditingBranch] = useState(null)
  const [formData, setFormData] = useState(emptyForm)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all') // 'all' | 'active' | 'inactive'
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState('location')
  const [imageInputMode, setImageInputMode] = useState('url') // 'url' | 'upload'

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && modalOpen) {
        setModalOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [modalOpen])

  const loadBranches = async () => {
    try {
      const response = await api.get('/branches?includeInactive=true')
      const data = Array.isArray(response.data)
        ? response.data
        : Array.isArray(response.data?.value)
          ? response.data.value
          : []
      setBranches(data)
      setError('')
    } catch (requestError) {
      setError(getError(requestError, 'Could not load café branches.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadBranches()
  }, [])

  const filteredBranches = useMemo(() => {
    const term = query.toLowerCase().trim()
    return branches.filter((branch) => {
      const matchesSearch =
        !term ||
        `${branch.name} ${branch.address} ${branch.type} ${branch.cuisine}`
          .toLowerCase()
          .includes(term)
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && branch.isActive) ||
        (statusFilter === 'inactive' && !branch.isActive)
      return matchesSearch && matchesStatus
    })
  }, [branches, query, statusFilter])

  const stats = useMemo(() => {
    const total = branches.length
    const active = branches.filter((b) => b.isActive).length
    return { total, active }
  }, [branches])

  const openModal = (branch = null) => {
    setEditingBranch(branch)
    setFormError('')
    setActiveTab('location')
    if (branch) {
      setFormData({
        name: branch.name || '',
        type: branch.type || 'Coffee & Bakery Branch',
        cuisine: branch.cuisine || 'Specialty Coffee & Pastries',
        description: branch.description || '',
        address: branch.address || '',
        deliveryTime: branch.deliveryTime || 25,
        deliveryFee: branch.deliveryFee !== undefined ? Number(branch.deliveryFee) : 250,
        minimumOrder: branch.minimumOrder !== undefined ? Number(branch.minimumOrder) : 0,
        rating: branch.rating || 4.8,
        sortOrder: branch.sortOrder || 1,
        bannerImage: branch.bannerImage || '',
        image: branch.image || '',
        isActive: branch.isActive !== false,
      })
      setImageInputMode(branch.bannerImage?.startsWith('http') ? 'url' : 'upload')
    } else {
      setFormData({
        ...emptyForm,
        sortOrder: branches.length + 1,
      })
      setImageInputMode('url')
    }
    setModalOpen(true)
  }

  const saveBranch = async (event) => {
    event.preventDefault()
    if (!formData.name.trim()) {
      setActiveTab('location')
      setFormError('Branch name is required.')
      return
    }
    if (!formData.address.trim()) {
      setActiveTab('location')
      setFormError('Branch address is required.')
      return
    }

    setSaving(true)
    setFormError('')

    const payload = {
      name: formData.name.trim(),
      type: formData.type.trim() || 'Coffee & Bakery Branch',
      cuisine: formData.cuisine.trim() || 'Specialty Coffee & Pastries',
      description: formData.description.trim(),
      address: formData.address.trim(),
      deliveryTime: Math.max(5, parseInt(formData.deliveryTime, 10) || 25),
      deliveryFee: Math.max(0, parseFloat(formData.deliveryFee) || 0),
      minimumOrder: Math.max(0, parseFloat(formData.minimumOrder) || 0),
      rating: Math.min(5, Math.max(1, parseFloat(formData.rating) || 4.8)),
      sortOrder: parseInt(formData.sortOrder, 10) || 1,
      bannerImage: formData.bannerImage.trim(),
      image: formData.image.trim(),
      isActive: Boolean(formData.isActive),
    }

    try {
      if (editingBranch) {
        const id = editingBranch._id || editingBranch.id
        await api.put(`/branches/${id}`, payload)
      } else {
        await api.post('/branches', payload)
      }
      setModalOpen(false)
      await loadBranches()
    } catch (requestError) {
      setFormError(getError(requestError, 'Could not save this branch.'))
    } finally {
      setSaving(false)
    }
  }

  const toggleBranchStatus = async (branch) => {
    const id = branch._id || branch.id
    try {
      await api.put(`/branches/${id}`, {
        isActive: !branch.isActive,
      })
      await loadBranches()
    } catch (requestError) {
      setError(getError(requestError, 'Could not toggle branch status.'))
    }
  }

  const deleteBranch = async (branch) => {
    if (
      !window.confirm(
        `Are you sure you want to delete “${branch.name}”? This will remove the branch from the system.`,
      )
    )
      return
    const id = branch._id || branch.id
    try {
      await api.delete(`/branches/${id}`)
      await loadBranches()
    } catch (requestError) {
      setError(getError(requestError, 'This branch could not be deleted.'))
    }
  }

  if (loading) {
    return (
      <div className="admin-loading">
        <span className="loader" /> Loading café branches…
      </div>
    )
  }

  return (
    <div className="admin-page">
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">Café Network</p>
          <h1>Branches & Locations</h1>
          <p>
            Manage Morning Mug coffee houses across Sri Lanka, update delivery
            radii and operating details.
          </p>
        </div>
        <button
          className="admin-btn admin-btn-primary"
          type="button"
          onClick={() => openModal()}
        >
          <Plus size={17} /> Add Branch
        </button>
      </div>

      {error && (
        <div className="admin-alert error">
          {error}
          <button type="button" onClick={loadBranches}>
            Try again
          </button>
        </div>
      )}

      {/* Overview Stat Cards */}
      <div className="branch-stats-grid">
        <div className="branch-stat-card">
          <div className="branch-stat-icon emerald">
            <Store size={22} />
          </div>
          <div>
            <strong>{stats.total}</strong>
            <span>Total Branches</span>
          </div>
        </div>
        <div className="branch-stat-card">
          <div className="branch-stat-icon blue">
            <CheckCircle2 size={22} />
          </div>
          <div>
            <strong>{stats.active}</strong>
            <span>Active Locations</span>
          </div>
        </div>
        <div className="branch-stat-card">
          <div className="branch-stat-icon amber">
            <Store size={22} />
          </div>
          <div>
            <strong>Sri Lanka</strong>
            <span>Active Network</span>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="admin-toolbar">
        <label className="admin-search">
          <Search size={18} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search branches by name, city, or address…"
            aria-label="Search branches"
          />
        </label>

        <div className="admin-filter-pills">
          <button
            type="button"
            className={`admin-filter-pill ${statusFilter === 'all' ? 'active' : ''}`}
            onClick={() => setStatusFilter('all')}
          >
            All ({branches.length})
          </button>
          <button
            type="button"
            className={`admin-filter-pill ${statusFilter === 'active' ? 'active' : ''}`}
            onClick={() => setStatusFilter('active')}
          >
            Active ({stats.active})
          </button>
          <button
            type="button"
            className={`admin-filter-pill ${statusFilter === 'inactive' ? 'active' : ''}`}
            onClick={() => setStatusFilter('inactive')}
          >
            Inactive ({branches.length - stats.active})
          </button>
        </div>

        <span>
          {filteredBranches.length}{' '}
          {filteredBranches.length === 1 ? 'branch' : 'branches'}
        </span>
      </div>

      {/* Branch Cards Grid */}
      <div className="branch-admin-grid">
        {filteredBranches.map((branch) => {
          const id = branch._id || branch.id
          return (
            <article className="branch-admin-card" key={id}>
              <div className="branch-card-header">
                {branch.bannerImage ? (
                  <img
                    src={branch.bannerImage}
                    alt={branch.name}
                    className="branch-banner-img"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none'
                    }}
                  />
                ) : (
                  <div className="branch-banner-fallback">
                    <Store size={36} color="var(--green-light)" />
                  </div>
                )}
                <span
                  className={`branch-status-badge ${branch.isActive ? 'active' : 'inactive'}`}
                >
                  {branch.isActive ? 'Active' : 'Hidden'}
                </span>
              </div>

              <div className="branch-card-body">
                <div className="branch-identity">
                  <div>
                    <h3 className="branch-card-title">{branch.name}</h3>
                    <span className="branch-type-pill">{branch.type}</span>
                  </div>
                </div>

                <p className="branch-card-address">
                  <MapPin size={15} />
                  <span>{branch.address}</span>
                </p>

                <p className="branch-card-desc">
                  {branch.description ||
                    'Artisan coffee, fresh pastries, and comforting cups handcrafted to order.'}
                </p>

                <div className="branch-meta-row">
                  <div className="branch-meta-item">
                    <Clock size={14} />
                    <span>{branch.deliveryTime || 25} min delivery</span>
                  </div>
                  <div className="branch-meta-item">
                    <Truck size={14} />
                    <span>
                      Delivery Rs.{' '}
                      {Number(branch.deliveryFee || 250).toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="branch-card-footer">
                  <button
                    type="button"
                    className="admin-btn admin-btn-ghost"
                    onClick={() => toggleBranchStatus(branch)}
                    title={
                      branch.isActive
                        ? 'Deactivate branch'
                        : 'Activate branch'
                    }
                  >
                    {branch.isActive ? (
                      <>
                        <EyeOff size={15} /> Hide
                      </>
                    ) : (
                      <>
                        <Eye size={15} /> Activate
                      </>
                    )}
                  </button>

                  <div className="branch-card-actions">
                    <button
                      type="button"
                      className="admin-btn admin-btn-ghost"
                      onClick={() => openModal(branch)}
                    >
                      <Edit3 size={15} /> Edit
                    </button>
                    <button
                      type="button"
                      className="admin-icon-btn danger"
                      onClick={() => deleteBranch(branch)}
                      aria-label={`Delete ${branch.name}`}
                      title="Delete branch"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          )
        })}
        {!filteredBranches.length && (
          <div className="branch-empty-box">
            <Store size={44} color="var(--green-light)" />
            <h3>No branches found</h3>
            <p>
              {query
                ? `No branch matches “${query}”. Try another keyword.`
                : 'Get started by adding your first café location.'}
            </p>
            <button
              className="admin-btn admin-btn-primary"
              type="button"
              onClick={() => openModal()}
            >
              <Plus size={16} /> Add Branch
            </button>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && createPortal(
        <div
          className="admin-modal-backdrop"
          role="presentation"
          onMouseDown={(e) => e.target === e.currentTarget && setModalOpen(false)}
        >
          <section className="admin-modal admin-modal-branch" role="dialog" aria-modal="true">
            {/* Modal Header */}
            <div className="admin-modal-header branch-modal-header">
              <div className="branch-modal-header-left">
                <div className="branch-modal-avatar">
                  <Store size={22} />
                </div>
                <div>
                  <div className="branch-modal-title-row">
                    <h2>{editingBranch ? 'Edit Branch' : 'Add New Branch'}</h2>
                    {editingBranch && (
                      <span className="branch-id-pill">ID #{editingBranch.id || editingBranch._id}</span>
                    )}
                    <span className={`branch-badge-mini ${formData.isActive ? 'active' : 'inactive'}`}>
                      {formData.isActive ? 'Active' : 'Hidden'}
                    </span>
                  </div>
                  <p className="admin-modal-subtitle">
                    Set up café location details, delivery settings, and cover imagery.
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="admin-modal-close"
                onClick={() => setModalOpen(false)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="branch-modal-tabs">
              {TABS.map((tab) => {
                const Icon = tab.icon
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    className={`branch-modal-tab ${isActive ? 'active' : ''}`}
                    onClick={() => setActiveTab(tab.id)}
                  >
                    <Icon size={16} />
                    <span>{tab.label}</span>
                  </button>
                )
              })}
            </div>

            {formError && (
              <div className="admin-alert error" style={{ margin: '14px 28px 0' }}>
                {formError}
              </div>
            )}

            <form onSubmit={saveBranch} className="branch-modal-form-content">
              {/* TAB 1: LOCATION & IDENTITY */}
              {activeTab === 'location' && (
                <div className="branch-tab-pane">
                  <div className="admin-form-group">
                    <div className="branch-field-header">
                      <label>Branch Name *</label>
                      <div className="branch-quick-chips">
                        {QUICK_CITIES.map((c) => (
                          <button
                            key={c.name}
                            type="button"
                            className="branch-quick-chip"
                            onClick={() => {
                              setFormData((prev) => ({
                                ...prev,
                                name: c.full,
                                address: prev.address || c.address,
                              }))
                            }}
                          >
                            + {c.name}
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Morning Mug - Colombo 03"
                      required
                    />
                  </div>

                  <div className="admin-form-row">
                    <div className="admin-form-group">
                      <label>Branch Type</label>
                      <input
                        value={formData.type}
                        onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                        placeholder="e.g. Flagship Café & Roastery"
                      />
                      <div className="branch-quick-chips">
                        {TYPE_SUGGESTIONS.map((t) => (
                          <button
                            key={t}
                            type="button"
                            className={`branch-quick-chip ${formData.type === t ? 'selected' : ''}`}
                            onClick={() => setFormData({ ...formData, type: t })}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="admin-form-group">
                      <label>Specialty / Cuisine</label>
                      <input
                        value={formData.cuisine}
                        onChange={(e) => setFormData({ ...formData, cuisine: e.target.value })}
                        placeholder="e.g. Specialty Coffee & Pastries"
                      />
                      <div className="branch-quick-chips">
                        {CUISINE_SUGGESTIONS.map((c) => (
                          <button
                            key={c}
                            type="button"
                            className={`branch-quick-chip ${formData.cuisine === c ? 'selected' : ''}`}
                            onClick={() => setFormData({ ...formData, cuisine: c })}
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="admin-form-group">
                    <label>
                      <MapPin size={15} style={{ display: 'inline', marginRight: 4, verticalAlign: -2, color: 'var(--green)' }} />
                      Full Physical Address *
                    </label>
                    <input
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      placeholder="e.g. 42 Galle Road, Colombo 03, Sri Lanka"
                      required
                    />
                  </div>

                  <div className="admin-form-group">
                    <div className="branch-field-header">
                      <label>Café Atmosphere & Description</label>
                      <small style={{ color: '#94a3b8', fontSize: '0.72rem' }}>
                        {formData.description?.length || 0} characters
                      </small>
                    </div>
                    <textarea
                      rows="3"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Atmosphere, roastery specialties, seating capacity, or neighbourhood vibe..."
                    />
                  </div>
                </div>
              )}

              {/* TAB 2: DELIVERY & OPERATIONS */}
              {activeTab === 'delivery' && (
                <div className="branch-tab-pane">
                  <div className="admin-form-row">
                    <div className="admin-form-group">
                      <label>
                        <Clock size={14} style={{ display: 'inline', marginRight: 4, verticalAlign: -2, color: 'var(--green)' }} />
                        Avg Delivery Time (mins)
                      </label>
                      <input
                        type="number"
                        min="5"
                        max="180"
                        value={formData.deliveryTime}
                        onChange={(e) => setFormData({ ...formData, deliveryTime: e.target.value })}
                      />
                      <div className="branch-quick-chips">
                        {[15, 20, 25, 30, 45].map((time) => (
                          <button
                            key={time}
                            type="button"
                            className={`branch-quick-chip ${Number(formData.deliveryTime) === time ? 'selected' : ''}`}
                            onClick={() => setFormData({ ...formData, deliveryTime: time })}
                          >
                            {time}m
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="admin-form-group">
                      <label>
                        <Truck size={14} style={{ display: 'inline', marginRight: 4, verticalAlign: -2, color: 'var(--green)' }} />
                        Delivery Fee (Rs.)
                      </label>
                      <input
                        type="number"
                        step="1"
                        min="0"
                        value={formData.deliveryFee}
                        onChange={(e) => setFormData({ ...formData, deliveryFee: e.target.value })}
                      />
                      <div className="branch-quick-chips">
                        {[0, 150, 250, 350].map((fee) => (
                          <button
                            key={fee}
                            type="button"
                            className={`branch-quick-chip ${Number(formData.deliveryFee) === fee ? 'selected' : ''}`}
                            onClick={() => setFormData({ ...formData, deliveryFee: fee })}
                          >
                            {fee === 0 ? 'Free' : `Rs. ${fee}`}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="admin-form-group">
                      <label>
                        <ShieldCheck size={14} style={{ display: 'inline', marginRight: 4, verticalAlign: -2, color: 'var(--green)' }} />
                        Minimum Order (Rs.)
                      </label>
                      <input
                        type="number"
                        step="1"
                        min="0"
                        value={formData.minimumOrder}
                        onChange={(e) => setFormData({ ...formData, minimumOrder: e.target.value })}
                      />
                      <div className="branch-quick-chips">
                        {[0, 500, 1000, 1500].map((min) => (
                          <button
                            key={min}
                            type="button"
                            className={`branch-quick-chip ${Number(formData.minimumOrder) === min ? 'selected' : ''}`}
                            onClick={() => setFormData({ ...formData, minimumOrder: min })}
                          >
                            {min === 0 ? 'No Min' : `Rs. ${min}`}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="admin-form-group">
                    <label>Sort Order / Display Rank</label>
                    <input
                      type="number"
                      min="1"
                      value={formData.sortOrder}
                      onChange={(e) => setFormData({ ...formData, sortOrder: e.target.value })}
                    />
                    <small style={{ color: '#64748b', fontSize: '0.73rem', marginTop: 4, display: 'block' }}>
                      Branches with lower numbers appear first in customer listings.
                    </small>
                  </div>

                  <div className="admin-toggle-grid" style={{ marginTop: 6 }}>
                    <label className="toggle-card">
                      <input
                        type="checkbox"
                        checked={formData.isActive}
                        onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                      />
                      <span className="toggle-control" />
                      <span>
                        <strong>{formData.isActive ? 'Active Location (Open for Orders)' : 'Hidden Location (Temporarily Inactive)'}</strong>
                        <small>
                          {formData.isActive
                            ? 'Branch is live, accepting orders, and visible to all customers across website and mobile app.'
                            : 'Branch is hidden from customer browsing and checkout until activated.'}
                        </small>
                      </span>
                    </label>
                  </div>
                </div>
              )}

              {/* TAB 3: COVER IMAGERY */}
              {activeTab === 'imagery' && (
                <div className="branch-tab-pane">
                  <div className="admin-form-group">
                    <div className="branch-field-header">
                      <label>Storefront Cover Photo Source</label>
                      <div className="branch-image-mode-toggle">
                        <button
                          type="button"
                          className={`branch-image-mode-btn ${imageInputMode === 'url' ? 'active' : ''}`}
                          onClick={() => setImageInputMode('url')}
                        >
                          <LinkIcon size={13} /> Direct Image URL
                        </button>
                        <button
                          type="button"
                          className={`branch-image-mode-btn ${imageInputMode === 'upload' ? 'active' : ''}`}
                          onClick={() => setImageInputMode('upload')}
                        >
                          <UploadCloud size={13} /> Upload File
                        </button>
                      </div>
                    </div>

                    {imageInputMode === 'url' ? (
                      <div>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <input
                            value={formData.bannerImage}
                            onChange={(e) => setFormData({ ...formData, bannerImage: e.target.value })}
                            placeholder="Paste high-res café photo URL (e.g. Unsplash, CDN...)"
                          />
                          {formData.bannerImage && (
                            <button
                              type="button"
                              className="admin-btn admin-btn-light"
                              onClick={() => setFormData({ ...formData, bannerImage: '' })}
                              title="Clear Image URL"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                        <small style={{ color: '#64748b', fontSize: '0.73rem', marginTop: 4, display: 'block' }}>
                          Supports any HTTPS image link (Unsplash, Cloudinary, AWS S3, etc.)
                        </small>
                      </div>
                    ) : (
                      <ImageUpload
                        label="Storefront Cover Image"
                        value={formData.bannerImage}
                        onChange={(url) => setFormData({ ...formData, bannerImage: url })}
                      />
                    )}

                    {/* Presets */}
                    <div className="branch-presets-section">
                      <span className="branch-presets-label">
                        <Sparkles size={14} color="var(--green)" /> Or choose from curated Morning Mug café covers:
                      </span>
                      <div className="branch-presets-grid">
                        {COVER_PRESETS.map((preset) => (
                          <button
                            key={preset.name}
                            type="button"
                            className={`branch-preset-card ${formData.bannerImage === preset.url ? 'active' : ''}`}
                            onClick={() => setFormData({ ...formData, bannerImage: preset.url })}
                          >
                            <img src={preset.url} alt={preset.name} />
                            <div className="branch-preset-card-overlay">
                              <span className="branch-preset-card-title">{preset.name}</span>
                              <span className="branch-preset-card-tag">{preset.tag}</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="admin-form-group" style={{ marginTop: 8 }}>
                    <label>Branch Thumbnail / Logo (Optional)</label>
                    <input
                      value={formData.image}
                      onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                      placeholder="Optional square logo or thumbnail URL (defaults to Morning Mug logo)"
                    />
                  </div>
                </div>
              )}

              {/* LIVE CUSTOMER CARD PREVIEW DOCK */}
              <div className="branch-preview-dock">
                <div className="branch-preview-dock-header">
                  <span className="branch-preview-dock-title">
                    <Eye size={14} /> Live Customer Card Preview
                  </span>
                  <span className="branch-preview-dock-hint">
                    Real-time preview of how this branch looks on web & mobile
                  </span>
                </div>
                <div className="branch-preview-dock-card">
                  <div className="branch-preview-banner">
                    {formData.bannerImage ? (
                      <img
                        src={formData.bannerImage}
                        alt="Preview"
                        onError={(e) => { e.currentTarget.style.display = 'none' }}
                      />
                    ) : (
                      <div className="branch-preview-banner-placeholder">
                        <Store size={32} />
                        <span>No cover image selected</span>
                      </div>
                    )}
                    <span className={`branch-preview-status ${formData.isActive ? 'active' : 'inactive'}`}>
                      {formData.isActive ? 'Active · Open' : 'Hidden · Closed'}
                    </span>
                  </div>
                  <div className="branch-preview-content">
                    <div className="branch-preview-top">
                      <div>
                        <h4 className="branch-preview-name">{formData.name || 'Morning Mug Café'}</h4>
                        <span className="branch-preview-type">{formData.type || 'Flagship Café & Roastery'}</span>
                      </div>
                    </div>
                    <p className="branch-preview-address">
                      <MapPin size={13} /> {formData.address || 'Location address will appear here...'}
                    </p>
                    <div className="branch-preview-meta">
                      <span><Clock size={12} /> {formData.deliveryTime || 25} mins</span>
                      <span>·</span>
                      <span><Truck size={12} /> Rs. {Number(formData.deliveryFee || 0).toLocaleString()} delivery</span>
                      {Number(formData.minimumOrder) > 0 && (
                        <>
                          <span>·</span>
                          <span>Min Rs. {Number(formData.minimumOrder).toLocaleString()}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* MODAL ACTIONS FOOTER */}
              <div className="branch-modal-actions">
                <div className="branch-modal-actions-left">
                  {activeTab === 'delivery' && (
                    <button
                      type="button"
                      className="admin-btn admin-btn-light"
                      onClick={() => setActiveTab('location')}
                    >
                      ← Location Details
                    </button>
                  )}
                  {activeTab === 'imagery' && (
                    <button
                      type="button"
                      className="admin-btn admin-btn-light"
                      onClick={() => setActiveTab('delivery')}
                    >
                      ← Delivery Settings
                    </button>
                  )}
                  {activeTab === 'location' && (
                    <button
                      type="button"
                      className="admin-btn admin-btn-light"
                      onClick={() => setActiveTab('delivery')}
                    >
                      Next: Delivery Settings →
                    </button>
                  )}
                  {activeTab === 'delivery' && (
                    <button
                      type="button"
                      className="admin-btn admin-btn-light"
                      onClick={() => setActiveTab('imagery')}
                    >
                      Next: Cover Imagery →
                    </button>
                  )}
                </div>

                <div className="branch-modal-actions-right">
                  <button
                    type="button"
                    className="admin-btn admin-btn-ghost"
                    onClick={() => setModalOpen(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="admin-btn admin-btn-primary"
                    disabled={saving}
                  >
                    <CheckCircle2 size={17} />
                    {saving
                      ? 'Saving…'
                      : editingBranch
                        ? 'Save Changes'
                        : 'Create Branch'}
                  </button>
                </div>
              </div>
            </form>
          </section>
        </div>,
        document.body
      )}
    </div>
  )
}
