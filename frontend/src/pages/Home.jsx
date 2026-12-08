import {
  ArrowRight,
  Coffee,
  Croissant,
  CupSoda,
  Heart,
  Leaf,
  Sparkles,
  Utensils,
  Cookie,
  Cake,
  IceCream,
  Sandwich,
  Pizza,
  GlassWater,
  Check,
  Scan,
  Star,
  MoveLeft,
  MoveRight,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useEffect, useState, useRef } from 'react'

import api from '../services/api'
import ProductCard from '../components/ProductCard'
import coffeeImg from '../assets/coffee.png'
import mobileImg from '../assets/mobile.png'
import qrImg from '../assets/qr.png'

const values = [
  {
    icon: Coffee,
    title: 'Coffee made with care',
    description: 'Every cup is prepared to order, from a balanced morning espresso to a slow afternoon cold brew.',
  },
  {
    icon: Leaf,
    title: 'Thoughtfully sourced',
    description: 'We choose coffee and ingredients for freshness, character and a quality you can taste in every order.',
  },
  {
    icon: Heart,
    title: 'Genuine hospitality',
    description: 'Friendly service and thoughtful details make Morning Mug feel easy, welcoming and familiar.',
  },
  {
    icon: Sparkles,
    title: 'Fresh throughout the day',
    description: 'Coffee, chilled favourites and satisfying bites are prepared for the rhythm of your day.',
  },
]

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

export default function Home() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const sliderRef = useRef(null)

  const handlePrev = () => {
    if (!sliderRef.current) return
    const track = sliderRef.current
    const items = track.querySelectorAll('.home-carousel-item')
    if (!items.length) return

    const currentScroll = track.scrollLeft
    const maxScroll = track.scrollWidth - track.clientWidth

    // If already at or near start, wrap around to the end
    if (currentScroll <= 10) {
      track.scrollTo({ left: maxScroll, behavior: 'smooth' })
      return
    }

    // Find the previous item before current scroll position
    let targetLeft = null
    for (let i = items.length - 1; i >= 0; i--) {
      const itemLeft = items[i].offsetLeft - track.offsetLeft - 6
      if (itemLeft < currentScroll - 10) {
        targetLeft = itemLeft
        break
      }
    }

    track.scrollTo({
      left: targetLeft !== null ? Math.max(0, targetLeft) : 0,
      behavior: 'smooth',
    })
  }

  const handleNext = () => {
    if (!sliderRef.current) return
    const track = sliderRef.current
    const items = track.querySelectorAll('.home-carousel-item')
    if (!items.length) return

    const currentScroll = track.scrollLeft
    const maxScroll = track.scrollWidth - track.clientWidth

    // If already at or near the end, wrap smoothly to the start
    if (currentScroll >= maxScroll - 10) {
      track.scrollTo({ left: 0, behavior: 'smooth' })
      return
    }

    // Find the next item position past current scroll
    let targetLeft = null
    for (let i = 0; i < items.length; i++) {
      const itemLeft = items[i].offsetLeft - track.offsetLeft - 6
      if (itemLeft > currentScroll + 10) {
        targetLeft = itemLeft
        break
      }
    }

    track.scrollTo({
      left: targetLeft !== null ? Math.min(targetLeft, maxScroll) : 0,
      behavior: 'smooth',
    })
  }

  useEffect(() => {
    async function loadHomePage() {
      try {
        const [
          productsResponse,
          categoriesResponse,
        ] = await Promise.all([
          api.get('/products?featured=true'),
          api.get('/products/categories'),
        ])

        setProducts(productsResponse.data)
        setCategories(categoriesResponse.data)
      } catch (err) {
        console.error('Could not load home page:', err)
        setError('Our online menu is taking a little longer than usual. Please try again shortly.')
      } finally {
        setLoading(false)
      }
    }

    loadHomePage()
  }, [])

  return (
    <>
      <section className="hero-section">
        <div className="hero-overlay" />

        <div className="container hero-content">
          <p className="hero-eyebrow">Artisan Coffee & Warm Pastries</p>

          <h1>
            Awaken your senses to <span>pure craftsmanship.</span>
          </h1>

          <p className="hero-description">
            Small-batch roasts, single-origin brews, and fresh bakery treats delivered to your door in Colombo.
          </p>

          <div className="hero-actions">
            <Link className="button primary-button" to="/menu">
              Explore Menu
              <ArrowRight size={18} />
            </Link>

            <Link className="button secondary-button" to="/about">
              Our Story
            </Link>
          </div>
        </div>

        <span className="hero-side-text">EST. 2024 · SPECIALTY ROASTERS</span>
      </section>

      <div className="feature-strip">
        <div>
          <Coffee size={22} />
          <span>Fresh Daily Roast</span>
        </div>

        <div>
          <Leaf size={22} />
          <span>Ethically Sourced</span>
        </div>

        <div>
          <Sparkles size={22} />
          <span>Handcrafted Quality</span>
        </div>
      </div>

      <section className="home-editorial-section">
        <div className="container home-editorial-layout">
          <div className="home-editorial-copy">
            <div className="editorial-trail">
              <Link to="/about">ABOUT MORNING MUG</Link>
              <span>/</span>
              <strong>OUR ROASTING PHILOSOPHY</strong>
            </div>

            <h2 className="editorial-title">
              <span>Artisan</span>
              <strong>Coffee Craft</strong>
            </h2>

            <p>
              Every batch at Morning Mug is sourced with care from high-altitude estates,
              gently roasted to coax out nuanced notes of cocoa, jasmine, and citrus.
            </p>

            <p>
              Whether you are stopping by our neighbourhood espresso bar or enjoying a slow
              pour-over at home, our beans represent an uncompromising dedication to flavour,
              freshness, and community hospitality.
            </p>

            <Link className="editorial-link" to="/about">
              Explore Our Story
              <ArrowRight size={16} />
            </Link>
          </div>

          <div className="editorial-image-frame">
            <span aria-hidden="true" />
            <img
              src={coffeeImg}
              alt="Artisan coffee cup"
              loading="lazy"
            />
          </div>
        </div>
      </section>

      <section className="section container home-featured-section">
        <div className="section-heading-row reference-heading">
          <div className="section-heading">
            <p className="eyebrow">
              Featured Menu
            </p>

            <h2>
              Handcrafted for you
            </h2>
          </div>

          <span className="heading-rule" aria-hidden="true" />

          <Link className="heading-action" to="/menu">
            View full menu
            <ArrowRight size={18} />
          </Link>
        </div>

        {error && <div className="notice-box error">{error}</div>}

        {loading ? (
          <div className="home-carousel-wrapper">
            <div className="home-carousel-track">
              {Array.from({ length: 4 }).map((_, index) => (
                <div className="home-carousel-item" key={index}>
                  <div className="carousel-product-skeleton">
                    <span className="carousel-skeleton-img" />
                    <div className="carousel-skeleton-body">
                      <i />
                      <i />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : products.length ? (
          <div className="home-carousel-wrapper">
            <button
              type="button"
              className="home-carousel-nav prev"
              onClick={handlePrev}
              aria-label="Previous products"
            >
              <MoveLeft size={34} strokeWidth={1.75} />
            </button>

            <div className="home-carousel-track" ref={sliderRef}>
              {products.map((product) => (
                <div className="home-carousel-item" key={product.id}>
                  <ProductCard
                    product={product}
                    variant="carousel"
                  />
                </div>
              ))}
            </div>

            <button
              type="button"
              className="home-carousel-nav next"
              onClick={handleNext}
              aria-label="Next products"
            >
              <MoveRight size={34} strokeWidth={1.75} />
            </button>
          </div>
        ) : (
          <div className="inline-state"><Coffee size={28} /><p>Featured favourites will appear here soon.</p></div>
        )}
      </section>

      <section className="category-section">
        <div className="container">
          <div className="section-heading-row reference-heading category-reference-heading">
            <div className="section-heading">
              <p className="eyebrow">
                Explore the collection
              </p>

              <h2>Something for every moment</h2>
            </div>

            <span className="heading-rule" aria-hidden="true" />

            <Link className="heading-action" to="/menu">
              Browse full menu
              <ArrowRight size={18} />
            </Link>
          </div>

          <div className="category-grid">
            {categories.map((category) => {
              const CategoryIcon = getCategoryIcon(category.slug, category.name)

              return (
                <Link
                  key={category.id}
                  className="category-card"
                  to={`/menu?category=${category.slug}`}
                >
                  <img
                    src={category.imageUrl}
                    alt=""
                    loading="lazy"
                  />
                  <span className="category-card-shade" aria-hidden="true" />

                  <div className="category-card-content">
                    <CategoryIcon size={26} strokeWidth={1.4} aria-hidden="true" />
                    <h3>{category.name}</h3>
                    <p>{category.description}</p>
                    <strong>
                      View collection
                      <ArrowRight size={13} />
                    </strong>
                  </div>
                </Link>
              )
            })}
            {!loading && !categories.length && <p className="category-empty">Our collections are being prepared.</p>}
          </div>
        </div>
      </section>

      {/* What matters to us - Values Section */}
      <section className="home-values-section">
        <div className="container">
          <div className="home-values-header">
            <p className="home-values-eyebrow">What matters to us</p>
            <h2 className="home-values-title">Simple things, done properly</h2>
          </div>

          <div className="home-values-grid">
            {values.map(({ icon: Icon, title, description }) => (
              <div className="home-value-item" key={title}>
                <div className="home-value-icon">
                  <Icon size={24} strokeWidth={1.8} />
                </div>
                <div className="home-value-content">
                  <strong className="home-value-title">{title}</strong>
                  <span className="home-value-separator"> - </span>
                  <span className="home-value-desc">{description}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Mobile App Showcase Section (Before Footer) */}
      <section className="home-app-showcase-section">
        <div className="container app-showcase-grid">
          {/* Left Column: Title, Subtitle, Feature Pills, QR and App Stores */}
          <div className="app-showcase-content">
            <h2 className="app-showcase-title">
              Smart Coffee Living
              <span>Right In Your Pocket</span>
            </h2>

            <p className="app-showcase-description">
              Enjoy effortless artisan coffee and fresh bakery favourites. Order ahead for express pickup,
              customize your roasts and milk blends, collect loyalty points, and track your orders
              anytime, anywhere.
            </p>

            <div className="app-showcase-pills">
              <div className="app-showcase-pill">
                <div className="app-pill-check">
                  <Check size={10} strokeWidth={2.8} />
                </div>
                <span>Instant Mobile Ordering</span>
              </div>
              <div className="app-showcase-pill">
                <div className="app-pill-check">
                  <Check size={10} strokeWidth={2.8} />
                </div>
                <span>Live Brewing & Tracking</span>
              </div>
              <div className="app-showcase-pill">
                <div className="app-pill-check">
                  <Check size={10} strokeWidth={2.8} />
                </div>
                <span>Exclusive Roastery Rewards</span>
              </div>
              <div className="app-showcase-pill">
                <div className="app-pill-check">
                  <Check size={10} strokeWidth={2.8} />
                </div>
                <span>Contactless QR Express Pickup</span>
              </div>
            </div>

            <div className="app-showcase-qr-row">
              <div className="app-qr-box-wrap">
                <div className="app-qr-box">
                  <img
                    src={qrImg}
                    alt="Scan QR Code to download Morning Mug app"
                    className="app-qr-img"
                  />
                </div>
                <div className="app-qr-badge">
                  <Scan size={12} strokeWidth={2.5} />
                  <span>SCAN QR</span>
                </div>
              </div>

              <div className="app-qr-info">
                <h4 className="app-qr-heading">Scan QR Code to Download</h4>
                <p className="app-qr-subtext">
                  Point your phone camera at this QR code to download and install the Morning Mug mobile app on iOS or Android.
                </p>

                <div className="app-store-buttons">
                  <a
                    href="#"
                    onClick={(e) => e.preventDefault()}
                    className="app-store-btn"
                    aria-label="Download on the App Store"
                  >
                    <svg className="store-icon" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.4c.66-.8 1.1-1.92.98-3.04-.95.04-2.1.63-2.77 1.42-.59.68-1.11 1.77-.97 2.86 1.05.08 2.13-.54 2.76-1.24z"/>
                    </svg>
                    <div className="store-btn-text">
                      <small>DOWNLOAD ON THE</small>
                      <strong>App Store</strong>
                    </div>
                  </a>

                  <a
                    href="#"
                    onClick={(e) => e.preventDefault()}
                    className="app-store-btn"
                    aria-label="Get it on Google Play"
                  >
                    <svg className="store-icon" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M3.61 1.81L13.8 12 3.61 22.19c-.37-.35-.61-.84-.61-1.39V3.2c0-.55.24-1.04.61-1.39z"/>
                      <path fill="#FBBC04" d="M17.2 8.61L13.8 12l3.4 3.39 3.84-2.18c.84-.48.84-1.9 0-2.38L17.2 8.61z"/>
                      <path fill="#34A853" d="M13.8 12L3.61 22.19c.47.45 1.13.63 1.76.28l11.83-6.7L13.8 12z"/>
                      <path fill="#EA4335" d="M17.2 8.61L5.37 1.91c-.63-.36-1.29-.18-1.76.27L13.8 12l3.4-3.39z"/>
                    </svg>
                    <div className="store-btn-text">
                      <small>GET IT ON</small>
                      <strong>Google Play</strong>
                    </div>
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Smartphone Mockup with Floating Cards */}
          <div className="app-showcase-visual">
            {/* Top-Left Floating Rating Card */}
            <div className="app-float-card float-card-rating">
              <div className="float-stars">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} size={11} fill="#f59e0b" color="#f59e0b" />
                ))}
              </div>
              <div className="float-card-content">
                <strong>4.9 / 5.0 Rating</strong>
                <span>Coffee Lover Satisfaction</span>
              </div>
            </div>

            {/* Main Phone Image */}
            <div className="app-phone-wrapper">
              <img
                src={mobileImg}
                alt="Morning Mug Mobile App"
                className="app-phone-img"
              />
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
