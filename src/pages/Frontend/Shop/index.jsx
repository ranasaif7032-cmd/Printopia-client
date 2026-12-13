import { useState, useEffect, useMemo } from 'react'
import { api } from '@/config/api'
import { Button, Col, Input, Row, Select, Spin, Tag, Typography } from 'antd'
import { FilterOutlined, ReloadOutlined } from '@ant-design/icons'
import { useSearchParams } from 'react-router-dom'
import { matchesCategoryFilter } from '@/utils/categoryHelper'
import SquareProductCard from '@/components/Misc/SquareProductCard'

const { Title, Paragraph, Text } = Typography
const { Search } = Input

const Shop = () => {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchParams, setSearchParams] = useSearchParams()
  const [searchTerm, setSearchTerm] = useState('')
  const [sortBy, setSortBy] = useState('newest')

  const categoryFilter = searchParams.get('category') || ''

  useEffect(() => {
    let cancelled = false
    const fetchAll = async () => {
      try {
        const [prodData, catData] = await Promise.all([
          api.get('/products'),
          api.get('/categories'),
        ])
        if (cancelled) return
        setProducts(Array.isArray(prodData) ? prodData : [])
        setCategories(
          (Array.isArray(catData) ? catData : [])
            .filter((c) => !c.isDeleted && !c.parentCategory)
            .sort((a, b) => a.name.localeCompare(b.name))
        )
      } catch {
        if (!cancelled) {
          setProducts([])
          setCategories([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchAll()
    return () => { cancelled = true }
  }, [])

  const handleCategoryChange = (catName) => {
    if (!catName || catName === categoryFilter) {
      setSearchParams({})
    } else {
      setSearchParams({ category: catName })
    }
  }

  const handleResetFilters = () => {
    setSearchTerm('')
    setSortBy('newest')
    setSearchParams({})
  }

  const filtered = useMemo(() => {
    let result = [...products]

    if (categoryFilter) {
      result = result.filter(p => matchesCategoryFilter(p, categoryFilter))
    }

    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase()
      result = result.filter(p =>
        p.name?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q) ||
        p.subcategory?.toLowerCase().includes(q) ||
        p.description?.toLowerCase().includes(q)
      )
    }

    if (sortBy === 'price-asc') result.sort((a, b) => a.price - b.price)
    else if (sortBy === 'price-desc') result.sort((a, b) => b.price - a.price)
    else if (sortBy === 'top-rated') {
      result.sort((a, b) => (b.averageRating || 0) - (a.averageRating || 0) || (b.numReviews || 0) - (a.numReviews || 0))
    } else {
      result.sort((a, b) => {
        const pa = a.position || 0
        const pb = b.position || 0
        if (pa !== pb) return pa - pb
        const da = a.createdAt ? new Date(a.createdAt).getTime() : 0
        const db2 = b.createdAt ? new Date(b.createdAt).getTime() : 0
        return db2 - da
      })
    }

    return result
  }, [products, categoryFilter, searchTerm, sortBy])

  return (
    <main className="container py-5">
      <div className="mb-4">
        <span className="section-eyebrow-pill">Printopia Catalog</span>
        <Title level={2} style={{ margin: 0 }}>
          {categoryFilter ? (
            <span>Category: <span style={{ color: '#0866F5' }}>{categoryFilter}</span></span>
          ) : (
            <span>Explore All <span style={{ color: '#0866F5' }}>Products</span></span>
          )}
        </Title>
      </div>

      {/* Filter & Categories Panel */}
      <div className="shop-filter-panel">
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} md={10}>
            <Search
              placeholder="Search products, categories, or descriptions..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              allowClear
              size="large"
            />
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Select
              size="large"
              value={categoryFilter || undefined}
              onChange={val => handleCategoryChange(val || '')}
              placeholder="Filter by Category"
              allowClear
              style={{ width: '100%' }}
              options={categories.map(c => ({ value: c.name, label: `${c.icon || '📦'} ${c.name}` }))}
            />
          </Col>
          <Col xs={24} sm={12} md={5}>
            <Select
              size="large"
              value={sortBy}
              onChange={setSortBy}
              style={{ width: '100%' }}
              options={[
                { value: 'newest', label: 'Sort: Newest' },
                { value: 'price-asc', label: 'Price: Low to High' },
                { value: 'price-desc', label: 'Price: High to Low' },
                { value: 'top-rated', label: 'Top Rated' },
              ]}
            />
          </Col>
          <Col xs={24} md={3} className="text-md-end">
            {(categoryFilter || searchTerm || sortBy !== 'newest') ? (
              <Button
                icon={<ReloadOutlined />}
                size="large"
                block
                onClick={handleResetFilters}
                style={{ borderRadius: 8 }}
              >
                Reset
              </Button>
            ) : (
              <Text type="secondary" style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                <FilterOutlined style={{ color: '#0866F5', marginRight: 4 }} />
                {filtered.length} items
              </Text>
            )}
          </Col>
        </Row>

        {categories.length > 0 && (
          <div className="filter-pills-bar mt-3 pt-3" style={{ borderTop: '1px solid var(--border-divider)' }}>
            <button
              type="button"
              className={`filter-pill-btn ${!categoryFilter ? 'is-active' : ''}`}
              onClick={() => handleCategoryChange('')}
            >
              All Products ({products.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat._id}
                type="button"
                className={`filter-pill-btn ${categoryFilter.toLowerCase() === cat.name.toLowerCase() ? 'is-active' : ''}`}
                onClick={() => handleCategoryChange(cat.name)}
              >
                <span>{cat.icon || '📦'}</span>
                <span>{cat.name}</span>
              </button>
            ))}
            {categoryFilter && !categories.some(c => c.name.toLowerCase() === categoryFilter.toLowerCase()) && (
              <Tag
                closable
                onClose={() => handleCategoryChange('')}
                color="blue"
                style={{ borderRadius: 999, padding: '4px 12px', margin: 0, fontWeight: 600 }}
              >
                Filter: {categoryFilter}
              </Tag>
            )}
          </div>
        )}
      </div>

      {loading ? (
        <div className="text-center py-5"><Spin size="large" /></div>
      ) : filtered.length === 0 ? (
        <Paragraph className="text-center" style={{ color: 'var(--text-secondary)' }}>No products found.</Paragraph>
      ) : (
        <Row gutter={[20, 20]}>
          {filtered.map(product => (
            <Col xs={24} sm={12} md={6} key={product._id}>
              <SquareProductCard
                product={product}
                badgeText={product.isBestSeller ? 'Best Seller' : null}
              />
            </Col>
          ))}
        </Row>
      )}
    </main>
  )
}

export default Shop
