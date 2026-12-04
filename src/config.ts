// ─────────────────────────────────────────────────────────────────────────────
// VITApex contact data — the single place to edit. Every value marked TODO is a
// PLACEHOLDER and must be replaced with the real data before going live.
// ─────────────────────────────────────────────────────────────────────────────

// TODO(VITApex): real WhatsApp number — country + area code, digits only (e.g. 5511999999999).
export const WHATSAPP_NUMBER = '5500000000000'
export const WHATSAPP_MESSAGE = 'Olá, VITApex! Quero tirar um projeto do papel.'

export const CONTACT = {
  email: 'contato@seudominio.com.br', // TODO(VITApex)
  instagram: 'seuperfil', // TODO(VITApex): handle without @
  linkedin: 'company/seuperfil', // TODO(VITApex): path after linkedin.com/
  github: 'seuperfil', // TODO(VITApex)
  city: 'Sua cidade, UF', // TODO(VITApex)
  cnpj: '00.000.000/0001-00', // TODO(VITApex)
}

export const whatsappHref = (message = WHATSAPP_MESSAGE) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`

/** +55 11 99999-9999 style, for display. */
export const whatsappDisplay = () => {
  const d = WHATSAPP_NUMBER
  return d.length >= 12 ? `+${d.slice(0, 2)} ${d.slice(2, 4)} ${d.slice(4, -4)}-${d.slice(-4)}` : `+${d}`
}

export const CONTACT_LINKS: Record<string, { href: string; text: string }> = {
  email: { href: `mailto:${CONTACT.email}`, text: CONTACT.email },
  whatsapp: { href: whatsappHref(), text: whatsappDisplay() },
  instagram: { href: `https://instagram.com/${CONTACT.instagram}`, text: `@${CONTACT.instagram}` },
  linkedin: { href: `https://www.linkedin.com/${CONTACT.linkedin}`, text: 'LinkedIn' },
  github: { href: `https://github.com/${CONTACT.github}`, text: 'GitHub' },
  city: { href: '', text: CONTACT.city },
  cnpj: { href: '', text: `CNPJ ${CONTACT.cnpj}` },
}

export const TIMEZONE = 'America/Sao_Paulo'
