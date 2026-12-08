import {
  ArrowDownWideNarrow,
  ArrowUpWideNarrow,
  Coffee,
  Croissant,
  CupSoda,
  Grid2X2,
  Leaf,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Utensils,
  Cookie,
  Cake,
  IceCream,
  Sandwich,
  Pizza,
  GlassWater,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import api from '../services/api'
import ProductCard from '../components/ProductCard'
import CustomDropdown from '../components/CustomDropdown'

const getCategoryIcon = (slug = '', name = '') => {
  const key = `${slug} ${name}`.toLowerCase()
  if (key.includes('cold') || key.includes('iced') || key.includes('frappe') || key.includes('brew')) return CupSoda
  if (key.includes('tea') || key.includes('refresher') || key.includes('matcha') || key.includes('chai')) return Leaf
  if (key.includes('croissant') || key.includes('bakery') || key.includes('bites') || key.includes('bread') || key.includes('pastry')) return Croissant
  if (key.includes('cookie')) return Cookie
  if (key.includes('cake') || key.includes('dessert') || key.includes('sweet') || key.includes('cupcake')) return Cake
  if (key.includes('ice cream') || key.includes('gelato')) return IceCream
  if (key.includes('sandwich') || key.includes('toast') || key.includes('wrap')) return Sandwich
  if (key.includes('pizza')) return Pizza
  if (key.includes('drink') || key.includes('juice') || key.includes('beverage') || key.includes('smoothie')) return GlassWater
  if (key.includes('hot') || key.includes('espresso') || key.includes('cappuccino') || key.includes('latte') || key.includes('coffee')) return Coffee
  return Utensils
}

export default function Menu() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [category, setCategory] = useState(searchParams.get('category') || '')
  const [searchInput, setSearchInput] = useState('')
  const [activeSearch, setActiveSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [sort, setSort] = useState('featured')

  const selectedCategory = categories.find((item) => item.slug === category)
  const hasFilters = Boolean(category || activeSearch)

  const sortedProducts = [...products].sort((first, second) => {
    if (sort === 'price-low') return Number(first.price) - Number(second.price)
    if (sort === 'price-high') return Number(second.price) - Number(first.price)
    if (sort === 'name') return first.name.localeCompare(second.name)
    return Number(second.isFeatured) - Number(first.isFeatured)
  })

  useEffect(() => {
    api.get('/products/categories')
      .then((response) => setCategories(response.data))
      .catch(() => setError('Could not load categories.'))
  }, [])

  useEffect(() => {
    let active = true

    api.get('/products', {
      params: {
        category: category || undefined,
        search: activeSearch || undefined,
      },
    })
      .then((response) => active && setProducts(response.data))
      .catch(() => active && setError('Could not load the menu.'))
      .finally(() => active && setLoading(false))

    return () => { active = false }
  }, [category, activeSearch])

  const selectCategory = (categorySlug) => {
    if (categorySlug !== category) {
      setLoading(true)
      setError('')
    }
    setCategory(categorySlug)
    setSearchParams(categorySlug ? { category: categorySlug } : {})
  }

  const handleSearch = (event) => {
    event.preventDefault()
    const nextSearch = searchInput.trim()
    if (nextSearch !== activeSearch) {
      setLoading(true)
      setError('')
    }
    setActiveSearch(nextSearch)
  }

  const clearSearch = () => {
    if (activeSearch) {
      setLoading(true)
      setError('')
    }
    setSearchInput('')
    setActiveSearch('')
  }

  const clearFilters = () => {
    if (hasFilters) {
      setLoading(true)
      setError('')
    }
    setCategory('')
    setSearchInput('')
    setActiveSearch('')
    setSearchParams({})
  }

  return (
    <>
      <section className="page-hero menu-page-hero">
        <div className="page-hero-overlay" />
        <div className="container page-hero-content">
          <p className="eyebrow light">Crafted throughout the day</p>
          <h1>Our menu</h1>
          <p>Coffee, cold drinks, pastries and satisfying food made fresh for you.</p>
        </div>
      </section>

      <section className="menu-catalog-section">
        <div className="container">
          <div className="menu-catalog-heading">
            <div>
              <p className="eyebrow">Browse the counter</p>
              <h2>Choose your favourite</h2>
            </div>
            <button className={`menu-all-filter ${category === '' ? 'active' : ''}`} type="button" onClick={() => selectCategory('')} aria-pressed={category === ''}>
              <Grid2X2 size={17} /> All menu
            </button>
          </div>

          <div className="menu-category-showcase">
            {categories.map((item) => {
              const CategoryIcon = getCategoryIcon(item.slug, item.name)
              return (
                <button
                  key={item.id}
                  className={`menu-category-card ${category === item.slug ? 'active' : ''}`}
                  type="button"
                  onClick={() => selectCategory(item.slug)}
                  aria-pressed={category === item.slug}
                >
                  <img src={item.imageUrl} alt="" />
                  <span className="menu-category-shade" aria-hidden="true" />
                  <span className="menu-category-content">
                    <CategoryIcon size={27} strokeWidth={1.4} />
                    <strong>{item.name}</strong>
                    <small>Explore collection</small>
                  </span>
                </button>
              )
            })}
          </div>

          <div className="menu-controls">
            <form className="search-form" onSubmit={handleSearch}>
              <button className="search-icon-button" type="submit" aria-label="Search the menu">
                <Search size={20} />
              </button>
              <input type="search" placeholder="Search coffee, drinks or food" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} aria-label="Search the menu" />
              {searchInput && <button className="search-clear" type="button" onClick={clearSearch} aria-label="Clear search"><X size={16} /></button>}
            </form>

            <div className="menu-sort-wrap" style={{ minWidth: '220px' }}>
              <CustomDropdown
                value={sort}
                onChange={(e, val) => setSort(val)}
                ariaLabel="Sort menu items"
                icon={SlidersHorizontal}
                options={[
                  { value: 'featured', label: 'Featured first', icon: Sparkles },
                  { value: 'name', label: 'Name A–Z', icon: SlidersHorizontal },
                  { value: 'price-low', label: 'Price: low to high', icon: ArrowDownWideNarrow },
                  { value: 'price-high', label: 'Price: high to low', icon: ArrowUpWideNarrow },
                ]}
              />
            </div>
          </div>

          <div className="menu-results-bar">
            <div>
              <p><strong>{products.length}</strong> {products.length === 1 ? 'item' : 'items'} available</p>
              {(selectedCategory || activeSearch) && (
                <small>
                  {selectedCategory?.name || 'All categories'}
                  {activeSearch && ` · Search: “${activeSearch}”`}
                </small>
              )}
            </div>
            {hasFilters && <button type="button" onClick={clearFilters}><RotateCcw size={14} /> Clear filters</button>}
          </div>

          {selectedCategory?.description && <p className="menu-active-description">{selectedCategory.description}</p>}
          {error && <p className="message error-message">{error}</p>}

          {loading ? (
            <div className="product-grid product-skeleton-grid">
              {[1, 2, 3, 4, 5, 6].map((item) => (
                <div className="product-skeleton" key={item}>
                  <span />
                  <div><i /><i /><i /></div>
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="empty-products">
              <Coffee size={42} strokeWidth={1.3} />
              <h2>No products found</h2>
              <p>Try another category or a different search.</p>
              <button className="button primary-button" type="button" onClick={clearFilters}>View full menu</button>
            </div>
          ) : (
            <div className="product-grid menu-product-grid">
              {sortedProducts.map((product) => <ProductCard key={product.id} product={product} />)}
            </div>
          )}
        </div>
      </section>
    </>
  )
}
