import { Rate } from 'antd'

/**
 * Reusable 5-Star Rating Display for Product Cards & Product Details
 * Shows average rating & total review count, or clean empty state when no reviews exist.
 */
const ProductRatingBadge = ({ averageRating = 0, numReviews = 0, compact = false }) => {
  const count = Number(numReviews) || 0
  const avg = count > 0 ? Number(averageRating) || 0 : 0

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: compact ? 6 : 10,
        marginTop: compact ? 6 : 0,
      }}
    >
      <Rate
        disabled
        allowHalf
        value={avg}
        style={{
          fontSize: compact ? 13 : 16,
          color: '#FACC15',
          lineHeight: 1,
        }}
      />
      {count > 0 ? (
        <span
          style={{
            fontSize: compact ? '0.78rem' : '0.9rem',
            fontWeight: 600,
            color: 'var(--text-secondary)',
          }}
        >
          {avg.toFixed(1)} ({count} {count === 1 ? 'review' : 'reviews'})
        </span>
      ) : (
        <span
          style={{
            fontSize: compact ? '0.76rem' : '0.88rem',
            color: 'var(--text-muted)',
            fontWeight: 500,
          }}
        >
          No reviews yet
        </span>
      )}
    </div>
  )
}

export default ProductRatingBadge
