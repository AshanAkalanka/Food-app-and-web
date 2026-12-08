import { Check, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'

import { useCart } from '../context/CartContext'
import { useCurrency } from '../context/CurrencyContext'

export default function ProductCard({ product, variant = 'default' }) {
  const { addItem } = useCart()
  const { formatCurrency } = useCurrency()
  const [added, setAdded] = useState(false)

  useEffect(() => {
    if (!added) return undefined
    const timeout = window.setTimeout(() => setAdded(false), 1400)
    return () => window.clearTimeout(timeout)
  }, [added])

  const handleAdd = () => {
    addItem(product)
    setAdded(true)
  }

  if (variant === 'carousel') {
    return (
      <article className="carousel-product-card">
        <div className="carousel-product-image-wrapper">
          <img
            src={product.imageUrl}
            alt={product.name}
            className="carousel-product-image"
            loading="lazy"
          />
        </div>

        <div className="carousel-product-body">
          <h4 className="carousel-product-title">{product.name}</h4>

          <span className="carousel-product-price">
            {formatCurrency(product.price)}
          </span>

          <div className="carousel-product-actions">
            <button
              type="button"
              className={`carousel-add-btn ${added ? 'added' : ''}`}
              onClick={handleAdd}
              aria-label={`Add ${product.name} to cart`}
            >
              {added ? 'ADDED' : 'ADD TO CART'}
            </button>
          </div>
        </div>
      </article>
    )
  }

  return (
    <article className="product-card">
      <div className="product-image-wrapper">
        <img
          src={product.imageUrl}
          alt={product.name}
          className="product-image"
          loading="lazy"
        />

        {product.isFeatured && (
          <span className="product-badge">
            Featured
          </span>
        )}
      </div>

      <div className="product-card-body">
        <div className="product-meta-row">
          <p className="eyebrow">{product.categoryName}</p>
          <span>Available</span>
        </div>

        <div className="product-title-row">
          <h3>{product.name}</h3>
        </div>

        <p className="product-description">
          {product.description}
        </p>

        <div className="product-card-footer">
          <strong>
            {formatCurrency(product.price)}
          </strong>

          <button
            type="button"
            className={`add-button ${added ? 'added' : ''}`}
            onClick={handleAdd}
            aria-label={`Add ${product.name} to cart`}
          >
            {added ? <Check size={16} /> : <Plus size={16} />}
            {added ? 'Added' : 'Add to order'}
          </button>
        </div>
      </div>
    </article>
  )
}
