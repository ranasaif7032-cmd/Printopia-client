import { useState, useEffect, useMemo } from 'react'
import { api } from '@/config/api'
import { Alert, Button, Col, Row, Spin, Tag, Typography } from 'antd'
import {
  ShoppingOutlined,
  LeftOutlined,
  RightOutlined,
  FireOutlined,
  ArrowRightOutlined,
  ReloadOutlined,
} from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import HomeSidebar from './HomeSidebar'
import { matchesCategoryFilter } from '@/utils/categoryHelper'
import SquareProductCard from '@/components/Misc/SquareProductCard'
import HorizontalCarousel from '@/components/Misc/HorizontalCarousel'

const { Title, Paragraph } = Typography

const FALLBACK_HERO_IMAGES = [
  'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1513201099705-a9746e1e201f?auto=format&fit=crop&w=1600&q=80',
]

const Home = () => {
  const [heroSlides, setHeroSlides] = useState([])
  const [bestSellers, setBestSellers] = useState([])
  const [allProducts, setAllProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [productsError, setProductsError] = useState('')
  const [selectedCategory, setSelectedCategory] = useState(null)
  const [activeSlideIndex, setActiveSlideIndex] = useState(0)
  const [reloadTick, setReloadTick] = useState(0)
  const navigate = useNavigate()

  useEffect(() => {
    let cancelled = false

    const loadHomepageData = async () => {
      try {
        const [
          slidesRes,
          bestSellersRes,
          productsRes,
          categoriesRes,
        ] = await Promise.allSettled([
          api.get('/hero-slides'),
          api.get('/products?bestSellers=true'),
          api.get('/products'),
          api.get('/categories'),
        ])

        if (cancelled) return

        setHeroSlides(
          slidesRes.status === 'fulfilled' && Array.isArray(slidesRes.value)
            ? slidesRes.value
            : []
        )

        setBestSellers(
          bestSellersRes.status === 'fulfilled' && Array.isArray(bestSellersRes.value)
            ? bestSellersRes.value
            : []
        )

        if (productsRes.status === 'fulfilled' && Array.isArray(productsRes.value)) {
          const sortedProducts = [...productsRes.value].sort((a, b) => {
            if (Boolean(b.featured) !== Boolean(a.featured)) {
              return b.featured ? 1 : -1
            }
            return (a.featuredOrder || 0) - (b.featuredOrder || 0)
          })
          setAllProducts(sortedProducts)
          setProductsError('')
        } else {
          setAllProducts([])
          setProductsError(
            productsRes.status === 'rejected'
              ? productsRes.reason?.message || 'Unable to load products from the server.'
              : 'Unable to load products right now.'
          )
        }

        if (categoriesRes.status === 'fulfilled' && Array.isArray(categoriesRes.value)) {
          setCategories(
            categoriesRes.value
              .filter((c) => !c.isDeleted && !c.parentCategory)
              .sort((a, b) => a.name.localeCompare(b.name))
          )
        } else {
          setCategories([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadHomepageData()

    const handleCategoryFilterEvent = (e) => {
      if (e.detail) {
        setSelectedCategory(e.detail)
      }
    }
    window.addEventListener('printopia_filter_category', handleCategoryFilterEvent)
    return () => {
      cancelled = true
      window.removeEventListener('printopia_filter_category', handleCategoryFilterEvent)
    }
  }, [reloadTick])

  const effectiveSlides = useMemo(() => {
    if (heroSlides.length > 0) return heroSlides

    const productImages = allProducts
      .map((p) => p.imageURL || p.images?.[0])
      .filter(Boolean)

    const slideImg1 = productImages[0] || FALLBACK_HERO_IMAGES[0]
    const slideImg2 = productImages[1] || FALLBACK_HERO_IMAGES[1]
    const slideImg3 = productImages[2] || FALLBACK_HERO_IMAGES[2]

    return [
      {
        _id: 'default-1',
        heading: 'Personalized Packaging, Favors & Event Essentials',
        highlightText: 'Packaging',
        description:
          'Explore our signature Hajj & Umrah tabarruk sets, luxury wedding bid boxes, die-cut logo stickers, and bespoke corporate branding.',
        imageUrl: slideImg1,
        buttonText: 'Shop Now',
        buttonLink: '/shop',
        secondaryButtonText: 'Explore Collection',
        secondaryButtonLink: `/shop?category=${encodeURIComponent('HAJJ & UMRAH COLLECTION')}`,
      },
      {
        _id: 'default-2',
        heading: 'Luxury Wedding Bid Boxes & Custom Event Favors',
        highlightText: 'Wedding Bid Boxes',
        description:
          'Premium rigid gift boxes, custom embossed invites, and personalized ribbon packaging designed to make every celebration unforgettable.',
        imageUrl: slideImg2,
        buttonText: 'Shop Now',
        buttonLink: '/shop',
        secondaryButtonText: 'Explore Collection',
        secondaryButtonLink: '/shop',
      },
      {
        _id: 'default-3',
        heading: 'Die-Cut Brand Stickers & Corporate Packaging',
        highlightText: 'Brand Stickers',
        description:
          'Elevate your brand unboxing with waterproof vinyl stickers, custom mailer boxes, and tailored thank-you cards.',
        imageUrl: slideImg3,
        buttonText: 'Shop Now',
        buttonLink: '/shop',
        secondaryButtonText: 'Explore Collection',
        secondaryButtonLink: '/about',
      },
    ]
  }, [heroSlides, allProducts])

  const safeSlideIndex =
    effectiveSlides.length > 0 ? activeSlideIndex % effectiveSlides.length : 0

  useEffect(() => {
    if (effectiveSlides.length <= 1) return undefined
    const timer = setInterval(() => {
      setActiveSlideIndex((prev) => (prev + 1) % effectiveSlides.length)
    }, 5000)
    return () => clearInterval(timer)
  }, [effectiveSlides.length])

  const currentSlide = effectiveSlides[safeSlideIndex] || effectiveSlides[0]

  const renderHeroHeading = (heading, highlight) => {
    const cleanHeading = heading || 'Personalized Packaging, Favors & Event Essentials'
    const cleanHighlight = (highlight || '').trim()
    if (cleanHighlight) {
      const idx = cleanHeading.toLowerCase().indexOf(cleanHighlight.toLowerCase())
      if (idx !== -1) {
        const before = cleanHeading.slice(0, idx)
        const match = cleanHeading.slice(idx, idx + cleanHighlight.length)
        const after = cleanHeading.slice(idx + cleanHighlight.length)
        return (
          <>
            {before}
            <span className="hero-slider-highlight">{match}</span>
            {after}
          </>
        )
      }
      return (
        <>
          {cleanHeading} <span className="hero-slider-highlight">{cleanHighlight}</span>
        </>
      )
    }
    return cleanHeading
  }

  const handleHeroNavigate = (link) => {
    if (!link) {
      navigate('/shop')
      return
    }
    if (/^https?:\/\//i.test(link)) {
      window.open(link, '_blank', 'noopener,noreferrer')
      return
    }
    navigate(link)
  }

  const displayBestSellers = useMemo(() => {
    if (bestSellers.length > 0) return bestSellers.slice(0, 12)
    return allProducts.slice(0, 12)
  }, [bestSellers, allProducts])

  const filteredProducts = useMemo(() => {
    if (!selectedCategory) return allProducts
    return allProducts.filter((p) => matchesCategoryFilter(p, selectedCategory))
  }, [allProducts, selectedCategory])

  const displayOurProducts = filteredProducts.slice(0, 8)

  const handleCategoryClick = (categoryName) => {
    setSelectedCategory((prev) => (prev === categoryName ? null : categoryName))
    const section = document.getElementById('home-our-products')
    if (section) {
      section.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <>
      {/* 1. Category Navigation Mega Bar */}
      <HomeSidebar onCategorySelect={(cat) => setSelectedCategory(cat)} />

      {/* 2. Animated 5s Auto-Fading Hero Background Slider */}
      {currentSlide && (
        <section className="hero-slider-section" aria-label="Printopia Hero Showcase">
          {effectiveSlides.map((slide, idx) => (
            <div
              key={slide._id || idx}
              className={`hero-slide-layer ${idx === safeSlideIndex ? 'is-active' : ''}`}
            >
              <img
                src={slide.imageUrl || FALLBACK_HERO_IMAGES[idx % FALLBACK_HERO_IMAGES.length]}
                alt={slide.heading || 'Printopia Featured Banner'}
                className="hero-slide-bg"
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_HERO_IMAGES[0]
                }}
              />
            </div>
          ))}

          <div className="hero-slide-overlay" />

          <div className="container hero-slider-inner">
            <div className="hero-slider-content">
              <div className="hero-slider-pill">
                <span>✦</span> Printopia Custom Printing &amp; Packaging Studio
              </div>
              <h1 className="hero-slider-heading">
                {renderHeroHeading(currentSlide.heading, currentSlide.highlightText)}
              </h1>
              {currentSlide.description && (
                <p className="hero-slider-desc">{currentSlide.description}</p>
              )}
              <div className="hero-slider-actions">
                <button
                  type="button"
                  className="hero-slider-cta-primary"
                  onClick={() => handleHeroNavigate(currentSlide.buttonLink || '/shop')}
                >
                  <ShoppingOutlined />
                  <span>{currentSlide.buttonText || 'Shop Now'}</span>
                </button>
                <button
                  type="button"
                  className="hero-slider-cta-secondary"
                  onClick={() => handleHeroNavigate(currentSlide.secondaryButtonLink || '/shop')}
                >
                  <span>{currentSlide.secondaryButtonText || 'Explore Collection'}</span>
                  <ArrowRightOutlined />
                </button>
              </div>
            </div>
          </div>

          {effectiveSlides.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous Slide"
                className="hero-slider-nav-btn prev"
                onClick={() =>
                  setActiveSlideIndex(
                    (safeSlideIndex - 1 + effectiveSlides.length) % effectiveSlides.length
                  )
                }
              >
                <LeftOutlined />
              </button>
              <button
                type="button"
                aria-label="Next Slide"
                className="hero-slider-nav-btn next"
                onClick={() =>
                  setActiveSlideIndex((safeSlideIndex + 1) % effectiveSlides.length)
                }
              >
                <RightOutlined />
              </button>
              <div className="hero-slider-dots">
                {effectiveSlides.map((slide, idx) => (
                  <button
                    key={slide._id || `dot-${idx}`}
                    type="button"
                    aria-label={`Show hero slide ${idx + 1}`}
                    className={`hero-slider-dot ${idx === safeSlideIndex ? 'is-active' : ''}`}
                    onClick={() => setActiveSlideIndex(idx)}
                  />
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {/* 3. Best-Selling Products – Compact Single-Row Horizontal Carousel (Up to 12 items) */}
      {displayBestSellers.length > 0 && (
        <section className="py-4 home-section-alt">
          <div className="container">
            <div className="home-section-header mb-3">
              <div>
                <span className="section-eyebrow-pill mb-1">
                  <FireOutlined /> Best Sellers
                </span>
                <Title level={3} style={{ margin: 0 }}>
                  Best-Selling <span style={{ color: '#0866F5' }}>Products</span>
                </Title>
              </div>
              <Button
                type="link"
                onClick={() => navigate('/shop')}
                icon={<ArrowRightOutlined />}
                iconPosition="end"
                style={{ fontWeight: 700, paddingRight: 0 }}
              >
                View All
              </Button>
            </div>

            <HorizontalCarousel
              scrollStep={450}
              ariaLabel="Best-Selling Products Carousel"
              trackClassName="hcarousel-track--bestsellers"
            >
              {displayBestSellers.map((product) => (
                <div key={`best-${product._id}`} className="best-seller-slide-item">
                  <SquareProductCard
                    product={product}
                    customImage={product.bestSellerImage || null}
                    variant="compact"
                    minimal
                  />
                </div>
              ))}
            </HorizontalCarousel>
          </div>
        </section>
      )}

      {/* 4. Categories – Instaprint-Style Single-Row Circular Horizontal Layout */}
      {categories.length > 0 && (
        <section className="container py-4">
          <div className="home-section-header mb-3">
            <div>
              <span className="section-eyebrow-pill mb-1">Collections</span>
              <Title level={3} style={{ margin: 0 }}>
                Shop by <span style={{ color: '#0866F5' }}>Categories</span>
              </Title>
            </div>
            <Button
              type="link"
              onClick={() => navigate('/shop')}
              icon={<ArrowRightOutlined />}
              iconPosition="end"
              style={{ fontWeight: 700, paddingRight: 0 }}
            >
              All Collections
            </Button>
          </div>

          <HorizontalCarousel
            scrollStep={320}
            ariaLabel="Shop by Categories"
            trackClassName="hcarousel-track--categories"
          >
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.name
              return (
                <div
                  key={cat._id}
                  role="button"
                  tabIndex={0}
                  className={`instaprint-cat-item ${isSelected ? 'is-active' : ''}`}
                  onClick={() => handleCategoryClick(cat.name)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      handleCategoryClick(cat.name)
                    }
                  }}
                >
                  <div className="instaprint-cat-circle">
                    {cat.image ? (
                      <img src={cat.image} alt={cat.name} draggable={false} />
                    ) : (
                      <span className="instaprint-cat-emoji">{cat.icon || '📦'}</span>
                    )}
                  </div>
                  <div className="instaprint-cat-label" title={cat.name}>
                    {cat.name}
                  </div>
                </div>
              )
            })}
          </HorizontalCarousel>
        </section>
      )}

      {/* 5. Our Products Section (Square 1:1 Clean Product Cards) */}
      <section id="home-our-products" className="py-5 home-section-alt">
        <div className="container">
          <div className="text-center mb-4">
            <div className="d-flex align-items-center justify-content-center gap-3 flex-wrap mb-3">
              <Title level={2} style={{ margin: 0 }}>
                {selectedCategory ? (
                  <>
                    Category: <span style={{ color: '#0866F5' }}>{selectedCategory}</span>
                  </>
                ) : (
                  <>
                    Our <span style={{ color: '#0866F5' }}>Products</span>
                  </>
                )}
              </Title>
              {selectedCategory && (
                <Tag
                  closable
                  onClose={(e) => {
                    e.preventDefault()
                    setSelectedCategory(null)
                  }}
                  style={{
                    fontSize: 13,
                    padding: '4px 12px',
                    background: 'rgba(8, 102, 245, 0.15)',
                    color: '#0866F5',
                    borderColor: '#0866F5',
                    borderRadius: 20,
                    fontWeight: 600,
                  }}
                >
                  Clear Filter
                </Tag>
              )}
            </div>

            {categories.length > 0 && (
              <div className="filter-pills-bar justify-content-center">
                <button
                  type="button"
                  className={`filter-pill-btn ${!selectedCategory ? 'is-active' : ''}`}
                  onClick={() => setSelectedCategory(null)}
                >
                  All Products ({allProducts.length})
                </button>
                {categories.map((cat) => (
                  <button
                    key={`pill-${cat._id}`}
                    type="button"
                    className={`filter-pill-btn ${selectedCategory === cat.name ? 'is-active' : ''}`}
                    onClick={() =>
                      setSelectedCategory(selectedCategory === cat.name ? null : cat.name)
                    }
                  >
                    <span>{cat.icon || '📦'}</span>
                    <span>{cat.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {productsError && (
            <Alert
              type="error"
              showIcon
              message="Could not load products"
              description={productsError}
              action={
                <Button
                  size="small"
                  icon={<ReloadOutlined />}
                  onClick={() => {
                    setLoading(true)
                    setReloadTick((t) => t + 1)
                  }}
                >
                  Retry
                </Button>
              }
              style={{ marginBottom: 24 }}
            />
          )}

          {loading ? (
            <div className="text-center py-5">
              <Spin size="large" />
            </div>
          ) : displayOurProducts.length === 0 ? (
            <Paragraph className="text-center" style={{ color: 'var(--text-secondary)' }}>
              {selectedCategory
                ? `No products found in "${selectedCategory}".`
                : 'No active products available right now.'}
            </Paragraph>
          ) : (
            <Row gutter={[20, 20]}>
              {displayOurProducts.map((product) => (
                <Col xs={24} sm={12} md={6} key={product._id}>
                  <SquareProductCard product={product} minimal />
                </Col>
              ))}
            </Row>
          )}

          {displayOurProducts.length > 0 && (
            <div className="text-center mt-4">
              <Button
                size="large"
                type="default"
                onClick={() =>
                  navigate(
                    selectedCategory
                      ? `/shop?category=${encodeURIComponent(selectedCategory)}`
                      : '/shop'
                  )
                }
                icon={<ArrowRightOutlined />}
                iconPosition="end"
                style={{ fontWeight: 600 }}
              >
                {selectedCategory ? `Explore all ${selectedCategory}` : 'Explore Full Catalog'}
              </Button>
            </div>
          )}
        </div>
      </section>
    </>
  )
}

export default Home
