import { useState, useEffect, useRef } from 'react'
import { api } from '@/config/api'
import {
  Button, Card, Col, Empty, Form, Image, Input, InputNumber, Modal,
  Popconfirm, Row, Space, Switch, Table, Tag, Typography
} from 'antd'
import {
  PlusOutlined, EditOutlined, DeleteOutlined, UploadOutlined,
  ArrowUpOutlined, ArrowDownOutlined, PictureOutlined
} from '@ant-design/icons'

const { Title, Text } = Typography
const { Item } = Form
const { TextArea } = Input

const HeroSliderManagement = () => {
  const [slides, setSlides] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingSlide, setEditingSlide] = useState(null)
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState('')
  const [saving, setSaving] = useState(false)
  const [form] = Form.useForm()
  const fileInputRef = useRef(null)
  const previewUrlRef = useRef(null)

  const refreshSlides = async () => {
    try {
      const data = await api.get('/hero-slides/admin/all')
      setSlides(Array.isArray(data) ? data : [])
    } catch {
      window.toastify?.('Failed to fetch hero slides', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const data = await api.get('/hero-slides/admin/all')
        if (!cancelled) setSlides(Array.isArray(data) ? data : [])
      } catch {
        if (!cancelled) setSlides([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [])

  const resetImageState = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current)
      previewUrlRef.current = null
    }
    setImageFile(null)
    setImagePreview('')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const openCreate = () => {
    setEditingSlide(null)
    form.resetFields()
    form.setFieldsValue({
      heading: 'Personalized Packaging, Favors & Event Essentials',
      highlightText: 'Event Essentials',
      buttonText: 'Shop Now',
      buttonLink: '/shop',
      secondaryButtonText: 'Explore Collection',
      secondaryButtonLink: '/shop?category=Boxes',
      order: slides.length,
      isActive: true,
    })
    resetImageState()
    setModalOpen(true)
  }

  const openEdit = (slide) => {
    setEditingSlide(slide)
    form.setFieldsValue({
      heading: slide.heading,
      highlightText: slide.highlightText || '',
      description: slide.description || '',
      imageUrl: slide.imageUrl || '',
      buttonText: slide.buttonText || 'Shop Now',
      buttonLink: slide.buttonLink || '/shop',
      secondaryButtonText: slide.secondaryButtonText || 'Explore Collection',
      secondaryButtonLink: slide.secondaryButtonLink || '/shop?category=Boxes',
      order: slide.order ?? 0,
      isActive: slide.isActive !== false,
    })
    resetImageState()
    setImagePreview(slide.imageUrl || '')
    setModalOpen(true)
  }

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    const url = URL.createObjectURL(file)
    previewUrlRef.current = url
    setImageFile(file)
    setImagePreview(url)
  }

  const handleToggleActive = async (slide, checked) => {
    try {
      await api.put(`/hero-slides/${slide._id}`, { isActive: checked })
      setSlides((prev) =>
        prev.map((s) => (s._id === slide._id ? { ...s, isActive: checked } : s))
      )
      window.toastify?.(`Slide ${checked ? 'activated' : 'deactivated'}`, 'success')
    } catch (err) {
      window.toastify?.(err?.message || 'Failed to update status', 'error')
    }
  }

  const handleMove = async (index, direction) => {
    const target = index + direction
    if (target < 0 || target >= slides.length) return
    const next = [...slides]
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved)
    setSlides(next)
    try {
      await api.put('/hero-slides/reorder', { orderedIds: next.map((s) => s._id) })
      window.toastify?.('Slide order updated', 'success')
    } catch {
      window.toastify?.('Failed to reorder slides', 'error')
      refreshSlides()
    }
  }

  const handleDelete = async (id) => {
    try {
      await api.delete(`/hero-slides/${id}`)
      setSlides((prev) => prev.filter((s) => s._id !== id))
      window.toastify?.('Slide deleted', 'success')
    } catch (err) {
      window.toastify?.(err?.message || 'Failed to delete slide', 'error')
    }
  }

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields()
      if (!imageFile && !String(values.imageUrl || '').trim()) {
        window.toastify?.('Please upload a slide image or provide an image URL', 'error')
        return
      }
      setSaving(true)
      const formData = new FormData()
      formData.append('heading', values.heading.trim())
      formData.append('highlightText', (values.highlightText || '').trim())
      formData.append('description', (values.description || '').trim())
      formData.append('buttonText', (values.buttonText || 'Shop Now').trim())
      formData.append('buttonLink', (values.buttonLink || '/shop').trim())
      formData.append('secondaryButtonText', (values.secondaryButtonText || '').trim())
      formData.append('secondaryButtonLink', (values.secondaryButtonLink || '').trim())
      formData.append('order', Number(values.order ?? 0))
      formData.append('isActive', Boolean(values.isActive))
      if (imageFile) {
        formData.append('image', imageFile)
      } else if (values.imageUrl) {
        formData.append('imageUrl', values.imageUrl.trim())
      }

      if (editingSlide) {
        await api.put(`/hero-slides/${editingSlide._id}`, formData, true)
        window.toastify?.('Hero slide updated successfully', 'success')
      } else {
        await api.post('/hero-slides', formData, true)
        window.toastify?.('Hero slide created successfully', 'success')
      }

      setModalOpen(false)
      resetImageState()
      refreshSlides()
    } catch (err) {
      if (err?.errorFields) return
      window.toastify?.(err?.message || 'Failed to save hero slide', 'error')
    } finally {
      setSaving(false)
    }
  }

  const columns = [
    {
      title: 'Order',
      key: 'order',
      width: 110,
      render: (_, __, idx) => (
        <Space size={4}>
          <Tag color="blue">#{idx + 1}</Tag>
          <Button
            size="small"
            icon={<ArrowUpOutlined />}
            disabled={idx === 0}
            onClick={() => handleMove(idx, -1)}
          />
          <Button
            size="small"
            icon={<ArrowDownOutlined />}
            disabled={idx === slides.length - 1}
            onClick={() => handleMove(idx, 1)}
          />
        </Space>
      ),
    },
    {
      title: 'Preview',
      dataIndex: 'imageUrl',
      key: 'imageUrl',
      render: (url) => (
        <Image
          width={96}
          height={54}
          src={url}
          style={{ objectFit: 'cover', borderRadius: 6, border: '1px solid var(--border-color)' }}
        />
      ),
    },
    {
      title: 'Heading & Description',
      key: 'text',
      render: (_, r) => (
        <div style={{ maxWidth: 300 }}>
          <Text strong>{r.heading}</Text>
          {r.description && (
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 2 }}>
              {r.description}
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'CTA Button',
      key: 'cta',
      render: (_, r) => (
        <div>
          <Tag color="geekblue">{r.buttonText || 'Shop Now'}</Tag>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            {r.buttonLink || '/shop'}
          </div>
        </div>
      ),
    },
    {
      title: 'Active',
      dataIndex: 'isActive',
      key: 'isActive',
      render: (val, r) => (
        <Switch
          checked={val !== false}
          checkedChildren="Active"
          unCheckedChildren="Hidden"
          onChange={(checked) => handleToggleActive(r, checked)}
        />
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, r) => (
        <Space>
          <Button icon={<EditOutlined />} onClick={() => openEdit(r)} />
          <Popconfirm title="Delete this slide?" onConfirm={() => handleDelete(r._id)}>
            <Button icon={<DeleteOutlined />} danger />
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <>
      <Row justify="space-between" align="middle" gutter={[16, 16]} className="mb-3">
        <Col xs={24} md={16}>
          <Space align="center" size={10}>
            <PictureOutlined style={{ fontSize: 26, color: '#0866F5' }} />
            <div>
              <Title level={3} style={{ margin: 0 }}>Hero Slider Management</Title>
              <Text type="secondary">
                Upload hero background images, customize white &amp; blue headings, CTA links, and slide order (auto-rotates every 5s).
              </Text>
            </div>
          </Space>
        </Col>
        <Col xs={24} md={8} style={{ textAlign: 'right' }}>
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            Add Hero Slide
          </Button>
        </Col>
      </Row>

      <Card>
        <Table
          dataSource={slides}
          columns={columns}
          rowKey="_id"
          loading={loading}
          scroll={{ x: 'max-content' }}
          locale={{
            emptyText: (
              <Empty description="No custom hero slides yet. Homepage uses curated product slides until you add your own." />
            ),
          }}
        />
      </Card>

      <Modal
        title={editingSlide ? 'Edit Hero Slide' : 'Add Hero Slide'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => { setModalOpen(false); resetImageState() }}
        confirmLoading={saving}
        width={Math.min(680, window.innerWidth - 32)}
      >
        <Form form={form} layout="vertical">
          <Item
            label="Slide Heading"
            name="heading"
            rules={[{ required: true, message: 'Please enter slide heading' }]}
          >
            <Input placeholder="Personalized Packaging, Favors & Event Essentials" />
          </Item>

          <Item
            label="Highlighted Blue Phrase (Optional — words inside heading to highlight in #0866F5)"
            name="highlightText"
          >
            <Input placeholder="e.g. Packaging, Event Essentials" />
          </Item>

          <Item label="Description" name="description">
            <TextArea rows={2} placeholder="Short subtext displayed below the hero heading..." />
          </Item>

          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Item label="Primary Button Text" name="buttonText">
                <Input placeholder="Shop Now" />
              </Item>
            </Col>
            <Col xs={24} sm={12}>
              <Item label="Primary Button Link" name="buttonLink">
                <Input placeholder="/shop" />
              </Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Item label="Secondary Button Text" name="secondaryButtonText">
                <Input placeholder="Explore Collection" />
              </Item>
            </Col>
            <Col xs={24} sm={12}>
              <Item label="Secondary Button Link" name="secondaryButtonLink">
                <Input placeholder="/shop?category=Boxes" />
              </Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Item label="Slide Order" name="order">
                <InputNumber min={0} style={{ width: '100%' }} />
              </Item>
            </Col>
            <Col xs={24} sm={12}>
              <Item label="Status" name="isActive" valuePropName="checked">
                <Switch checkedChildren="Active" unCheckedChildren="Inactive" />
              </Item>
            </Col>
          </Row>

          <Item label="Slide Background Image (Upload or paste URL)" name="imageUrl">
            <Input
              placeholder="https://res.cloudinary.com/..."
              onChange={(e) => {
                if (!imageFile) setImagePreview(e.target.value)
              }}
            />
          </Item>

          <div className="mb-3 d-flex align-items-center gap-3 flex-wrap">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageSelect}
              style={{ display: 'none' }}
            />
            <Button icon={<UploadOutlined />} onClick={() => fileInputRef.current?.click()}>
              Upload Slide Image
            </Button>
            {imagePreview && (
              <Image
                width={160}
                height={90}
                src={imagePreview}
                style={{ objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border-color)' }}
              />
            )}
          </div>
        </Form>
      </Modal>
    </>
  )
}

export default HeroSliderManagement;