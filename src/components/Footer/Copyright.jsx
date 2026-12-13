import { useEffect, useState } from "react"
import { Col, Row, Typography, Tooltip } from "antd"
import { Link } from "react-router-dom"
import {
  WhatsAppOutlined,
  FacebookOutlined,
  InstagramOutlined,
  GlobalOutlined,
  MailOutlined,
  PhoneOutlined,
  EnvironmentOutlined,
  ArrowRightOutlined,
} from "@ant-design/icons"
import ThemeToggle from "@/components/Misc/ThemeToggle"
import { api } from "@/config/api"
import { SOCIAL_CONFIG, formatWhatsAppDisplay, getWhatsAppUrl } from "@/config/social"

const { Paragraph, Title } = Typography

const LOGO_SRC = "/WhatsApp%20Image%202026-10-12%20at%205.23.08%20AM.jpeg"

const FALLBACK_CATEGORIES = [
  "Wedding Cards & Boxes",
  "HAJJ & UMRAH COLLECTION",
  "Custom Stickers & Labels",
  "Corporate Packaging",
]

const Copyright = () => {
  const year = new Date().getFullYear()
  const [footerCategories, setFooterCategories] = useState([])

  useEffect(() => {
    let cancelled = false
    const loadCategories = async () => {
      try {
        const data = await api.get("/categories")
        if (cancelled) return
        const topLevel = (Array.isArray(data) ? data : [])
          .filter((c) => !c.isDeleted && !c.parentCategory)
          .slice(0, 6)
        setFooterCategories(topLevel.map((c) => c.name))
      } catch {
        if (!cancelled) setFooterCategories([])
      }
    }
    loadCategories()
    return () => {
      cancelled = true
    }
  }, [])

  const categoryLinks = footerCategories.length > 0 ? footerCategories : FALLBACK_CATEGORIES

  return (
    <footer className="store-footer store-footer--premium">
      <div className="container py-4">
        <Row gutter={[32, 32]}>
          {/* Brand Logo, Tagline & 4 Editable Social Media Icons */}
          <Col xs={24} md={8}>
            <div className="d-flex align-items-center gap-2 mb-2">
              <img
                src={LOGO_SRC}
                alt="Printopia Logo"
                style={{
                  width: 38,
                  height: 38,
                  objectFit: "cover",
                  borderRadius: "50%",
                  border: "2px solid #0866F5",
                }}
                onError={(e) => {
                  e.currentTarget.style.display = "none"
                }}
              />
              <Title level={4} style={{ color: "#FFFFFF", margin: 0 }}>
                Printopia <span style={{ color: "#0866F5" }}>Pakistan</span>
              </Title>
            </div>
            <Paragraph style={{ color: "#D1D5DB", maxWidth: 360, lineHeight: 1.7 }}>
              Your premium destination for custom packaging, luxury wedding bid boxes, Hajj &amp; Umrah tabarruk essentials, die-cut branding labels, and event printing.
            </Paragraph>

            <div className="mt-3 d-flex align-items-center gap-2 flex-wrap">
              <Tooltip title="WhatsApp">
                <a
                  href={getWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp"
                  className="footer-social-btn"
                  style={{ color: "#25D366" }}
                >
                  <WhatsAppOutlined />
                </a>
              </Tooltip>
              <Tooltip title="Facebook">
                <a
                  href={SOCIAL_CONFIG.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="footer-social-btn"
                  style={{ color: "#1877F2" }}
                >
                  <FacebookOutlined />
                </a>
              </Tooltip>
              <Tooltip title="Instagram">
                <a
                  href={SOCIAL_CONFIG.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="footer-social-btn"
                  style={{ color: "#E4405F" }}
                >
                  <InstagramOutlined />
                </a>
              </Tooltip>
              <Tooltip title="Website">
                <a
                  href={SOCIAL_CONFIG.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Website"
                  className="footer-social-btn"
                  style={{ color: "#0866F5" }}
                >
                  <GlobalOutlined />
                </a>
              </Tooltip>
            </div>

            <div className="mt-3 d-flex align-items-center gap-2">
              <span style={{ fontSize: "0.86rem", color: "#D1D5DB", fontWeight: 600 }}>Theme:</span>
              <ThemeToggle showLabel variant="button" size="small" />
            </div>
          </Col>

          {/* Quick Links */}
          <Col xs={12} sm={6} md={4}>
            <Title level={5} style={{ color: "#FFFFFF", marginBottom: 12 }}>Quick Links</Title>
            <div className="d-flex flex-column gap-2">
              <div><Link to="/">Home</Link></div>
              <div><Link to="/shop">Explore Shop</Link></div>
              <div><Link to="/cart">Shopping Cart</Link></div>
              <div><Link to="/orders">Track Orders</Link></div>
              <div><Link to="/about">About Printopia</Link></div>
              <div><Link to="/contact">Contact Us</Link></div>
            </div>
          </Col>

          {/* Shop Categories */}
          <Col xs={12} sm={6} md={5}>
            <Title level={5} style={{ color: "#FFFFFF", marginBottom: 12 }}>Shop Categories</Title>
            <div className="d-flex flex-column gap-2">
              {categoryLinks.map((catName) => (
                <div key={catName}>
                  <Link to={`/shop?category=${encodeURIComponent(catName)}`}>{catName}</Link>
                </div>
              ))}
            </div>
          </Col>

          {/* Contact Information & Direct WhatsApp */}
          <Col xs={24} sm={12} md={7}>
            <Title level={5} style={{ color: "#FFFFFF", marginBottom: 12 }}>
              Contact Information
            </Title>
            <div className="d-flex flex-column gap-2 mb-3" style={{ color: "#D1D5DB", fontSize: "0.88rem" }}>
              <div className="d-flex align-items-center gap-2">
                <PhoneOutlined style={{ color: "#0866F5" }} />
                <span>{formatWhatsAppDisplay()}</span>
              </div>
              <div className="d-flex align-items-center gap-2">
                <MailOutlined style={{ color: "#0866F5" }} />
                <a href="mailto:printopiapk905@gmail.com">printopiapk905@gmail.com</a>
              </div>
              <div className="d-flex align-items-center gap-2">
                <EnvironmentOutlined style={{ color: "#0866F5" }} />
                <span>Pakistan Nationwide Delivery</span>
              </div>
            </div>

            <a
              href={getWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="footer-whatsapp-card"
              aria-label={`Chat on WhatsApp at ${formatWhatsAppDisplay()}`}
            >
              <div className="footer-whatsapp-icon-wrap">
                <WhatsAppOutlined />
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#25D366", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                  WhatsApp Live Chat
                </div>
                <div style={{ fontSize: "0.94rem", fontWeight: 700, color: "#FFFFFF", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {formatWhatsAppDisplay()}
                </div>
              </div>
              <ArrowRightOutlined style={{ color: "#25D366", fontSize: 14, flexShrink: 0 }} />
            </a>
          </Col>
        </Row>

        <hr />
        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center gap-2 pb-2">
          <Paragraph className="mb-0" style={{ color: "#D1D5DB", fontSize: "0.88rem" }}>
            &copy; {year} PrintopiaPK. All rights reserved.
          </Paragraph>
          <div style={{ color: "#D1D5DB", fontSize: "0.85rem" }}>
            Crafted with <span style={{ color: "#0866F5", fontWeight: 600 }}>Pure Black &amp; Electric Blue</span> Precision
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Copyright
