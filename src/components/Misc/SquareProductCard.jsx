import { App, Button, Card } from 'antd'
import { ShoppingCartOutlined, EyeOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { useCart } from '@/context/Cart'
import { formatCurrency } from '@/utils/format'
import ProductCardMedia from './ProductCardMedia'
import ProductRatingBadge from './ProductRatingBadge'

/**
 * Product display component shared across Homepage and Shop.
 * - minimal={true} (Homepage): clean, borderless product gallery item showing ONLY the full-width
 *   square image (object-fit: contain, no padding/background) and product name directly below.
 * - minimal={false} (Shop): full Ant Design Card with price, rating, and Add to Cart / Details actions.
 */
const SquareProductCard = ({
  product,
  customImage = null,
  badgeText = null,
  variant = 'default',
  minimal = false,
}) => {
  const navigate = useNavigate()
  const { addToCart } = useCart()
  const { message } = App.useApp()

  const isCompact = variant === 'compact'
  const isOutOfStock = product?.stock !== undefined && product.stock <= 0

  const handleOpenDetails = () => {
    navigate(`/shop/${product._id}`)
  }

  const handleAddToCart = (e) => {
    e.stopPropagation()
    if (isOutOfStock) {
      message.warning('This product is currently out of stock')
      return
    }
    addToCart(product, 1)
    message.success(`${product.name} added to cart`)
  }

  if (minimal) {
    return (
      <div
        role="button"
        tabIndex={0}
        aria-label={`View details for ${product.name}`}
        className={`gallery-product-tile ${isCompact ? 'gallery-product-tile--compact' : ''}`}
        onClick={handleOpenDetails}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            handleOpenDetails()
          }
        }}
      >
        <div className="gallery-product-media">
          <ProductCardMedia
            product={product}
            customImage={customImage}
            square
            showControls={false}
            flush
          />
        </div>
        <h3 className="gallery-product-title" title={product.name}>
          {product.name}
        </h3>
      </div>
    )
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`View details for ${product.name}`}
      className={`product-card square-product-card ${isCompact ? 'square-product-card--compact' : ''}`}
      onClick={handleOpenDetails}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          handleOpenDetails()
        }
      }}
    >
      <Card
        hoverable
        cover={
          <div style={{ position: 'relative', width: '100%' }}>
            <ProductCardMedia
              product={product}
              customImage={customImage}
              square
              showControls
            />
            {badgeText && (
              <span className="square-card-badge">
                {badgeText}
              </span>
            )}
          </div>
        }
      >
        <div className="square-card-content">
          <div className="square-card-top">
            <h3 className="square-card-title" title={product.name}>
              {product.name}
            </h3>
            <div className="square-card-price">
              Rs {formatCurrency(product.price)}
              <span className="square-card-unit"> / {product.unit || 'pcs'}</span>
            </div>
            {!isCompact && (
              <div className="square-card-rating">
                <ProductRatingBadge
                  averageRating={product.averageRating}
                  numReviews={product.numReviews}
                  compact
                />
              </div>
            )}
          </div>

          <div className="square-card-actions" onClick={(e) => e.stopPropagation()}>
            <Button
              type="primary"
              size="small"
              icon={<ShoppingCartOutlined />}
              disabled={isOutOfStock}
              onClick={handleAddToCart}
              className="square-card-add-btn"
            >
              {isOutOfStock ? 'Sold Out' : isCompact ? 'Add' : 'Add to Cart'}
            </Button>
            <Button
              size="small"
              icon={<EyeOutlined />}
              onClick={handleOpenDetails}
              className="square-card-details-btn"
              aria-label={`View details for ${product.name}`}
            >
              {!isCompact && 'Details'}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  )
}

export default SquareProductCard
