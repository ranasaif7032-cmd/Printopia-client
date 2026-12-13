import { useState, useEffect, useCallback } from 'react'
import { api } from '@/config/api'
import { useCart } from '@/context/Cart'
import { useAuth } from '@/context/Auth'
import {
  Avatar, Button, Card, Col, Divider, Empty, Input, InputNumber,
  Popconfirm, Rate, Row, Select, Space, Spin, Tag, Typography
} from 'antd'
import {
  ShoppingCartOutlined,
  ArrowLeftOutlined,
  PictureOutlined,
  PlayCircleFilled,
  EditOutlined,
  DeleteOutlined,
  CheckCircleOutlined,
  StarFilled,
  ColumnWidthOutlined,
  InfoCircleOutlined,
  AppstoreOutlined,
  TagOutlined,
  FileTextOutlined,
} from '@ant-design/icons'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { formatCurrency, formatDateTime } from '@/utils/format'
import ProductRatingBadge from '@/components/Misc/ProductRatingBadge'

const { Title, Paragraph, Text } = Typography
const { TextArea } = Input

const ProductDetails = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { addToCart } = useCart()
  const { isAuth, user, userRole } = useAuth()
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [quantity, setQuantity] = useState(1)
  const [selectedMediaId, setSelectedMediaId] = useState('img1')

  // Reviews State
  const [reviews, setReviews] = useState([])
  const [averageRating, setAverageRating] = useState(0)
  const [numReviews, setNumReviews] = useState(0)
  const [reviewsLoading, setReviewsLoading] = useState(true)
  const [eligibility, setEligibility] = useState({ canReview: false, eligibleOrders: [], hasPurchasedDelivered: false, alreadyReviewedAll: false })

  // New Review Form State
  const [selectedOrderId, setSelectedOrderId] = useState(null)
  const [newRating, setNewRating] = useState(5)
  const [newComment, setNewComment] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)

  // Inline Edit Review State (Customer's own review only)
  const [editingReviewId, setEditingReviewId] = useState(null)
  const [editRating, setEditRating] = useState(5)
  const [editComment, setEditComment] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)

  const loadReviewsData = useCallback(async () => {
    const reviewRes = await api.get(`/reviews/product/${id}`).catch(() => null)
    let eligRes = null
    if (isAuth) {
      eligRes = await api.get(`/reviews/eligibility/${id}`).catch(() => null)
    }
    return { reviewRes, eligRes }
  }, [id, isAuth])

  const fetchReviewsAndEligibility = useCallback(async () => {
    setReviewsLoading(true)
    const { reviewRes, eligRes } = await loadReviewsData()
    setReviews(Array.isArray(reviewRes?.reviews) ? reviewRes.reviews : [])
    setAverageRating(Number(reviewRes?.averageRating) || 0)
    setNumReviews(Number(reviewRes?.numReviews) || 0)
    setReviewsLoading(false)

    if (isAuth && eligRes) {
      setEligibility(eligRes)
      setSelectedOrderId(eligRes?.eligibleOrders?.length > 0 ? eligRes.eligibleOrders[0].orderId : null)
    } else {
      setEligibility({ canReview: false, eligibleOrders: [] })
      setSelectedOrderId(null)
    }
  }, [isAuth, loadReviewsData])

  useEffect(() => {
    let cancelled = false
    const init = async () => {
      try {
        const [data, revBundle] = await Promise.all([
          api.get(`/products/${id}`),
          loadReviewsData(),
        ])
        if (cancelled) return
        setProduct(data)
        setAverageRating(Number(revBundle?.reviewRes?.averageRating ?? data?.averageRating) || 0)
        setNumReviews(Number(revBundle?.reviewRes?.numReviews ?? data?.numReviews) || 0)
        setReviews(Array.isArray(revBundle?.reviewRes?.reviews) ? revBundle.reviewRes.reviews : [])

        if (isAuth && revBundle?.eligRes) {
          setEligibility(revBundle.eligRes)
          setSelectedOrderId(revBundle.eligRes?.eligibleOrders?.length > 0 ? revBundle.eligRes.eligibleOrders[0].orderId : null)
        } else {
          setEligibility({ canReview: false, eligibleOrders: [] })
          setSelectedOrderId(null)
        }

        const img1 = data?.imageURL || data?.images?.[0]
        const img2 = data?.imageURL2 || data?.images?.[1]
        const vid = data?.videoURL

        if (img1) setSelectedMediaId('img1')
        else if (img2) setSelectedMediaId('img2')
        else if (vid) setSelectedMediaId('video')
      } catch {
        if (!cancelled) setProduct(null)
      } finally {
        if (!cancelled) {
          setLoading(false)
          setReviewsLoading(false)
        }
      }
    }
    init()
    return () => { cancelled = true }
  }, [id, isAuth, loadReviewsData])

  useEffect(() => {
    if (!loading && location.hash === '#reviews') {
      const el = document.getElementById('reviews')
      if (el) el.scrollIntoView({ behavior: 'smooth' })
    }
  }, [loading, location.hash])

  const handleSubmitReview = async () => {
    if (!selectedOrderId) {
      window.toastify?.('Please select your completed order.', 'error')
      return
    }
    if (!newRating || newRating < 1 || newRating > 5) {
      window.toastify?.('Please choose a rating between 1 and 5 stars.', 'error')
      return
    }
    if (!newComment.trim()) {
      window.toastify?.('Please write your review comment.', 'error')
      return
    }

    setSubmittingReview(true)
    try {
      await api.post('/reviews', {
        productId: id,
        orderId: selectedOrderId,
        rating: newRating,
        comment: newComment.trim(),
      })
      window.toastify?.('Thank you! Your review has been published.', 'success')
      setNewComment('')
      setNewRating(5)
      await fetchReviewsAndEligibility()
    } catch (err) {
      window.toastify?.(err?.message || 'Failed to submit review.', 'error')
    } finally {
      setSubmittingReview(false)
    }
  }

  const startEditReview = (review) => {
    setEditingReviewId(review._id)
    setEditRating(review.rating)
    setEditComment(review.comment)
  }

  const handleSaveEditReview = async (reviewId) => {
    if (!editComment.trim()) {
      window.toastify?.('Review comment cannot be empty.', 'error')
      return
    }
    setSavingEdit(true)
    try {
      await api.put(`/reviews/${reviewId}`, {
        rating: editRating,
        comment: editComment.trim(),
      })
      window.toastify?.('Review updated successfully.', 'success')
      setEditingReviewId(null)
      await fetchReviewsAndEligibility()
    } catch (err) {
      window.toastify?.(err?.message || 'Failed to update review.', 'error')
    } finally {
      setSavingEdit(false)
    }
  }

  const handleDeleteReview = async (reviewId) => {
    try {
      await api.delete(`/reviews/${reviewId}`)
      window.toastify?.('Review deleted successfully.', 'success')
      await fetchReviewsAndEligibility()
    } catch (err) {
      window.toastify?.(err?.message || 'Failed to delete review.', 'error')
    }
  }

  if (loading) return <main className="container py-5 text-center"><Spin size="large" /></main>
  if (!product) return <main className="container py-5 text-center"><Paragraph>Product not found.</Paragraph></main>

  const image1 = product.imageURL || product.images?.[0] || null
  const image2 = product.imageURL2 || (product.images?.[1] && product.images[1] !== image1 ? product.images[1] : null)
  const videoUrl = product.videoURL || null

  const mediaList = []
  if (image1) mediaList.push({ id: 'img1', type: 'image', url: image1, label: 'Image 1' })
  if (image2) mediaList.push({ id: 'img2', type: 'image', url: image2, label: 'Image 2' })
  if (videoUrl) mediaList.push({ id: 'video', type: 'video', url: videoUrl, label: 'Video' })

  const activeItem = mediaList.find(m => m.id === selectedMediaId) || mediaList[0]

  return (
    <main className="container py-5">
      <Button
        type="text"
        icon={<ArrowLeftOutlined />}
        onClick={() => navigate(-1)}
        className="mb-4"
        style={{ color: '#0866F5', fontWeight: 600, paddingLeft: 0 }}
      >
        Back to Products
      </Button>
      <Row gutter={[40, 40]}>
        <Col xs={24} md={12}>
          {/* Quick switcher buttons if multiple media exist */}
          {mediaList.length > 1 && (
            <div style={{ marginBottom: 12 }}>
              <Space size={8} wrap>
                {mediaList.map((item) => (
                  <Button
                    key={item.id}
                    type={activeItem?.id === item.id ? 'primary' : 'default'}
                    icon={item.type === 'video' ? <PlayCircleFilled /> : <PictureOutlined />}
                    onClick={() => setSelectedMediaId(item.id)}
                    size="middle"
                    style={{
                      borderRadius: 8,
                      fontWeight: 600,
                    }}
                  >
                    {item.label}
                  </Button>
                ))}
              </Space>
            </div>
          )}

          {/* Main Media Preview */}
          {activeItem?.type === 'video' ? (
            <div
              style={{
                width: '100%',
                aspectRatio: '16/9',
                maxHeight: 460,
                background: '#000000',
                borderRadius: 12,
                overflow: 'hidden',
                boxShadow: 'var(--shadow-card)',
                border: '1px solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
              }}
            >
              <video
                key={activeItem.url}
                src={activeItem.url}
                controls
                autoPlay
                playsInline
                preload="metadata"
                style={{
                  width: '100%',
                  height: '100%',
                  maxHeight: 460,
                  objectFit: 'contain',
                  outline: 'none',
                }}
              />
            </div>
          ) : activeItem?.type === 'image' ? (
            <div
              style={{
                width: '100%',
                aspectRatio: '4/3',
                maxHeight: 460,
                padding: 24,
                boxSizing: 'border-box',
                background: 'var(--bg-secondary)',
                borderRadius: 12,
                overflow: 'hidden',
                boxShadow: 'var(--shadow-card)',
                border: '1px solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <img
                src={activeItem.url}
                alt={`${product.name} - ${activeItem.label}`}
                style={{
                  maxWidth: '100%',
                  maxHeight: '100%',
                  width: 'auto',
                  height: 'auto',
                  objectFit: 'contain',
                  objectPosition: 'center',
                  display: 'block',
                }}
                onError={(e) => {
                  e.target.src = 'https://placehold.co/600x450?text=No+Image'
                }}
              />
            </div>
          ) : (
            <div
              style={{
                width: '100%',
                aspectRatio: '4/3',
                maxHeight: 460,
                background: 'var(--bg-secondary)',
                borderRadius: 12,
                overflow: 'hidden',
                boxShadow: 'var(--shadow-card)',
                border: '1px solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <img
                src="https://placehold.co/600x450?text=No+Media"
                alt={product.name}
                style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
              />
            </div>
          )}

          {/* Clickable Thumbnails Gallery */}
          {mediaList.length > 0 && (
            <div
              style={{
                display: 'flex',
                gap: 12,
                marginTop: 16,
                alignItems: 'center',
                flexWrap: 'wrap',
              }}
            >
              {mediaList.map((item) => {
                const isSelected = activeItem?.id === item.id
                const isVideo = item.type === 'video'

                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedMediaId(item.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        setSelectedMediaId(item.id)
                      }
                    }}
                    style={{
                      position: 'relative',
                      width: 80,
                      height: 80,
                      borderRadius: 10,
                      overflow: 'hidden',
                      cursor: 'pointer',
                      border: isSelected ? '2.5px solid #0866F5' : '1.5px solid var(--border-color)',
                      boxShadow: isSelected ? '0 0 0 3px rgba(8, 102, 245, 0.28)' : 'none',
                      background: '#000',
                      transition: 'all 0.2s ease',
                      transform: isSelected ? 'scale(1.03)' : 'scale(1)',
                      flexShrink: 0,
                    }}
                    title={isVideo ? 'Click to play video with controls' : `Click to view ${item.label}`}
                  >
                    {isVideo ? (
                      <>
                        <video
                          src={item.url}
                          preload="metadata"
                          muted
                          playsInline
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            display: 'block',
                            pointerEvents: 'none',
                          }}
                        />
                        {/* Play Button Overlay on Video Thumbnail */}
                        <div
                          style={{
                            position: 'absolute',
                            inset: 0,
                            background: isSelected ? 'rgba(8, 102, 245, 0.35)' : 'rgba(0, 0, 0, 0.45)',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 2,
                            transition: 'background 0.2s ease',
                          }}
                        >
                          <PlayCircleFilled style={{ fontSize: 26, color: '#FFFFFF', filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.5))' }} />
                          <span style={{ color: '#FFFFFF', fontSize: 10, fontWeight: 700, letterSpacing: '0.02em', textShadow: '0 1px 2px rgba(0,0,0,0.8)' }}>
                            PLAY
                          </span>
                        </div>
                      </>
                    ) : (
                      <>
                        <img
                          src={item.url}
                          alt={item.label}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            display: 'block',
                          }}
                          onError={(e) => {
                            e.target.src = 'https://placehold.co/80x80?text=Image'
                          }}
                        />
                        <div
                          style={{
                            position: 'absolute',
                            bottom: 2,
                            right: 4,
                            background: 'rgba(0,0,0,0.65)',
                            color: '#fff',
                            fontSize: 9,
                            fontWeight: 700,
                            padding: '1px 4px',
                            borderRadius: 4,
                          }}
                        >
                          {item.id === 'img1' ? 'IMG 1' : 'IMG 2'}
                        </div>
                      </>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </Col>
        <Col xs={24} md={12}>
          <Title level={2} style={{ marginBottom: 8 }}>{product.name}</Title>
          <div className="mb-3">
            <ProductRatingBadge averageRating={averageRating} numReviews={numReviews} />
          </div>
          {product.category && (
            <Paragraph style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>
              Category: <span style={{ color: '#0866F5' }}>{product.category}{product.subcategory ? ` • ${product.subcategory}` : ''}</span>
            </Paragraph>
          )}
          <Title level={3} style={{ color: '#0866F5', fontWeight: 800 }}>
            Rs {formatCurrency(product.price)} / {product.unit || 'pcs'}
          </Title>
          <Paragraph style={{ fontSize: '1.05rem', lineHeight: 1.7, color: 'var(--text-secondary)' }}>
            {product.description || 'No description available for this item.'}
          </Paragraph>

          {/* Product Dimensions (Shown only when Width or Length is set) */}
          {(product.width > 0 || product.length > 0) && (
            <div
              className="p-3 mb-3 rounded-3"
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--text-heading)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                <ColumnWidthOutlined style={{ color: '#0866F5' }} />
                Product Dimensions:
              </div>
              <div className="d-flex flex-wrap gap-4">
                {product.width > 0 && (
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Width:</span>{' '}
                    {product.width} {product.dimensionUnit || 'CM'}
                  </div>
                )}
                {product.length > 0 && (
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Length:</span>{' '}
                    {product.length} {product.dimensionUnit || 'CM'}
                  </div>
                )}
              </div>
            </div>
          )}

          {product.stock !== undefined && (
            <Paragraph>
              {product.stock > 0
                ? <span style={{ color: '#22C55E', fontWeight: 700 }}>In Stock ({product.stock} available)</span>
                : <span style={{ color: '#EF4444', fontWeight: 700 }}>Out of Stock</span>}
            </Paragraph>
          )}
          <div className="quantity-control mb-4">
            <span style={{ fontWeight: 600 }}>Quantity:</span>
            <InputNumber
              min={0.1}
              step={product.unit === 'KG' ? 0.1 : 1}
              max={product.stock || 99}
              value={quantity}
              onChange={setQuantity}
              size="large"
            />
          </div>
          <div className="d-flex align-items-center gap-3">
            <Button
              type="primary"
              size="large"
              icon={<ShoppingCartOutlined />}
              onClick={() => { addToCart(product, quantity); window.toastify('Added to cart!', 'success') }}
              disabled={product.stock === 0}
              style={{
                background: '#0866F5',
                borderColor: '#0866F5',
                height: 46,
                padding: '0 28px',
                fontWeight: 700,
                borderRadius: 8,
              }}
            >
              Add to Cart
            </Button>
            <Button
              size="large"
              onClick={() => navigate('/shop')}
              style={{
                height: 46,
                fontWeight: 600,
                borderRadius: 8,
                background: 'var(--bg-card)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-primary)',
              }}
            >
              Continue Shopping
            </Button>
          </div>
        </Col>
      </Row>

      <Divider style={{ margin: '48px 0 32px', borderColor: 'var(--border-divider)' }} />

      {/* Product Information & Specifications Box */}
      <section className="mb-4">
        <Card
          style={{
            background: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
            borderRadius: 12,
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
            <Space size={10} align="center">
              <InfoCircleOutlined style={{ fontSize: 22, color: '#0866F5' }} />
              <Title level={4} style={{ margin: 0 }}>
                Product <span style={{ color: '#0866F5' }}>Information</span>
              </Title>
            </Space>
            {product.featured && (
              <Tag color="gold" style={{ fontWeight: 600, margin: 0 }}>Featured Collection</Tag>
            )}
          </div>

          <Row gutter={[16, 16]}>
            <Col xs={24} sm={12} md={8}>
              <div
                className="p-3 rounded-3 h-100"
                style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}
              >
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: 4 }}>
                  <TagOutlined style={{ color: '#0866F5', marginRight: 6 }} />
                  PRODUCT NAME
                </div>
                <div style={{ fontWeight: 700, color: 'var(--text-heading)' }}>{product.name}</div>
              </div>
            </Col>

            <Col xs={24} sm={12} md={8}>
              <div
                className="p-3 rounded-3 h-100"
                style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}
              >
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: 4 }}>
                  <AppstoreOutlined style={{ color: '#0866F5', marginRight: 6 }} />
                  CATEGORY &amp; COLLECTION
                </div>
                <div style={{ fontWeight: 600, color: 'var(--text-heading)' }}>
                  {product.category || product.parentCategory || 'Uncategorized'}
                  {product.subcategory ? ` • ${product.subcategory}` : ''}
                </div>
              </div>
            </Col>

            <Col xs={24} sm={12} md={8}>
              <div
                className="p-3 rounded-3 h-100"
                style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}
              >
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: 4 }}>
                  <ColumnWidthOutlined style={{ color: '#0866F5', marginRight: 6 }} />
                  DIMENSIONS
                </div>
                <div style={{ fontWeight: 600, color: 'var(--text-heading)' }}>
                  {product.width > 0 || product.length > 0 ? (
                    <>
                      {product.width > 0 ? `W: ${product.width} ${product.dimensionUnit || 'CM'}` : ''}
                      {product.width > 0 && product.length > 0 ? ' × ' : ''}
                      {product.length > 0 ? `L: ${product.length} ${product.dimensionUnit || 'CM'}` : ''}
                    </>
                  ) : (
                    <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>Standard / Not specified</span>
                  )}
                </div>
              </div>
            </Col>

            {product.size && (
              <Col xs={24} sm={12} md={8}>
                <div
                  className="p-3 rounded-3 h-100"
                  style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}
                >
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: 4 }}>
                    PRODUCT SIZE
                  </div>
                  <div style={{ fontWeight: 600, color: 'var(--text-heading)' }}>{product.size}</div>
                </div>
              </Col>
            )}

            {product.material && (
              <Col xs={24} sm={12} md={8}>
                <div
                  className="p-3 rounded-3 h-100"
                  style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}
                >
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: 4 }}>
                    MATERIAL
                  </div>
                  <div style={{ fontWeight: 600, color: 'var(--text-heading)' }}>{product.material}</div>
                </div>
              </Col>
            )}

            {product.color && (
              <Col xs={24} sm={12} md={8}>
                <div
                  className="p-3 rounded-3 h-100"
                  style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}
                >
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: 4 }}>
                    COLOR
                  </div>
                  <div style={{ fontWeight: 600, color: 'var(--text-heading)' }}>{product.color}</div>
                </div>
              </Col>
            )}

            <Col xs={24} sm={12} md={8}>
              <div
                className="p-3 rounded-3 h-100"
                style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}
              >
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: 4 }}>
                  <CheckCircleOutlined style={{ color: '#0866F5', marginRight: 6 }} />
                  UNIT &amp; AVAILABILITY
                </div>
                <div style={{ fontWeight: 600, color: 'var(--text-heading)' }}>
                  Sold per {product.unit || 'pcs'} •{' '}
                  {product.stock > 0 ? (
                    <span style={{ color: '#22C55E' }}>In Stock ({product.stock})</span>
                  ) : (
                    <span style={{ color: '#EF4444' }}>Out of Stock</span>
                  )}
                </div>
              </div>
            </Col>
          </Row>

          <div
            className="p-3 mt-3 rounded-3"
            style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}
          >
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 700, marginBottom: 6 }}>
              <FileTextOutlined style={{ color: '#0866F5', marginRight: 6 }} />
              DESCRIPTION &amp; ADMIN SPECIFICATIONS
            </div>
            <Paragraph style={{ margin: 0, color: 'var(--text-primary)', lineHeight: 1.7, whiteSpace: 'pre-line' }}>
              {product.description?.trim()
                ? product.description
                : 'No additional specifications were provided by the seller for this product.'}
            </Paragraph>
          </div>
        </Card>
      </section>

      {/* Customer Ratings & Reviews Section */}
      <section id="reviews">
        <Row gutter={[28, 28]}>
          {/* Left Column: Summary + Submit Review Form */}
          <Col xs={24} lg={9}>
            <Card
              style={{
                background: 'var(--bg-card)',
                borderColor: 'var(--border-color)',
                borderRadius: 12,
                boxShadow: 'var(--shadow-card)',
                marginBottom: 20,
              }}
            >
              <Title level={4} style={{ marginBottom: 12 }}>
                Customer <span style={{ color: '#0866F5' }}>Ratings</span>
              </Title>
              <div className="d-flex align-items-center gap-3 mb-2">
                <span style={{ fontSize: '2.4rem', fontWeight: 800, color: 'var(--text-heading)', lineHeight: 1 }}>
                  {numReviews > 0 ? averageRating.toFixed(1) : '0.0'}
                </span>
                <div>
                  <Rate disabled allowHalf value={numReviews > 0 ? averageRating : 0} style={{ color: '#FACC15', fontSize: 18 }} />
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginTop: 4 }}>
                    {numReviews > 0
                      ? `Based on ${numReviews} verified ${numReviews === 1 ? 'review' : 'reviews'}`
                      : 'No reviews yet'}
                  </div>
                </div>
              </div>
            </Card>

            {/* Review Submission Box */}
            <Card
              style={{
                background: 'var(--bg-card)',
                borderColor: 'var(--border-color)',
                borderRadius: 12,
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <Title level={5} style={{ marginBottom: 12 }}>Write a Product Review</Title>

              {!isAuth ? (
                <div>
                  <Paragraph style={{ color: 'var(--text-secondary)', marginBottom: 12 }}>
                    Only verified buyers with a completed (delivered) order can review this product.
                  </Paragraph>
                  <Button
                    type="primary"
                    onClick={() => navigate('/auth/login')}
                    style={{ background: '#0866F5', borderColor: '#0866F5', borderRadius: 8, fontWeight: 600 }}
                  >
                    Login to Review
                  </Button>
                </div>
              ) : userRole === 'admin' ? (
                <Paragraph style={{ color: 'var(--text-secondary)', marginBottom: 0 }}>
                  Signed in as Admin. Admins can view and moderate reviews, while only verified customers can submit product reviews.
                </Paragraph>
              ) : eligibility.canReview ? (
                <div className="d-flex flex-column gap-3">
                  <div>
                    <Text style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>Completed Order</Text>
                    <Select
                      value={selectedOrderId}
                      onChange={setSelectedOrderId}
                      style={{ width: '100%' }}
                      options={eligibility.eligibleOrders.map((o) => ({
                        value: o.orderId,
                        label: `${o.billNo} (${formatDateTime(o.createdAt)})`,
                      }))}
                    />
                  </div>

                  <div>
                    <Text style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>Your Rating</Text>
                    <Rate
                      value={newRating}
                      onChange={setNewRating}
                      style={{ fontSize: 22, color: '#FACC15' }}
                    />
                  </div>

                  <div>
                    <Text style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>Your Review</Text>
                    <TextArea
                      rows={4}
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      placeholder="Share your experience with print quality, sizing, and packaging..."
                      maxLength={1500}
                      showCount
                    />
                  </div>

                  <Button
                    type="primary"
                    size="large"
                    loading={submittingReview}
                    onClick={handleSubmitReview}
                    style={{ background: '#0866F5', borderColor: '#0866F5', borderRadius: 8, fontWeight: 700 }}
                  >
                    Submit Review
                  </Button>
                </div>
              ) : eligibility.alreadyReviewedAll ? (
                <Tag color="green" icon={<CheckCircleOutlined />} style={{ padding: '6px 12px', whiteSpace: 'normal', lineHeight: 1.5 }}>
                  You have already submitted a review for your completed order(s) of this product. You can edit or delete your review on the right.
                </Tag>
              ) : (
                <Paragraph style={{ color: 'var(--text-secondary)', marginBottom: 0 }}>
                  Verified Buyers Only: Purchase this product and wait until your order status is marked <strong>Delivered</strong> to rate and review it.
                </Paragraph>
              )}
            </Card>
          </Col>

          {/* Right Column: Customer Reviews List */}
          <Col xs={24} lg={15}>
            <Card
              style={{
                background: 'var(--bg-card)',
                borderColor: 'var(--border-color)',
                borderRadius: 12,
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <Title level={4} style={{ marginBottom: 16 }}>
                Verified Customer Reviews ({numReviews})
              </Title>

              {reviewsLoading ? (
                <div className="text-center py-4"><Spin /></div>
              ) : reviews.length === 0 ? (
                <Empty
                  image={<StarFilled style={{ fontSize: 48, color: '#FACC15' }} />}
                  description={
                    <span style={{ color: 'var(--text-secondary)' }}>
                      No reviews yet for this product.
                    </span>
                  }
                />
              ) : (
                <div className="d-flex flex-column gap-3">
                  {reviews.map((rev) => {
                    const isOwner = isAuth && userRole === 'customer' && rev.userId === user?.uid
                    const canDelete = isOwner || (isAuth && userRole === 'admin')
                    const isEditing = editingReviewId === rev._id

                    return (
                      <div
                        key={rev._id}
                        className="p-3 rounded-3"
                        style={{
                          background: 'var(--bg-secondary)',
                          border: '1px solid var(--border-color)',
                        }}
                      >
                        <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-2">
                          <Space size={10} align="center">
                            <Avatar
                              src={rev.userAvatar || undefined}
                              style={{ backgroundColor: '#0866F5', color: '#FFFFFF', fontWeight: 700 }}
                            >
                              {rev.userName?.[0]?.toUpperCase() || 'C'}
                            </Avatar>
                            <div>
                              <div className="d-flex align-items-center gap-2 flex-wrap">
                                <Text strong style={{ color: 'var(--text-heading)' }}>{rev.userName}</Text>
                                <Tag color="green" icon={<CheckCircleOutlined />} style={{ margin: 0, fontSize: 11 }}>
                                  Verified Buyer
                                </Tag>
                              </div>
                              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                {formatDateTime(rev.createdAt)}
                              </div>
                            </div>
                          </Space>

                          <Space size={8}>
                            {!isEditing && (
                              <Rate disabled value={rev.rating} style={{ fontSize: 14, color: '#FACC15' }} />
                            )}
                            {isOwner && !isEditing && (
                              <Button
                                size="small"
                                icon={<EditOutlined />}
                                onClick={() => startEditReview(rev)}
                              >
                                Edit
                              </Button>
                            )}
                            {canDelete && !isEditing && (
                              <Popconfirm
                                title="Delete this review?"
                                onConfirm={() => handleDeleteReview(rev._id)}
                                okText="Delete"
                                okButtonProps={{ danger: true }}
                              >
                                <Button size="small" danger icon={<DeleteOutlined />}>
                                  Delete
                                </Button>
                              </Popconfirm>
                            )}
                          </Space>
                        </div>

                        {isEditing ? (
                          <div className="d-flex flex-column gap-2 mt-2">
                            <Rate value={editRating} onChange={setEditRating} style={{ fontSize: 18, color: '#FACC15' }} />
                            <TextArea
                              rows={3}
                              value={editComment}
                              onChange={(e) => setEditComment(e.target.value)}
                              maxLength={1500}
                            />
                            <Space>
                              <Button
                                type="primary"
                                size="small"
                                loading={savingEdit}
                                onClick={() => handleSaveEditReview(rev._id)}
                              >
                                Save Changes
                              </Button>
                              <Button size="small" onClick={() => setEditingReviewId(null)}>
                                Cancel
                              </Button>
                            </Space>
                          </div>
                        ) : (
                          <Paragraph style={{ margin: 0, color: 'var(--text-primary)', lineHeight: 1.65 }}>
                            {rev.comment}
                          </Paragraph>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </Card>
          </Col>
        </Row>
      </section>
    </main>
  )
}

export default ProductDetails
