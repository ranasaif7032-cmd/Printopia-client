import { Tooltip } from 'antd'
import { SOCIAL_CONFIG } from '@/config/social'

/**
 * Fixed bottom-right circular blue floating WhatsApp button.
 * Opens SOCIAL_CONFIG.whatsappDirectUrl (https://wa.me/923280060010) directly.
 * Edit the URL in one place inside client/src/config/social.js (or VITE_WHATSAPP_URL).
 */
const FloatingWhatsAppButton = () => {
  return (
    <Tooltip title="Chat on WhatsApp" placement="left">
      <a
        href={SOCIAL_CONFIG.whatsappDirectUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with Printopia on WhatsApp"
        className="floating-whatsapp-btn"
      >
        <svg
          width="28"
          height="28"
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M16.003 3C8.833 3 3 8.832 3 16c0 2.536.731 4.902 1.994 6.901L3.25 29.25l6.526-1.712A12.937 12.937 0 0 0 16.003 29C23.17 29 29 23.168 29 16S23.17 3 16.003 3Zm0 23.62c-1.99 0-3.938-.534-5.635-1.545l-.404-.24-3.873 1.016 1.034-3.776-.263-.419a10.562 10.562 0 0 1-1.622-5.656c0-5.854 4.763-10.618 10.763-10.618 5.856 0 10.619 4.764 10.619 10.618 0 5.856-4.763 10.62-10.619 10.62Zm5.825-7.954c-.319-.16-1.889-.932-2.182-1.038-.293-.107-.506-.16-.719.16-.213.319-.826 1.038-1.012 1.251-.186.213-.373.24-.692.08-.32-.16-1.35-.498-2.571-1.586-.95-.847-1.592-1.894-1.778-2.213-.186-.32-.02-.493.14-.652.144-.143.32-.373.479-.559.16-.186.213-.32.32-.533.106-.213.053-.399-.027-.559-.08-.16-.719-1.73-1.0-2.369-.263-.622-.53-.538-.719-.548-.186-.009-.399-.011-.612-.011-.213 0-.559.08-.852.399-.293.32-1.119 1.092-1.119 2.663 0 1.57 1.145 3.088 1.305 3.301.16.213 2.253 3.44 5.459 4.824.763.33 1.358.526 1.822.674.766.243 1.463.209 2.013.127.614-.092 1.889-.772 2.156-1.518.266-.746.266-1.385.186-1.518-.08-.133-.293-.213-.612-.373Z"
            fill="#FFFFFF"
          />
        </svg>
      </a>
    </Tooltip>
  )
}

export default FloatingWhatsAppButton
