import { useState, useEffect, useMemo } from 'react'
import { api } from '@/config/api'
import { Card, Col, Collapse, Empty, Input, Row, Spin, Tag, Typography, Space, Badge, Avatar } from 'antd'
import { ApartmentOutlined, FolderOutlined, SearchOutlined, TagsOutlined, ShoppingOutlined } from '@ant-design/icons'

const { Title, Text } = Typography
const { Search } = Input

/**
 * Admin-only Read-Only All Categories Hierarchy Page
 * Fetches real main categories & subcategories from MongoDB and displays
 * them clearly organized without adding sample/dummy data or creation/edit/delete forms.
 */
const AllCategories = () => {
  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    let active = true
    const fetchAll = async () => {
      try {
        const [catData, prodData] = await Promise.all([
          api.get('/categories'),
          api.get('/products'),
        ])
        if (!active) return
        setCategories(Array.isArray(catData) ? catData.filter((c) => !c.isDeleted) : [])
        setProducts(Array.isArray(prodData) ? prodData.filter((p) => !p.isDeleted) : [])
      } catch {
        if (!active) return
        setCategories([])
        setProducts([])
      } finally {
        if (active) setLoading(false)
      }
    }
    fetchAll()
    return () => { active = false }
  }, [])

  // Build hierarchical tree: Main Categories -> Related Subcategories (from Category.parentCategory & Product.subcategory)
  const hierarchy = useMemo(() => {
    const mainCategories = categories.filter((c) => !c.parentCategory || !String(c.parentCategory).trim())

    return mainCategories.map((mainCat) => {
      const mainKey = String(mainCat.name || '').trim().toLowerCase()

      // 1. Subcategories added via Category collection with parentCategory matching this main category
      const childCatDocs = categories.filter(
        (c) => String(c.parentCategory || '').trim().toLowerCase() === mainKey
      )

      // 2. Products belonging to this main category
      const relatedProducts = products.filter((p) => {
        const pCat = String(p.category || '').trim().toLowerCase()
        const pParent = String(p.parentCategory || '').trim().toLowerCase()
        return pCat === mainKey || pParent === mainKey
      })

      // Collect unique subcategories preserving child category metadata where present
      const subMap = new Map()
      for (const child of childCatDocs) {
        const subName = String(child.name || '').trim()
        const subKey = subName.toLowerCase()
        if (subName && !subMap.has(subKey)) {
          subMap.set(subKey, {
            id: child._id,
            name: subName,
            slug: child.slug,
            icon: child.icon,
            image: child.image,
            source: 'category',
            productCount: relatedProducts.filter(
              (p) => String(p.subcategory || '').trim().toLowerCase() === subKey
            ).length,
          })
        }
      }

      for (const prod of relatedProducts) {
        const subName = String(prod.subcategory || '').trim()
        const subKey = subName.toLowerCase()
        if (subName && !subMap.has(subKey)) {
          subMap.set(subKey, {
            id: `prod-sub-${mainCat._id}-${subKey}`,
            name: subName,
            slug: '',
            icon: '',
            image: '',
            source: 'product',
            productCount: relatedProducts.filter(
              (p) => String(p.subcategory || '').trim().toLowerCase() === subKey
            ).length,
          })
        }
      }

      return {
        ...mainCat,
        subcategories: Array.from(subMap.values()).sort((a, b) => a.name.localeCompare(b.name)),
        productCount: relatedProducts.length,
      }
    }).sort((a, b) => a.name.localeCompare(b.name))
  }, [categories, products])

  const filteredHierarchy = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()
    if (!q) return hierarchy
    return hierarchy.filter((main) => {
      if (main.name.toLowerCase().includes(q)) return true
      if (main.slug?.toLowerCase().includes(q)) return true
      return main.subcategories.some((sub) => sub.name.toLowerCase().includes(q))
    })
  }, [hierarchy, searchTerm])

  const totalSubcategories = useMemo(
    () => hierarchy.reduce((sum, item) => sum + item.subcategories.length, 0),
    [hierarchy]
  )

  return (
    <>
      <Row justify="space-between" align="middle" gutter={[16, 16]} className="mb-3">
        <Col xs={24} md={14}>
          <Space align="center" size={10}>
            <ApartmentOutlined style={{ fontSize: 26, color: '#0866F5' }} />
            <div>
              <Title level={3} style={{ margin: 0 }}>All Categories Hierarchy</Title>
              <Text type="secondary" style={{ fontSize: '0.88rem' }}>
                Organized view of all existing main categories and their subcategories from MongoDB
              </Text>
            </div>
          </Space>
        </Col>
        <Col xs={24} md={10} style={{ textAlign: 'right' }}>
          <Search
            placeholder="Filter main categories or subcategories..."
            prefix={<SearchOutlined />}
            allowClear
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ maxWidth: 340 }}
          />
        </Col>
      </Row>

      <Row gutter={[16, 16]} className="mb-4">
        <Col xs={12} sm={8}>
          <Card size="small">
            <Text type="secondary">Main Categories</Text>
            <Title level={3} style={{ margin: '4px 0 0', color: '#0866F5' }}>
              {hierarchy.length}
            </Title>
          </Card>
        </Col>
        <Col xs={12} sm={8}>
          <Card size="small">
            <Text type="secondary">Linked Subcategories</Text>
            <Title level={3} style={{ margin: '4px 0 0', color: '#0866F5' }}>
              {totalSubcategories}
            </Title>
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card size="small">
            <Text type="secondary">Total Categorized Products</Text>
            <Title level={3} style={{ margin: '4px 0 0', color: '#0866F5' }}>
              {products.length}
            </Title>
          </Card>
        </Col>
      </Row>

      <Card>
        {loading ? (
          <div className="text-center py-5">
            <Spin size="large" />
          </div>
        ) : filteredHierarchy.length === 0 ? (
          <Empty
            image={<FolderOutlined style={{ fontSize: 56, color: '#0866F5' }} />}
            description={
              searchTerm
                ? `No categories match "${searchTerm}".`
                : 'No categories exist yet. Use the Categories section to add your main categories and subcategories.'
            }
          />
        ) : (
          <Collapse
            defaultActiveKey={filteredHierarchy.map((c) => c._id)}
            items={filteredHierarchy.map((mainCat) => ({
              key: mainCat._id,
              label: (
                <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                  <Space size={12} align="center">
                    {mainCat.image ? (
                      <Avatar src={mainCat.image} shape="square" size={34} />
                    ) : (
                      <span style={{ fontSize: 22 }}>{mainCat.icon || '📁'}</span>
                    )}
                    <div>
                      <Text strong style={{ fontSize: '1rem' }}>{mainCat.name}</Text>
                      {mainCat.slug && (
                        <Text type="secondary" style={{ fontSize: '0.8rem', marginLeft: 10 }}>
                          /{mainCat.slug}
                        </Text>
                      )}
                    </div>
                  </Space>
                  <Space size={8}>
                    <Tag color="blue" icon={<TagsOutlined />}>
                      {mainCat.subcategories.length} {mainCat.subcategories.length === 1 ? 'Subcategory' : 'Subcategories'}
                    </Tag>
                    <Tag color="default" icon={<ShoppingOutlined />}>
                      {mainCat.productCount} {mainCat.productCount === 1 ? 'Product' : 'Products'}
                    </Tag>
                  </Space>
                </div>
              ),
              children: mainCat.subcategories.length === 0 ? (
                <Text type="secondary" style={{ fontStyle: 'italic' }}>
                  No subcategories linked under {mainCat.name} yet.
                </Text>
              ) : (
                <Row gutter={[12, 12]}>
                  {mainCat.subcategories.map((sub) => (
                    <Col xs={24} sm={12} md={8} lg={6} key={sub.id}>
                      <div
                        style={{
                          border: '1px solid var(--border-color)',
                          borderRadius: 10,
                          padding: '10px 14px',
                          background: 'var(--bg-secondary)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                        }}
                      >
                        <Space size={8} style={{ minWidth: 0 }}>
                          {sub.image ? (
                            <Avatar src={sub.image} size={24} shape="square" />
                          ) : (
                            <span>{sub.icon || '↳'}</span>
                          )}
                          <Text strong style={{ fontSize: '0.88rem' }} ellipsis={{ tooltip: sub.name }}>
                            {sub.name}
                          </Text>
                        </Space>
                        <Badge
                          count={sub.productCount}
                          showZero
                          color="#0866F5"
                          title={`${sub.productCount} products`}
                        />
                      </div>
                    </Col>
                  ))}
                </Row>
              ),
            }))}
          />
        )}
      </Card>
    </>
  )
}

export default AllCategories
