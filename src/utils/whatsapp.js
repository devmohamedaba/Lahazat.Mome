// src/utils/whatsapp.js
// Builds a wa.me link with the form data pre-filled, so the visitor sends it from their own WhatsApp.
import siteConfig from '../config/siteConfig'

export function buildWhatsAppUrl(title, fields) {
  const number = String(siteConfig.company.whatsapp || '').replace(/\D/g, '')
  const lines = fields
    .filter(([, value]) => String(value ?? '').trim())
    .map(([label, value]) => `*${label}:* ${String(value).trim()}`)
  const text = [`*${title}*`, '', ...lines].join('\n')
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`
}

export function openWhatsApp(title, fields) {
  window.open(buildWhatsAppUrl(title, fields), '_blank', 'noopener,noreferrer')
}
