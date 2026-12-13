import { useState } from 'react'
import { Tooltip } from 'antd'
import { SOCIAL_CONFIG } from '@/config/social'

const OFFICIAL_LOGO_SRC = '/WhatsApp%20Image%202026-10-12%20at%205.23.08%20AM.jpeg'

/**
 * Fixed bottom-right circular blue floating button displaying the official Printopia logo.
 * Destination URL is configured in one place: SOCIAL_CONFIG.websiteUrl in client/src/config/social.js
 * (or VITE_WEBSITE_URL in client/.env).
 */
const FloatingWebsiteButton = () => {
  const [imgError, setImgError] = useState(false)

  return (
    <Tooltip title="Visit Printopia Website" placement="left">
      <a
        href={SOCIAL_CONFIG.websiteUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Visit Printopia Website"
        className="floating-website-btn"
      >
        {!imgError ? (
          <img
            src={OFFICIAL_LOGO_SRC}
            alt="Printopia"
            className="floating-website-logo"
            onError={() => setImgError(true)}
          />
        ) : (
          <span
            style={{
              color: '#FFFFFF',
              fontWeight: 800,
              fontSize: 10,
              letterSpacing: '-0.02em',
              lineHeight: 1,
            }}
          >
            printopia
          </span>
        )}
      </a>
    </Tooltip>
  )
}

export default FloatingWebsiteButton
