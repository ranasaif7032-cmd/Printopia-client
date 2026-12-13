/**
 * Printopia PK Contact & Social Media Configuration
 *
 * Replace any placeholder URLs below (or set VITE_WHATSAPP_NUMBER / VITE_FACEBOOK_URL /
 * VITE_INSTAGRAM_URL / VITE_WEBSITE_URL in client/.env) to update Footer & Floating Button links.
 *
 * WhatsApp number MUST use Pakistan format without '+' or spaces: 923XXXXXXXXX
 */
export const SOCIAL_CONFIG = {
  whatsappNumber: import.meta.env.VITE_WHATSAPP_NUMBER || '923280060010',
  whatsappDirectUrl: import.meta.env.VITE_WHATSAPP_URL || 'https://wa.me/923280060010',
  whatsappMessage: 'Hello Printopia! I want to know more about your products.',
  facebookUrl: import.meta.env.VITE_FACEBOOK_URL || 'https://www.facebook.com/your-printopia-page',
  instagramUrl: import.meta.env.VITE_INSTAGRAM_URL || 'https://www.instagram.com/your-printopia-page',
  websiteUrl: import.meta.env.VITE_WEBSITE_URL || 'https://printopia-zeta.vercel.app/',
}

/**
 * Format Pakistan number (923XXXXXXXXX) into readable display format (+92 3XX XXXXXXX)
 */
export const formatWhatsAppDisplay = (raw = SOCIAL_CONFIG.whatsappNumber) => {
  const digits = String(raw).replace(/[^0-9]/g, '')
  if (digits.startsWith('92') && digits.length === 12) {
    return `+92 (${digits.slice(2, 5)}) ${digits.slice(5, 8)}-${digits.slice(8)}`
  }
  return `+${digits}`
}

/**
 * Build direct wa.me chat URL with pre-filled inquiry message
 */
export const getWhatsAppUrl = (customMessage = SOCIAL_CONFIG.whatsappMessage) => {
  const cleanNumber = String(SOCIAL_CONFIG.whatsappNumber).replace(/[^0-9]/g, '')
  return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(customMessage)}`
}
