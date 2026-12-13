import { useState, useEffect, useMemo, useRef } from 'react'
import { api } from '@/config/api'
import {
  Button, Card, Col, Empty, Image, Input, InputNumber, Modal, Radio,
  Row, Space, Spin, Tag, Typography
} from 'antd'
import {
  PlusOutlined, DeleteOutlined, EditOutlined, SaveOutlined,
  ArrowUpOutlined, ArrowDownOutlined, FireOutlined, UploadOutlined,
  SearchOutlined
} from '@ant-design/icons'
import { formatCurrency } from '@/utils/format'

const { Title, Text } = Typography
const { Search } = Input

const BestSellersManagement = () => {
  const [allProducts, setAllProducts] = useState([])
  const [selectedItems, setSelectedItems] = useState([]) // [{ productId, product, bestSellerImage }]
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [maxDisplayCount, setMaxDisplayCount] = useState(12)

  // Custom Image Modal state
  const [editingIndex, setEditingIndex] = useState(null)
  const [customImageMode, setCustomImageMode] = useState('image1')
  const [customImageUrl, setCustomImageUrl] = useState('')
  const [uploadingImage, setUploadingImage] = useState(false)
  const fileInputRef = useRef(null)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const data = await api.get('/products')
        if (cancelled) return
        const list = Array.isArray(data) ? data.filter((p) => !p.isDeleted) : []
        setAllProducts(list)

        const best = list
          .filter((p) => p.isBestSeller)
          .sort((a, b) => (a.bestSellerOrder || 0) - (b.bestSellerOrder || 0))
          .slice(0, 12)
          .map((p) => ({
            productId: p._id,
            product: p,
            bestSellerImage: p.bestSellerImage || p.imageURL || p.images?.[0] || '',
          }))
        setSelectedItems(best)
      } catch {
        if (!cancelled) setAllProducts([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [])

  const selectedIdSet = useMemo(
    () => new Set(selectedItems.map((item) => item.productId)),
    [selectedItems]
  )

  const filteredCatalog = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()
    if (!q) return allProducts
    return allProducts.filter(
      (p) =>
        p.name?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q) ||
        p.subcategory?.toLowerCase().includes(q)
    )
  }, [allProducts, searchTerm])

  const handleAddProduct = (product) => {
    if (selectedIdSet.has(product._id)) {
      window.toastify?.('Product is already in Best-Selling Offers', 'info')
      return
    }
    if (selectedItems.length >= maxDisplayCount) {
      window.toastify?.(
        `Limit reached (${maxDisplayCount}). Increase your count (up to 12) or remove an item first.`,
        'warning'
      )
      return
    }
    setSelectedItems((prev) => [
      ...prev,
      {
        productId: product._id,
        product,
        bestSellerImage: product.bestSellerImage || product.imageURL || product.images?.[0] || '',
      },
    ])
  }

  const handleRemove = (index) => {
    setSelectedItems((prev) => prev.filter((_, i) => i !== index))
  }

  const handleMove = (index, direction) => {
    const target = index + direction
    if (target < 0 || target >= selectedItems.length) return
    const next = [...selectedItems]
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved)
    setSelectedItems(next)
  }

  const openImageEditor = (index) => {
    const item = selectedItems[index]
    const prod = item.product
    const img1 = prod.imageURL || prod.images?.[0] || ''
    const img2 = prod.imageURL2 || prod.images?.[1] || ''
    setEditingIndex(index)
    if (item.bestSellerImage && item.bestSellerImage === img2 && img2) {
      setCustomImageMode('image2')
    } else if (item.bestSellerImage && item.bestSellerImage !== img1 && item.bestSellerImage !== img2) {
      setCustomImageMode('custom')
    } else {
      setCustomImageMode('image1')
    }
    setCustomImageUrl(item.bestSellerImage || img1)
  }

  const handleCustomUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingImage(true)
    try {
      const formData = new FormData()
      formData.append('image', file)
      formData.append('folder', 'best-sellers')
      const res = await api.post('/upload', formData, true)
      if (res?.url) {
        setCustomImageMode('custom')
        setCustomImageUrl(res.url)
        window.toastify?.('Custom display image uploaded!', 'success')
      }
    } catch (err) {
      window.toastify?.(err?.message || 'Image upload failed', 'error')
    } finally {
      setUploadingImage(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleSaveEditedImage = () => {
    if (editingIndex === null) return
    const item = selectedItems[editingIndex]
    const prod = item.product
    const img1 = prod.imageURL || prod.images?.[0] || ''
    const img2 = prod.imageURL2 || prod.images?.[1] || ''
    let resolved = customImageUrl.trim()
    if (customImageMode === 'image1') resolved = img1
    else if (customImageMode === 'image2') resolved = img2 || img1

    setSelectedItems((prev) =>
      prev.map((it, i) => (i === editingIndex ? { ...it, bestSellerImage: resolved } : it))
    )
    setEditingIndex(null)
  }

  const handleCountChange = (val) => {
    const num = Math.min(12, Math.max(1, Number(val) || 12))
    setMaxDisplayCount(num)
    if (selectedItems.length > num) {
      setSelectedItems((prev) => prev.slice(0, num))
      window.toastify?.(`Trimmed list to ${num} items`, 'info')
    }
  }

  const handleSaveAll = async () => {
    setSaving(true)
    try {
      const payload = selectedItems.slice(0, maxDisplayCount).map((it) => ({
        productId: it.productId,
        bestSellerImage: it.bestSellerImage || '',
      }))
      await api.put('/products/bulk/best-sellers', { items: payload })
      window.toastify?.('Best-Selling Offers saved and updated on Homepage!', 'success')
    } catch (err) {
      window.toastify?.(err?.message || 'Failed to save Best-Selling Offers', 'error')
    } finally {
      setSaving(false)
    }
  }

  const editingProduct = editingIndex !== null ? selectedItems[editingIndex]?.product : null

  return (
    <>
      <Row justify="space-between" align="middle" gutter={[16, 16]} className="mb-3">
        <Col xs={24} lg={14}>
          <Space align="center" size={10}>
            <FireOutlined style={{ fontSize: 26, color: '#0866F5' }} />
            <div>
              <Title level={3} style={{ margin: 0 }}>Best-Selling Offers</Title>
              <Text type="secondary">
                Select 1 to 12 products, customize each display image, arrange their order, and publish straight to your Homepage.
              </Text>
            </div>
          </Space>
        </Col>
        <Col xs={24} lg={10}>
          <Space wrap style={{ width: '100%', justifyContent: 'flex-end' }}>
            <Space size={6}>
              <Text strong>Max Products (1–12):</Text>
              <InputNumber
                min={1}
                max={12}
                value={maxDisplayCount}
                onChange={handleCountChange}
                style={{ width: 70 }}
              />
            </Space>
            <Button
              type="primary"
              icon={<SaveOutlined />}
              loading={saving}
              onClick={handleSaveAll}
            >
              Save Best-Selling Offers ({selectedItems.length}/{maxDisplayCount})
            </Button>
          </Space>
        </Col>
      </Row>

      {loading ? (
        <div className="text-center py-5"><Spin size="large" /></div>
      ) : (
        <Row gutter={[20, 20]}>
          {/* Left: Selected Best-Selling Products & Ordering */}
          <Col xs={24} lg={12}>
            <Card
              title={
                <Space>
                  <span>Selected Best-Sellers</span>
                  <Tag color="blue">{selectedItems.length} / {maxDisplayCount}</Tag>
                </Space>
              }
            >
              {selectedItems.length === 0 ? (
                <Empty description="No Best-Selling products selected yet. Add products from the catalog on the right." />
              ) : (
                <div className="d-flex flex-column gap-3">
                  {selectedItems.map((item, idx) => (
                    <div
                      key={item.productId}
                      className="p-3 rounded-3 d-flex align-items-center justify-content-between gap-2 flex-wrap"
                      style={{
                        background: 'var(--bg-secondary)',
                        border: '1px solid var(--border-color)',
                      }}
                    >
                      <Space size={12} style={{ flex: 1, minWidth: 200 }}>
                        <Tag color="geekblue" style={{ margin: 0 }}>#{idx + 1}</Tag>
                        <Image
                          width={52}
                          height={52}
                          src={item.bestSellerImage || 'https://placehold.co/60?text=Img'}
                          style={{ objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border-color)' }}
                        />
                        <div style={{ minWidth: 0 }}>
                          <Text strong style={{ display: 'block' }} ellipsis={{ tooltip: item.product.name }}>
                            {item.product.name}
                          </Text>
                          <Text type="secondary" style={{ fontSize: '0.82rem' }}>
                            Rs {formatCurrency(item.product.price)} • {item.product.category || 'Product'}
                          </Text>
                        </div>
                      </Space>

                      <Space size={4}>
                        <Button
                          size="small"
                          icon={<ArrowUpOutlined />}
                          disabled={idx === 0}
                          onClick={() => handleMove(idx, -1)}
                        />
                        <Button
                          size="small"
                          icon={<ArrowDownOutlined />}
                          disabled={idx === selectedItems.length - 1}
                          onClick={() => handleMove(idx, 1)}
                        />
                        <Button
                          size="small"
                          icon={<EditOutlined />}
                          onClick={() => openImageEditor(idx)}
                        >
                          Image
                        </Button>
                        <Button
                          size="small"
                          danger
                          icon={<DeleteOutlined />}
                          onClick={() => handleRemove(idx)}
                        />
                      </Space>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </Col>

          {/* Right: Existing MongoDB Catalog Picker */}
          <Col xs={24} lg={12}>
            <Card
              title="Select from Existing Products"
              extra={
                <Search
                  placeholder="Search catalog..."
                  prefix={<SearchOutlined />}
                  allowClear
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{ width: 200 }}
                />
              }
            >
              {filteredCatalog.length === 0 ? (
                <Empty description="No matching products found." />
              ) : (
                <div className="d-flex flex-column gap-2" style={{ maxHeight: 540, overflowY: 'auto' }}>
                  {filteredCatalog.map((prod) => {
                    const isAdded = selectedIdSet.has(prod._id)
                    const thumb = prod.imageURL || prod.images?.[0] || 'https://placehold.co/50?text=Img'
                    return (
                      <div
                        key={prod._id}
                        className="p-2 rounded-3 d-flex align-items-center justify-content-between gap-2"
                        style={{
                          background: 'var(--bg-secondary)',
                          border: '1px solid var(--border-color)',
                        }}
                      >
                        <Space size={10} style={{ flex: 1, minWidth: 0 }}>
                          <Image
                            width={44}
                            height={44}
                            src={thumb}
                            style={{ objectFit: 'cover', borderRadius: 6 }}
                          />
                          <div style={{ minWidth: 0 }}>
                            <Text strong ellipsis style={{ display: 'block', maxWidth: 220 }}>
                              {prod.name}
                            </Text>
                            <Text type="secondary" style={{ fontSize: '0.78rem' }}>
                              Rs {formatCurrency(prod.price)} • {prod.category}
                            </Text>
                          </div>
                        </Space>
                        {isAdded ? (
                          <Tag color="green">Added</Tag>
                        ) : (
                          <Button
                            type="primary"
                            size="small"
                            icon={<PlusOutlined />}
                            onClick={() => handleAddProduct(prod)}
                          >
                            Add
                          </Button>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </Card>
          </Col>
        </Row>
      )}

      {/* Custom Image Selector Modal */}
      <Modal
        title={`Choose Display Image${editingProduct ? `: ${editingProduct.name}` : ''}`}
        open={editingIndex !== null}
        onOk={handleSaveEditedImage}
        onCancel={() => setEditingIndex(null)}
        confirmLoading={uploadingImage}
      >
        {editingProduct && (
          <div className="d-flex flex-column gap-3">
            <Radio.Group
              value={customImageMode}
              onChange={(e) => {
                const mode = e.target.value
                setCustomImageMode(mode)
                if (mode === 'image1') {
                  setCustomImageUrl(editingProduct.imageURL || editingProduct.images?.[0] || '')
                } else if (mode === 'image2') {
                  setCustomImageUrl(editingProduct.imageURL2 || editingProduct.images?.[1] || '')
                }
              }}
              className="d-flex flex-column gap-2"
            >
              {(editingProduct.imageURL || editingProduct.images?.[0]) && (
                <Radio value="image1">Use Product Primary Image (Image 1)</Radio>
              )}
              {(editingProduct.imageURL2 || editingProduct.images?.[1]) && (
                <Radio value="image2">Use Product Secondary Image (Image 2)</Radio>
              )}
              <Radio value="custom">Upload or Enter Custom Image URL</Radio>
            </Radio.Group>

            {customImageMode === 'custom' && (
              <div className="d-flex flex-column gap-2">
                <Input
                  placeholder="https://res.cloudinary.com/..."
                  value={customImageUrl}
                  onChange={(e) => setCustomImageUrl(e.target.value)}
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleCustomUpload}
                  style={{ display: 'none' }}
                />
                <Button
                  icon={<UploadOutlined />}
                  loading={uploadingImage}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Upload Custom Image to Cloudinary
                </Button>
              </div>
            )}

            {customImageUrl && (
              <div className="text-center">
                <Image
                  width={160}
                  height={160}
                  src={customImageUrl}
                  style={{ objectFit: 'cover', borderRadius: 10, border: '1px solid var(--border-color)' }}
                />
              </div>
            )}
          </div>
        )}
      </Modal>
    </>
  )
}

export default BestSellersManagement
