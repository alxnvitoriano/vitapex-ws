// TODO(VITApex): replace with the real WhatsApp number — country + area code, digits only (e.g. 5511999999999).
export const WHATSAPP_NUMBER = '5500000000000'
export const WHATSAPP_MESSAGE = 'Olá, VITApex! Quero tirar um projeto do papel.'

export const whatsappHref = (message = WHATSAPP_MESSAGE) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`

export const TIMEZONE = 'America/Sao_Paulo'
