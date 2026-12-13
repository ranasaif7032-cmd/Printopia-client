import { useState, useEffect, useMemo } from 'react'
import { api } from '@/config/api'
import {
  Avatar, Button, Card, Col, Empty, Input, Popconfirm, Rate, Row, Select,
  Space, Table, Tag, Typography
} from 'antd'
import { DeleteOutlined, StarFilled, SearchOutlined } from '@ant-design/icons'
import { formatDateTime } from '@/utils/format'

const { Title, Text, Paragraph } = Typography
const { Search } = Input

/**
 * Admin-only Customer Reviews Management Page
 * Admin can view, filter, and delete inappropriate reviews,
 * but CANNOT create reviews on behalf of customers.
 */
const AdminReviews = () => {
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [ratingFilter, setRatingFilter] = useState('all')

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const data = await api.get('/reviews/admin/all')
        if (!cancelled) setReviews(Array.isArray(data) ? data : [])
      } catch {
        if (!cancelled) {
          window.toastify?.('Failed to fetch customer reviews', 'error')
          setReviews([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [])

  const handleDelete = async (reviewId) => {
    try {
      await api.delete(`/reviews/${reviewId}`)
      setReviews((prev) => prev.filter((r) => r._id !== reviewId))
      window.toastify?.('Review deleted successfully', 'success')
    } catch (err) {
      window.toastify?.(err?.message || 'Failed to delete review', 'error')
    }
  }

  const filteredReviews = useMemo(() => {
    return reviews.filter((r) => {
      if (ratingFilter !== 'all' && Number(r.rating) !== Number(ratingFilter)) {
        return false
      }
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase()
        const prodName = r.productId?.name?.toLowerCase() || ''
        const custName = r.userName?.toLowerCase() || ''
        const custEmail = r.userEmail?.toLowerCase() || ''
        const comment = r.comment?.toLowerCase() || ''
        return prodName.includes(q) || custName.includes(q) || custEmail.includes(q) || comment.includes(q)
      }
      return true
    })
  }, [reviews, searchTerm, ratingFilter])

  const averageOverall = useMemo(() => {
    if (!reviews.length) return 0
    const sum = reviews.reduce((acc, r) => acc + (Number(r.rating) || 0), 0)
    return (sum / reviews.length).toFixed(1)
  }, [reviews])

  const columns = [
    {
      title: 'Product',
      key: 'product',
      render: (_, r) => (
        <Space size={10}>
          <Avatar
            shape="square"
            size={40}
            src={r.productId?.imageURL || r.productId?.images?.[0] || 'https://placehold.co/40'}
          />
          <div>
            <Text strong>{r.productId?.name || 'Deleted Product'}</Text>
            {r.productId?.category && (
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                {r.productId.category}
              </div>
            )}
          </div>
        </Space>
      ),
    },
    {
      title: 'Customer',
      key: 'customer',
      render: (_, r) => (
        <div>
          <Text strong>{r.userName || 'Customer'}</Text>
          {r.userEmail && (
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              {r.userEmail}
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Rating',
      dataIndex: 'rating',
      key: 'rating',
      render: (rating) => (
        <Space size={6}>
          <Rate disabled value={rating} style={{ fontSize: 14 }} />
          <Tag color={rating >= 4 ? 'green' : rating === 3 ? 'orange' : 'red'}>
            {rating}/5
          </Tag>
        </Space>
      ),
    },
    {
      title: 'Review Comment',
      dataIndex: 'comment',
      key: 'comment',
      width: 320,
      render: (comment) => (
        <Paragraph style={{ margin: 0, maxWidth: 320 }} ellipsis={{ rows: 3, expandable: true }}>
          {comment}
        </Paragraph>
      ),
    },
    {
      title: 'Order Ref',
      dataIndex: 'orderId',
      key: 'orderId',
      render: (id) => (
        <Tag color="blue">#{String(id || '').slice(-8).toUpperCase()}</Tag>
      ),
    },
    {
      title: 'Date',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (d) => formatDateTime(d),
    },
    {
      title: 'Action',
      key: 'action',
      render: (_, r) => (
        <Popconfirm
          title="Delete this review?"
          description="This will remove the customer review and recalculate the product rating."
          onConfirm={() => handleDelete(r._id)}
          okText="Delete"
          okButtonProps={{ danger: true }}
        >
          <Button icon={<DeleteOutlined />} danger size="small">
            Delete
          </Button>
        </Popconfirm>
      ),
    },
  ]

  return (
    <>
      <Row justify="space-between" align="middle" gutter={[16, 16]} className="mb-3">
        <Col xs={24} md={12}>
          <Title level={3} style={{ margin: 0 }}>Customer Reviews</Title>
          <Text type="secondary">
            Monitor verified customer product ratings and remove inappropriate reviews
          </Text>
        </Col>
        <Col xs={24} md={12}>
          <Space wrap style={{ width: '100%', justifyContent: 'flex-end' }}>
            <Search
              placeholder="Search product, customer, or comment..."
              prefix={<SearchOutlined />}
              allowClear
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ width: 260 }}
            />
            <Select
              value={ratingFilter}
              onChange={setRatingFilter}
              style={{ width: 150 }}
              options={[
                { value: 'all', label: 'All Ratings' },
                { value: '5', label: '5 Stars' },
                { value: '4', label: '4 Stars' },
                { value: '3', label: '3 Stars' },
                { value: '2', label: '2 Stars' },
                { value: '1', label: '1 Star' },
              ]}
            />
          </Space>
        </Col>
      </Row>

      <Row gutter={[16, 16]} className="mb-4">
        <Col xs={12} sm={8}>
          <Card size="small">
            <Text type="secondary">Total Reviews</Text>
            <Title level={3} style={{ margin: '4px 0 0', color: '#0866F5' }}>
              {reviews.length}
            </Title>
          </Card>
        </Col>
        <Col xs={12} sm={8}>
          <Card size="small">
            <Text type="secondary">Average Store Rating</Text>
            <Title level={3} style={{ margin: '4px 0 0', color: '#FACC15' }}>
              <StarFilled style={{ marginRight: 6 }} />
              {averageOverall} / 5
            </Title>
          </Card>
        </Col>
      </Row>

      <Card>
        <Table
          dataSource={filteredReviews}
          columns={columns}
          rowKey="_id"
          loading={loading}
          scroll={{ x: 'max-content' }}
          locale={{
            emptyText: <Empty description="No customer reviews found." />,
          }}
        />
      </Card>
    </>
  )
}

export default AdminReviews
